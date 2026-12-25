-- =========================================================
-- TASK COMPLETION SUMMARIES, DELIVERABLES AND PROJECT LINKS
-- =========================================================

-- 1. One editable summary for each completion event.
CREATE TABLE public.task_completion_summaries (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id uuid NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
    completion_activity_id uuid NOT NULL UNIQUE
        REFERENCES public.task_activity_entries(id) ON DELETE CASCADE,
    summary text NOT NULL CHECK (length(trim(summary)) > 0),
    completion_date date,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX task_completion_summaries_task_idx
ON public.task_completion_summaries(task_id, created_at DESC);


-- 2. Summary version history.
CREATE TABLE public.task_completion_summary_versions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    summary_id uuid NOT NULL
        REFERENCES public.task_completion_summaries(id) ON DELETE CASCADE,
    version_number integer NOT NULL CHECK (version_number > 0),
    summary text NOT NULL,
    changed_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE(summary_id, version_number)
);


-- 3. Independent task deliverables.
-- Content is an array of flexible JSONB blocks.
CREATE TABLE public.task_deliverables (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id uuid NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
    completion_activity_id uuid
        REFERENCES public.task_activity_entries(id) ON DELETE SET NULL,
    title text NOT NULL CHECK (length(trim(title)) > 0),
    description text NOT NULL DEFAULT '',
    content jsonb NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(content) = 'array'),
    sort_order integer NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX task_deliverables_task_order_idx
ON public.task_deliverables(task_id, sort_order, created_at);


-- 4. Deliverable version history.
CREATE TABLE public.task_deliverable_versions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    deliverable_id uuid NOT NULL
        REFERENCES public.task_deliverables(id) ON DELETE CASCADE,
    version_number integer NOT NULL CHECK (version_number > 0),
    title text NOT NULL,
    description text NOT NULL DEFAULT '',
    content jsonb NOT NULL CHECK (jsonb_typeof(content) = 'array'),
    changed_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE(deliverable_id, version_number)
);


-- 5. Link deliverables to project sections.
-- A deliverable remains independent if a link is removed.
CREATE TABLE public.project_deliverable_links (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id uuid NOT NULL
        REFERENCES public.projects(id) ON DELETE CASCADE,
    deliverable_id uuid NOT NULL
        REFERENCES public.task_deliverables(id) ON DELETE CASCADE,
    section_title text NOT NULL DEFAULT 'Project Documentation',
    is_project_description boolean NOT NULL DEFAULT false,
    sort_order integer NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE(project_id, deliverable_id)
);

CREATE INDEX project_deliverable_links_project_order_idx
ON public.project_deliverable_links(project_id, sort_order);

CREATE UNIQUE INDEX one_description_deliverable_per_project
ON public.project_deliverable_links(project_id)
WHERE is_project_description = true;


-- Ensure a linked deliverable belongs to the selected project.
CREATE OR REPLACE FUNCTION public.validate_project_deliverable_link()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NOT EXISTS (
        WITH RECURSIVE task_ancestors AS (
            SELECT id, parent_task_id, project_id
            FROM public.tasks
            WHERE id = (
                SELECT task_id
                FROM public.task_deliverables
                WHERE id = NEW.deliverable_id
            )

            UNION ALL

            SELECT parent.id, parent.parent_task_id, parent.project_id
            FROM public.tasks parent
            JOIN task_ancestors child
              ON child.parent_task_id = parent.id
        )
        SELECT 1
        FROM task_ancestors
        WHERE project_id = NEW.project_id
    ) THEN
        RAISE EXCEPTION
            'The selected deliverable does not belong to this project.';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_project_deliverable_link_trigger
ON public.project_deliverable_links;

CREATE TRIGGER validate_project_deliverable_link_trigger
BEFORE INSERT OR UPDATE OF project_id, deliverable_id
ON public.project_deliverable_links
FOR EACH ROW
EXECUTE FUNCTION public.validate_project_deliverable_link();


-- =========================================================
-- ROW LEVEL SECURITY
-- =========================================================

ALTER TABLE public.task_completion_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_completion_summary_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_deliverables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_deliverable_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_deliverable_links ENABLE ROW LEVEL SECURITY;


-- Completion summaries: admin only.
CREATE POLICY "Admins manage task completion summaries"
ON public.task_completion_summaries
FOR ALL TO authenticated
USING ((SELECT public.is_admin()))
WITH CHECK ((SELECT public.is_admin()));


CREATE POLICY "Admins manage task completion summary versions"
ON public.task_completion_summary_versions
FOR ALL TO authenticated
USING ((SELECT public.is_admin()))
WITH CHECK ((SELECT public.is_admin()));


