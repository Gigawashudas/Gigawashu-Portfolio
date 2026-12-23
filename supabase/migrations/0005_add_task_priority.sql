ALTER TABLE public.tasks
ADD COLUMN IF NOT EXISTS priority integer NOT NULL DEFAULT 1;

ALTER TABLE public.tasks
ADD CONSTRAINT tasks_priority_positive
CHECK (priority >= 1);
