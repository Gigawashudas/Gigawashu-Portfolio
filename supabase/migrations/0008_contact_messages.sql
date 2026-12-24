-- =========================================================
-- CONTACT MESSAGES
-- Public contact form submissions
-- =========================================================

CREATE TABLE public.contact_messages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL CHECK (
        length(trim(name)) BETWEEN 1 AND 100
    ),
    email text NOT NULL CHECK (
        length(trim(email)) BETWEEN 3 AND 254
    ),
    message text NOT NULL CHECK (
        length(trim(message)) BETWEEN 1 AND 5000
    ),
    status text NOT NULL DEFAULT 'new'
        CHECK (status IN ('new', 'read', 'archived')),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX contact_messages_created_at_idx
ON public.contact_messages(created_at DESC);

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

-- Visitors can submit messages only.
CREATE POLICY "Public can submit contact messages"
ON public.contact_messages
FOR INSERT
TO anon, authenticated
WITH CHECK (
    length(trim(name)) BETWEEN 1 AND 100
    AND length(trim(email)) BETWEEN 3 AND 254
    AND length(trim(message)) BETWEEN 1 AND 5000
    AND status = 'new'
);

-- Only authenticated admin can read and manage submissions.
CREATE POLICY "Admin manages contact messages"
ON public.contact_messages
FOR ALL
TO authenticated
USING ((SELECT public.is_admin()))
WITH CHECK ((SELECT public.is_admin()));

GRANT INSERT ON public.contact_messages TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.contact_messages TO authenticated;
