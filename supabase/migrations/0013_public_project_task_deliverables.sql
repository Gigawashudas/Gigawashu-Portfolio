-- Allow public visitors to read Deliverables belonging to a published Project.
-- Ownership is determined by the Task hierarchy, not project_deliverable_links.

CREATE OR REPLACE FUNCTION public.is_deliverable_in_published_project(
  p_task_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  WITH RECURSIVE task_ancestors AS (
    SELECT id, parent_task_id, project_id
    FROM public.tasks
    WHERE id = p_task_id

    UNION ALL

    SELECT parent.id, parent.parent_task_id, parent.project_id
    FROM public.tasks AS parent
    INNER JOIN task_ancestors AS child
      ON child.parent_task_id = parent.id
  )
  SELECT EXISTS (
    SELECT 1
    FROM task_ancestors AS ancestor
    INNER JOIN public.projects AS project
      ON project.id = ancestor.project_id
    WHERE project.visibility = 'published'
  );
$$;

GRANT EXECUTE
ON FUNCTION public.is_deliverable_in_published_project(uuid)
TO anon, authenticated;

-- Remove only old public SELECT policies whose condition depends on
-- project_deliverable_links. Admin policies are preserved.
DO $$
DECLARE
  policy_record record;
BEGIN
  FOR policy_record IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'task_deliverables'
      AND cmd = 'SELECT'
      AND COALESCE(qual, '') ILIKE '%project_deliverable_links%'
  LOOP
    EXECUTE format(
      'DROP POLICY %I ON public.task_deliverables',
      policy_record.policyname
    );
  END LOOP;
END;
$$;

DROP POLICY IF EXISTS task_deliverables_public_select_published_project_hierarchy
ON public.task_deliverables;

CREATE POLICY task_deliverables_public_select_published_project_hierarchy
ON public.task_deliverables
FOR SELECT
TO anon, authenticated
USING (
  public.is_deliverable_in_published_project(task_id)
);
