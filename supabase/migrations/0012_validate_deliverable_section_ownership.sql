-- Ensure a Methodology Deliverable belongs to its selected section.

CREATE OR REPLACE FUNCTION public.validate_project_deliverable_link()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_deliverable_task_id uuid;
  v_is_in_project_hierarchy boolean;
  v_is_descendant_of_section boolean;
BEGIN
  SELECT task_id
  INTO v_deliverable_task_id
  FROM public.task_deliverables
  WHERE id = NEW.deliverable_id;

  IF v_deliverable_task_id IS NULL THEN
    RAISE EXCEPTION 'The selected Deliverable does not exist.';
  END IF;

  -- Confirm Deliverable belongs to this Project hierarchy.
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

    -- Section must be a direct child of the Project main task.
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

    -- Deliverable's task must be the selected section or its descendant.
    WITH RECURSIVE deliverable_ancestors AS (
      SELECT id, parent_task_id
      FROM public.tasks
      WHERE id = v_deliverable_task_id

      UNION ALL

      SELECT parent.id, parent.parent_task_id
      FROM public.tasks AS parent
      INNER JOIN deliverable_ancestors AS child
        ON child.parent_task_id = parent.id
    )
    SELECT EXISTS (
      SELECT 1
      FROM deliverable_ancestors
      WHERE id = NEW.section_task_id
    )
    INTO v_is_descendant_of_section;

    IF NOT v_is_descendant_of_section THEN
      RAISE EXCEPTION
        'The Deliverable must belong to the selected methodology section or one of its descendants.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;