-- Deliverables: admins can manage; public can read only
-- deliverables linked to published projects.
CREATE POLICY "Admins manage task deliverables"
ON public.task_deliverables
FOR ALL TO authenticated
USING ((SELECT public.is_admin()))
WITH CHECK ((SELECT public.is_admin()));


CREATE POLICY "Public can read published project deliverables"
ON public.task_deliverables
FOR SELECT TO anon, authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.project_deliverable_links link
        JOIN public.projects project
          ON project.id = link.project_id
        WHERE link.deliverable_id = task_deliverables.id
          AND project.visibility = 'published'
    )
);


-- Deliverable versions: admin only.
CREATE POLICY "Admins manage task deliverable versions"
ON public.task_deliverable_versions
FOR ALL TO authenticated
USING ((SELECT public.is_admin()))
WITH CHECK ((SELECT public.is_admin()));


-- Project links: public can read links for published projects.
CREATE POLICY "Public can read published project deliverable links"
ON public.project_deliverable_links
FOR SELECT TO anon, authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.projects project
        WHERE project.id = project_deliverable_links.project_id
          AND project.visibility = 'published'
    )
);


CREATE POLICY "Admins manage project deliverable links"
ON public.project_deliverable_links
FOR ALL TO authenticated
USING ((SELECT public.is_admin()))
WITH CHECK ((SELECT public.is_admin()));


-- API permissions.
GRANT SELECT ON public.task_completion_summaries
TO authenticated;

GRANT INSERT, UPDATE, DELETE ON public.task_completion_summaries
TO authenticated;

GRANT SELECT ON public.task_completion_summary_versions
TO authenticated;

GRANT INSERT, UPDATE, DELETE ON public.task_completion_summary_versions
TO authenticated;

GRANT SELECT ON public.task_deliverables
TO anon, authenticated;

GRANT INSERT, UPDATE, DELETE ON public.task_deliverables
TO authenticated;

GRANT SELECT ON public.task_deliverable_versions
TO authenticated;

GRANT INSERT, UPDATE, DELETE ON public.task_deliverable_versions
TO authenticated;

GRANT SELECT ON public.project_deliverable_links
TO anon, authenticated;

GRANT INSERT, UPDATE, DELETE ON public.project_deliverable_links
TO authenticated;


-- =========================================================
-- PRESERVE AND MIGRATE LEGACY COMPLETION DATA
-- =========================================================

-- Existing completion summaries become independent summary records.
INSERT INTO public.task_completion_summaries (
    task_id,
    completion_activity_id,
    summary,
    completion_date
)
SELECT
    activity.task_id,
    activity.id,
    activity.details ->> 'outcome_summary',
    NULLIF(activity.details ->> 'completion_date', '')::date
FROM public.task_activity_entries activity
WHERE activity.event_type = 'completed'
  AND NULLIF(
      trim(activity.details ->> 'outcome_summary'),
      ''
  ) IS NOT NULL
ON CONFLICT (completion_activity_id) DO NOTHING;


-- Preserve the original summary as version 1.
INSERT INTO public.task_completion_summary_versions (
    summary_id,
    version_number,
    summary
)
SELECT
    summary.id,
    1,
    summary.summary
FROM public.task_completion_summaries summary
ON CONFLICT (summary_id, version_number) DO NOTHING;


-- Convert each old non-empty plain-text Deliverables field
-- into one independent paragraph-block deliverable.
WITH legacy_deliverables AS (
    SELECT
        activity.task_id,
        activity.id AS completion_activity_id,
        trim(activity.details ->> 'deliverables') AS legacy_text
    FROM public.task_activity_entries activity
    WHERE activity.event_type = 'completed'
      AND NULLIF(
          trim(activity.details ->> 'deliverables'),
          ''
      ) IS NOT NULL
),
inserted AS (
    INSERT INTO public.task_deliverables (
        task_id,
        completion_activity_id,
        title,
        content,
        sort_order
    )
    SELECT
        task_id,
        completion_activity_id,
        'Completion Deliverable',
        jsonb_build_array(
            jsonb_build_object(
                'id', gen_random_uuid(),
                'type', 'paragraph',
                'content', legacy_text
            )
        ),
        0
    FROM legacy_deliverables
    RETURNING id, title, description, content
)
INSERT INTO public.task_deliverable_versions (
    deliverable_id,
    version_number,
    title,
    description,
    content
)
SELECT
    id,
    1,
    title,
    description,
    content
FROM inserted;


-- IMPORTANT:
-- Existing task_activity_entries and projects.description
-- are intentionally preserved without deletion or overwrite.
