-- Add the project-level Documentation URL.
ALTER TABLE public.projects
ADD COLUMN IF NOT EXISTS documentation_url TEXT;

-- Refresh PostgREST schema cache.
NOTIFY pgrst, 'reload schema';
