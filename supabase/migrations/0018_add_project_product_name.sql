ALTER TABLE public.projects
ADD COLUMN IF NOT EXISTS product_name text NOT NULL DEFAULT '';

COMMENT ON COLUMN public.projects.product_name IS
'Display name of the product represented by this project.';
