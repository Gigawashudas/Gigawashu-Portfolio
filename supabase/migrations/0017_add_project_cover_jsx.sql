ALTER TABLE public.projects
ADD COLUMN IF NOT EXISTS cover_jsx text NOT NULL DEFAULT '';

COMMENT ON COLUMN public.projects.cover_jsx IS
'Custom React JSX source used to render this project cover in an isolated sandbox.';
