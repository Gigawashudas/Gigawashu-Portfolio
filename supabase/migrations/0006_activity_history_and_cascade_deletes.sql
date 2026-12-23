-- Remove the previously introduced task priority feature.
ALTER TABLE public.tasks
DROP CONSTRAINT IF EXISTS tasks_priority_positive;

ALTER TABLE public.tasks
DROP COLUMN IF EXISTS priority;

-- Preserve the most recent Goal completion timestamp.
ALTER TABLE public.goals
ADD COLUMN IF NOT EXISTS completed_at timestamptz;

-- Activity history for Goals.
CREATE TABLE IF NOT EXISTS public.goal_activity_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id uuid NOT NULL REFERENCES public.goals(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  occurred_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS goal_activity_goal_time_idx
ON public.goal_activity_entries(goal_id, occurred_at DESC);

-- Activity history for Tasks.
CREATE TABLE IF NOT EXISTS public.task_activity_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  occurred_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS task_activity_task_time_idx
ON public.task_activity_entries(task_id, occurred_at DESC);

-- Keep activity history private to the admin.
ALTER TABLE public.goal_activity_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_activity_entries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can read goal activity" ON public.goal_activity_entries;
CREATE POLICY "Admins can read goal activity"
ON public.goal_activity_entries
FOR SELECT TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can read task activity" ON public.task_activity_entries;
CREATE POLICY "Admins can read task activity"
ON public.task_activity_entries
FOR SELECT TO authenticated
USING (public.is_admin());

-- Automatically maintain Goal completion timestamp.
CREATE OR REPLACE FUNCTION public.set_goal_completion_timestamp()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.status = 'completed' AND OLD.status IS DISTINCT FROM 'completed' THEN
    NEW.completed_at := now();
  ELSIF NEW.status IS DISTINCT FROM 'completed' THEN
    NEW.completed_at := NULL;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_goal_completion_timestamp_trigger ON public.goals;

CREATE TRIGGER set_goal_completion_timestamp_trigger
BEFORE UPDATE OF status ON public.goals
FOR EACH ROW
EXECUTE FUNCTION public.set_goal_completion_timestamp();

-- Record Goal creation, updates, completion and reopening.
CREATE OR REPLACE FUNCTION public.record_goal_activity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  activity_type text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    activity_type := 'created';

    INSERT INTO public.goal_activity_entries(goal_id, event_type, details)
    VALUES (
      NEW.id,
      activity_type,
      jsonb_build_object('title', NEW.title, 'status', NEW.status)
    );

    RETURN NEW;
  END IF;

  IF (to_jsonb(NEW) - 'updated_at') = (to_jsonb(OLD) - 'updated_at') THEN
    RETURN NEW;
  END IF;

  IF OLD.status IS DISTINCT FROM NEW.status THEN
    IF NEW.status = 'completed' THEN
      activity_type := 'completed';
    ELSIF OLD.status = 'completed' THEN
      activity_type := 'reopened';
    ELSE
      activity_type := 'status_changed';
    END IF;
  ELSE
    activity_type := 'updated';
  END IF;

  INSERT INTO public.goal_activity_entries(goal_id, event_type, details)
  VALUES (
    NEW.id,
    activity_type,
    jsonb_build_object(
      'old_title', OLD.title,
      'new_title', NEW.title,
      'old_status', OLD.status,
      'new_status', NEW.status
    )
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS record_goal_activity_trigger ON public.goals;

CREATE TRIGGER record_goal_activity_trigger
AFTER INSERT OR UPDATE ON public.goals
FOR EACH ROW
EXECUTE FUNCTION public.record_goal_activity();

-- Record Task creation, updates, every completion and every reopening.
CREATE OR REPLACE FUNCTION public.record_task_activity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  activity_type text;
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
    ELSIF OLD.status = 'completed' THEN
      activity_type := 'reopened';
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

DROP TRIGGER IF EXISTS record_task_activity_trigger ON public.tasks;

CREATE TRIGGER record_task_activity_trigger
AFTER INSERT OR UPDATE ON public.tasks
FOR EACH ROW
EXECUTE FUNCTION public.record_task_activity();

-- Delete Journey history when its Task is deleted.
CREATE OR REPLACE FUNCTION public.delete_task_journey_history()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.journey_entries
  WHERE task_id = OLD.id;

  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS delete_task_journey_history_trigger ON public.tasks;

CREATE TRIGGER delete_task_journey_history_trigger
BEFORE DELETE ON public.tasks
FOR EACH ROW
EXECUTE FUNCTION public.delete_task_journey_history();

-- Deleting a Goal also deletes its Tasks, nested Tasks and related Journey history.
CREATE OR REPLACE FUNCTION public.delete_goal_related_records()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.tasks AS t
  USING public.task_goals AS tg
  WHERE tg.task_id = t.id
    AND tg.goal_id = OLD.id;

  DELETE FROM public.journey_entries
  WHERE OLD.id = ANY(goal_ids);

  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS delete_goal_related_records_trigger ON public.goals;

CREATE TRIGGER delete_goal_related_records_trigger
BEFORE DELETE ON public.goals
FOR EACH ROW
EXECUTE FUNCTION public.delete_goal_related_records();

-- Task deletion must cascade to its Journey history rather than leaving orphan records.
DO $$
DECLARE
  constraint_name text;
BEGIN
  FOR constraint_name IN
    SELECT con.conname
    FROM pg_constraint con
    JOIN pg_class tbl ON tbl.oid = con.conrelid
    JOIN pg_namespace ns ON ns.oid = tbl.relnamespace
    WHERE ns.nspname = 'public'
      AND tbl.relname = 'journey_entries'
      AND con.contype = 'f'
      AND con.conkey = ARRAY[
        (SELECT attnum
         FROM pg_attribute
         WHERE attrelid = tbl.oid AND attname = 'task_id')
      ]::smallint[]
  LOOP
    EXECUTE format(
      'ALTER TABLE public.journey_entries DROP CONSTRAINT %I',
      constraint_name
    );
  END LOOP;
END;
$$;

ALTER TABLE public.journey_entries
ADD CONSTRAINT journey_entries_task_id_fkey
FOREIGN KEY (task_id)
REFERENCES public.tasks(id)
ON DELETE CASCADE;
