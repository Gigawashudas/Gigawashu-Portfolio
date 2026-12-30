ALTER TABLE public.projects
DROP COLUMN IF EXISTS documentation_url;

NOTIFY pgrst, 'reload schema';
