
-- Messages table for lawyer-user chat
CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contact_id uuid NOT NULL REFERENCES public.lawyer_contacts(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Users involved in the contact can view messages
CREATE POLICY "Participants can view messages"
ON public.messages FOR SELECT TO authenticated
USING (
  contact_id IN (
    SELECT id FROM public.lawyer_contacts
    WHERE user_id = auth.uid()
    OR lawyer_id IN (SELECT id FROM public.lawyers WHERE user_id = auth.uid())
  )
);

-- Users involved can send messages
CREATE POLICY "Participants can send messages"
ON public.messages FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = sender_id
  AND contact_id IN (
    SELECT id FROM public.lawyer_contacts
    WHERE user_id = auth.uid()
    OR lawyer_id IN (SELECT id FROM public.lawyers WHERE user_id = auth.uid())
  )
);

-- Enable realtime for messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
