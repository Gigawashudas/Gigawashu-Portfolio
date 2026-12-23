-- =========================================================
-- PROJECTS AND ACADEMIC EVENTS
-- =========================================================

-- PROJECTS
CREATE TABLE public.projects (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    title text NOT NULL CHECK (length(trim(title)) > 0),
    slug text NOT NULL UNIQUE CHECK (length(trim(slug)) > 0),
    summary text NOT NULL DEFAULT '',
    description text NOT NULL DEFAULT '',
    status text NOT NULL DEFAULT 'ongoing'
        CHECK (status IN ('planned', 'ongoing', 'completed')),
    visibility text NOT NULL DEFAULT 'draft'
        CHECK (visibility IN ('draft', 'published')),
    technologies text[] NOT NULL DEFAULT '{}',
    repository_url text NOT NULL DEFAULT '',
    live_url text NOT NULL DEFAULT '',
    cover_image_url text NOT NULL DEFAULT '',
    started_on date,
    completed_on date,
    sort_order integer NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX projects_visibility_idx
ON public.projects(visibility);

CREATE INDEX projects_sort_idx
ON public.projects(sort_order, created_at DESC);


-- ACADEMIC EVENTS
CREATE TABLE public.academic_events (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    title text NOT NULL CHECK (length(trim(title)) > 0),
    slug text NOT NULL UNIQUE CHECK (length(trim(slug)) > 0),
    event_date date NOT NULL,
    category text NOT NULL CHECK (length(trim(category)) > 0),
    summary text NOT NULL DEFAULT '',
    description text NOT NULL DEFAULT '',
    notes text NOT NULL DEFAULT '',
    visibility text NOT NULL DEFAULT 'draft'
        CHECK (visibility IN ('draft', 'published')),
    sort_order integer NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX academic_events_date_idx
ON public.academic_events(event_date DESC);

CREATE INDEX academic_events_visibility_date_idx
ON public.academic_events(visibility, event_date DESC);


-- EVENT MEDIA
CREATE TABLE public.academic_event_media (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id uuid NOT NULL
        REFERENCES public.academic_events(id) ON DELETE CASCADE,
    media_type text NOT NULL
        CHECK (media_type IN ('image', 'document')),
    file_name text NOT NULL,
    storage_path text NOT NULL,
    mime_type text NOT NULL DEFAULT '',
    caption text NOT NULL DEFAULT '',
    sort_order integer NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX academic_event_media_event_idx
ON public.academic_event_media(event_id, sort_order);


-- MANY-TO-MANY EVENT / PROJECT RELATIONSHIP
CREATE TABLE public.event_projects (
    event_id uuid NOT NULL
        REFERENCES public.academic_events(id) ON DELETE CASCADE,
    project_id uuid NOT NULL
        REFERENCES public.projects(id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (event_id, project_id)
);

CREATE INDEX event_projects_project_idx
ON public.event_projects(project_id);


-- AUTOMATIC UPDATED_AT
CREATE TRIGGER projects_updated_at
BEFORE UPDATE ON public.projects
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER academic_events_updated_at
BEFORE UPDATE ON public.academic_events
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- ROW LEVEL SECURITY
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_event_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_projects ENABLE ROW LEVEL SECURITY;


-- PROJECTS
CREATE POLICY "Public can read published projects"
ON public.projects FOR SELECT
TO anon, authenticated
USING (
    visibility = 'published'
    OR (SELECT public.is_admin())
);

CREATE POLICY "Admin manages projects"
ON public.projects FOR ALL
TO authenticated
USING ((SELECT public.is_admin()))
WITH CHECK ((SELECT public.is_admin()));


-- ACADEMIC EVENTS
CREATE POLICY "Public can read published academic events"
ON public.academic_events FOR SELECT
TO anon, authenticated
USING (
    visibility = 'published'
    OR (SELECT public.is_admin())
);

CREATE POLICY "Admin manages academic events"
ON public.academic_events FOR ALL
TO authenticated
USING ((SELECT public.is_admin()))
WITH CHECK ((SELECT public.is_admin()));


-- EVENT MEDIA
CREATE POLICY "Public can read media of published events"
ON public.academic_event_media FOR SELECT
TO anon, authenticated
USING (
    (SELECT public.is_admin())
    OR EXISTS (
        SELECT 1
        FROM public.academic_events e
        WHERE e.id = academic_event_media.event_id
          AND e.visibility = 'published'
    )
);

CREATE POLICY "Admin manages academic event media"
ON public.academic_event_media FOR ALL
TO authenticated
USING ((SELECT public.is_admin()))
WITH CHECK ((SELECT public.is_admin()));


-- EVENT / PROJECT LINKS
CREATE POLICY "Public can read published event project links"
ON public.event_projects FOR SELECT
TO anon, authenticated
USING (
    (SELECT public.is_admin())
    OR (
        EXISTS (
            SELECT 1 FROM public.academic_events e
            WHERE e.id = event_projects.event_id
              AND e.visibility = 'published'
        )
        AND EXISTS (
            SELECT 1 FROM public.projects p
            WHERE p.id = event_projects.project_id
              AND p.visibility = 'published'
        )
    )
);

CREATE POLICY "Admin manages event project links"
ON public.event_projects FOR ALL
TO authenticated
USING ((SELECT public.is_admin()))
WITH CHECK ((SELECT public.is_admin()));


-- API PERMISSIONS
GRANT SELECT ON public.projects TO anon, authenticated;
GRANT SELECT ON public.academic_events TO anon, authenticated;
GRANT SELECT ON public.academic_event_media TO anon, authenticated;
GRANT SELECT ON public.event_projects TO anon, authenticated;

GRANT INSERT, UPDATE, DELETE ON public.projects TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.academic_events TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.academic_event_media TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.event_projects TO authenticated;


-- STORAGE BUCKET FOR EVENT IMAGES AND DOCUMENTS
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('academic-event-media', 'academic-event-media', true, 20971520)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public can view academic event files"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'academic-event-media');

CREATE POLICY "Admin uploads academic event files"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'academic-event-media'
    AND (SELECT public.is_admin())
);

CREATE POLICY "Admin updates academic event files"
ON storage.objects FOR UPDATE
TO authenticated
USING (
    bucket_id = 'academic-event-media'
    AND (SELECT public.is_admin())
)
WITH CHECK (
    bucket_id = 'academic-event-media'
    AND (SELECT public.is_admin())
);

CREATE POLICY "Admin deletes academic event files"
ON storage.objects FOR DELETE
TO authenticated
USING (
    bucket_id = 'academic-event-media'
    AND (SELECT public.is_admin())
);
