-- =========================================================
-- Project <-> Main Task association
-- =========================================================

ALTER TABLE public.tasks
ADD COLUMN IF NOT EXISTS project_id uuid
REFERENCES public.projects(id) ON DELETE SET NULL;

-- One main/root task per project.
CREATE UNIQUE INDEX IF NOT EXISTS tasks_one_main_task_per_project
ON public.tasks(project_id)
WHERE project_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS tasks_project_id_idx
ON public.tasks(project_id)
WHERE project_id IS NOT NULL;

-- A project can only be associated with a root task.
CREATE OR REPLACE FUNCTION public.validate_task_project_link()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
    IF NEW.project_id IS NOT NULL AND NEW.parent_task_id IS NOT NULL THEN
        RAISE EXCEPTION 'Only a root task can be associated with a project.';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_task_project_link_trigger
ON public.tasks;

CREATE TRIGGER validate_task_project_link_trigger
BEFORE INSERT OR UPDATE OF project_id, parent_task_id
ON public.tasks
FOR EACH ROW
EXECUTE FUNCTION public.validate_task_project_link();

-- Keep project status synchronized with its main task.
CREATE OR REPLACE FUNCTION public.sync_project_from_main_task()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        IF OLD.project_id IS NOT NULL AND OLD.status = 'completed' THEN
            UPDATE public.projects
            SET status = 'ongoing',
                completed_on = NULL
            WHERE id = OLD.project_id
              AND status = 'completed';
        END IF;

        RETURN OLD;
    END IF;

    IF TG_OP = 'UPDATE' THEN
        IF OLD.project_id IS NOT NULL
           AND (
               OLD.project_id IS DISTINCT FROM NEW.project_id
               OR (
                   OLD.status = 'completed'
                   AND NEW.status IS DISTINCT FROM 'completed'
               )
           )
        THEN
            UPDATE public.projects
            SET status = 'ongoing',
                completed_on = NULL
            WHERE id = OLD.project_id
              AND status = 'completed';
        END IF;
    END IF;

    IF NEW.project_id IS NOT NULL AND NEW.status = 'completed' THEN
        UPDATE public.projects
        SET status = 'completed',
            completed_on = COALESCE(completed_on, CURRENT_DATE)
        WHERE id = NEW.project_id
          AND (
              status IS DISTINCT FROM 'completed'
              OR completed_on IS NULL
          );
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS sync_project_from_main_task_trigger
ON public.tasks;

CREATE TRIGGER sync_project_from_main_task_trigger
AFTER INSERT OR UPDATE OR DELETE
ON public.tasks
FOR EACH ROW
EXECUTE FUNCTION public.sync_project_from_main_task();

-- =========================================================
-- Public read access for tasks belonging to published projects
-- =========================================================

CREATE OR REPLACE FUNCTION public.is_task_in_published_project(
    p_task_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    WITH RECURSIVE task_ancestors AS (
        SELECT id, parent_task_id, project_id
        FROM public.tasks
        WHERE id = p_task_id

        UNION ALL

        SELECT parent.id, parent.parent_task_id, parent.project_id
        FROM public.tasks parent
        INNER JOIN task_ancestors child
            ON child.parent_task_id = parent.id
    )
    SELECT EXISTS (
        SELECT 1
        FROM task_ancestors ancestor
        INNER JOIN public.projects project
            ON project.id = ancestor.project_id
        WHERE project.visibility = 'published'
    );
$$;

GRANT EXECUTE ON FUNCTION public.is_task_in_published_project(uuid)
TO anon, authenticated;

DROP POLICY IF EXISTS "Public can view published project tasks"
ON public.tasks;

CREATE POLICY "Public can view published project tasks"
ON public.tasks
FOR SELECT
TO anon, authenticated
USING (public.is_task_in_published_project(id));

-- Activity history is public only when its task belongs to a
-- published project. Existing admin policies remain in place.
DROP POLICY IF EXISTS "Public can view published project task activity"
ON public.task_activity_entries;

CREATE POLICY "Public can view published project task activity"
ON public.task_activity_entries
FOR SELECT
TO anon, authenticated
USING (public.is_task_in_published_project(task_id));

GRANT SELECT ON public.tasks TO anon, authenticated;
GRANT SELECT ON public.task_activity_entries TO anon, authenticated;


-- =========================================================
-- Avoid duplicate generic completion/reopen activity entries.
-- The frontend inserts the detailed event before changing status.
-- Existing historical entries are not modified or deleted.
-- =========================================================

CREATE OR REPLACE FUNCTION public.record_task_activity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  activity_type text;
  latest_event_type text;
  latest_details jsonb;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.task_activity_entries(task_id, event_type, details)
    VALUES (
      NEW.id,
      'created',
      jsonb_build_object(
        'title', NEW.title,
        'parent_task_id', NEW.parent_task_id
      )
    );

    RETURN NEW;
  END IF;

  IF (to_jsonb(NEW) - 'updated_at') = (to_jsonb(OLD) - 'updated_at') THEN
    RETURN NEW;
  END IF;

  IF OLD.status IS DISTINCT FROM NEW.status THEN
    IF NEW.status = 'completed' THEN
      activity_type := 'completed';

      -- A detailed completion event was already inserted by the UI.
      SELECT event_type, details
      INTO latest_event_type, latest_details
      FROM public.task_activity_entries
      WHERE task_id = NEW.id
      ORDER BY occurred_at DESC, id DESC
      LIMIT 1;

      IF latest_event_type = 'completed'
         AND latest_details ? 'outcome_summary' THEN
        RETURN NEW;
      END IF;

    ELSIF OLD.status = 'completed' THEN
      activity_type := 'reopened';

      -- A detailed reopen event was already inserted by the UI.
      SELECT event_type, details
      INTO latest_event_type, latest_details
      FROM public.task_activity_entries
      WHERE task_id = NEW.id
      ORDER BY occurred_at DESC, id DESC
      LIMIT 1;

      IF latest_event_type = 'reopened'
         AND latest_details ? 'previous_completed_at' THEN
        RETURN NEW;
      END IF;

    ELSE
      activity_type := 'status_changed';
    END IF;
  ELSE
    activity_type := 'updated';
  END IF;

  INSERT INTO public.task_activity_entries(task_id, event_type, details)
  VALUES (
    NEW.id,
    activity_type,
    jsonb_build_object(
      'old_title', OLD.title,
      'new_title', NEW.title,
      'old_status', OLD.status,
      'new_status', NEW.status,
      'old_parent_task_id', OLD.parent_task_id,
      'new_parent_task_id', NEW.parent_task_id
    )
  );

  RETURN NEW;
END;
$$;
