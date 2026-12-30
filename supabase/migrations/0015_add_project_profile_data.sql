ALTER TABLE public.projects
ADD COLUMN IF NOT EXISTS profile_data jsonb NOT NULL DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.projects.profile_data IS
'Structured portfolio profile content including highlights, features, benchmarks, engineering quality, release information, and resource links.';

NOTIFY pgrst, 'reload schema';
