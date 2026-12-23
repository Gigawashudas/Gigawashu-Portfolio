ALTER TABLE public.tasks
DROP CONSTRAINT IF EXISTS tasks_priority_positive;

ALTER TABLE public.tasks
DROP COLUMN IF EXISTS priority;
