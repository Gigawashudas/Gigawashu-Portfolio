-- =========================================================
-- 0011: Link Project Deliverables to Methodology Sections
-- =========================================================

-- A section link points to the actual section task.
-- Project Description links keep section_task_id NULL.
ALTER TABLE public.project_deliverable_links
ADD COLUMN IF NOT EXISTS section_task_id uuid
REFERENCES public.tasks(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS project_deliverable_links_section_task_idx
ON public.project_deliverable_links(section_task_id)
WHERE section_task_id IS NOT NULL;

-- Validate both:
-- 1. The Deliverable belongs to the selected Project's task hierarchy.
-- 2. A section link points to a direct child of that Project's main task.
CREATE OR REPLACE FUNCTION public.validate_project_deliverable_link()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_deliverable_task_id uuid;
  v_is_in_project_hierarchy boolean;
BEGIN
  SELECT task_id
  INTO v_deliverable_task_id
  FROM public.task_deliverables
  WHERE id = NEW.deliverable_id;

  IF v_deliverable_task_id IS NULL THEN
    RAISE EXCEPTION 'The selected Deliverable does not exist.';
  END IF;

  WITH RECURSIVE task_ancestors AS (
    SELECT id, parent_task_id, project_id
    FROM public.tasks
    WHERE id = v_deliverable_task_id

    UNION ALL

    SELECT parent.id, parent.parent_task_id, parent.project_id
    FROM public.tasks AS parent
    INNER JOIN task_ancestors AS child
      ON child.parent_task_id = parent.id
  )
  SELECT EXISTS (
    SELECT 1
    FROM task_ancestors
    WHERE project_id = NEW.project_id
  )
  INTO v_is_in_project_hierarchy;

  IF NOT v_is_in_project_hierarchy THEN
    RAISE EXCEPTION
      'The Deliverable must belong to the selected Project task hierarchy.';
  END IF;

  IF NEW.is_project_description THEN
    IF NEW.section_task_id IS NOT NULL THEN
      RAISE EXCEPTION
        'A Project Description link cannot reference a methodology section.';
    END IF;
  ELSE
    IF NEW.section_task_id IS NULL THEN
      RAISE EXCEPTION
        'A methodology Deliverable link must reference a section task.';
    END IF;

    IF NOT EXISTS (
      SELECT 1
      FROM public.tasks AS section_task
      INNER JOIN public.tasks AS main_task
        ON main_task.id = section_task.parent_task_id
      WHERE section_task.id = NEW.section_task_id
        AND main_task.project_id = NEW.project_id
        AND main_task.parent_task_id IS NULL
    ) THEN
      RAISE EXCEPTION
        'The selected section must be a direct child of this Project main task.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- The existing trigger continues using the updated function.
