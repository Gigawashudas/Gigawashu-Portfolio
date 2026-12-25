ALTER TABLE public.projects
ADD COLUMN IF NOT EXISTS documentation_url text NOT NULL DEFAULT '';
