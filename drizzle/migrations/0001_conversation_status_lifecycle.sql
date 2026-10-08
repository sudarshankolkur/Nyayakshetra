ALTER TABLE public.lawyer_contacts
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS accepted_at timestamptz,
  ADD COLUMN IF NOT EXISTS rejected_at timestamptz,
  ADD COLUMN IF NOT EXISTS rejected_by uuid;

ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS read_at timestamptz,
  ADD COLUMN IF NOT EXISTS sender_role text;

CREATE OR REPLACE FUNCTION public.enforce_contact_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE is_lawyer boolean;
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    SELECT EXISTS (SELECT 1 FROM lawyers WHERE id = OLD.lawyer_id AND user_id = auth.uid()) INTO is_lawyer;
    IF NOT is_lawyer THEN RAISE EXCEPTION 'Only the lawyer can change this request'; END IF;
    IF COALESCE(OLD.status,'pending') <> 'pending' OR NEW.status NOT IN ('accepted','rejected') THEN
      RAISE EXCEPTION 'Invalid status change';
    END IF;
    IF NEW.status = 'accepted' THEN NEW.accepted_at := now(); END IF;
    IF NEW.status = 'rejected' THEN NEW.rejected_at := now(); NEW.rejected_by := auth.uid(); END IF;
  END IF;
  NEW.user_id := OLD.user_id; NEW.lawyer_id := OLD.lawyer_id;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.enforce_contact_status() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_enforce_contact_status ON public.lawyer_contacts;
CREATE TRIGGER trg_enforce_contact_status BEFORE UPDATE ON public.lawyer_contacts
  FOR EACH ROW EXECUTE FUNCTION public.enforce_contact_status();

DROP POLICY IF EXISTS "Participants can send messages" ON public.messages;
CREATE POLICY "Participants can send messages" ON public.messages FOR INSERT TO authenticated
WITH CHECK (auth.uid() = sender_id AND contact_id IN (
  SELECT lc.id FROM lawyer_contacts lc WHERE lc.status = 'accepted' AND (lc.user_id = auth.uid()
    OR lc.lawyer_id IN (SELECT l.id FROM lawyers l WHERE l.user_id = auth.uid()))));

CREATE POLICY "Recipients can mark messages read" ON public.messages FOR UPDATE TO authenticated
USING (sender_id <> auth.uid() AND contact_id IN (
  SELECT lc.id FROM lawyer_contacts lc WHERE lc.user_id = auth.uid()
    OR lc.lawyer_id IN (SELECT l.id FROM lawyers l WHERE l.user_id = auth.uid())));

CREATE OR REPLACE FUNCTION public.messages_only_read_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.content := OLD.content; NEW.sender_id := OLD.sender_id; NEW.contact_id := OLD.contact_id;
  NEW.created_at := OLD.created_at; NEW.sender_role := OLD.sender_role;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_messages_only_read_at ON public.messages;
CREATE TRIGGER trg_messages_only_read_at BEFORE UPDATE ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.messages_only_read_at();

GRANT UPDATE ON public.messages TO authenticated;
ALTER TABLE public.lawyer_contacts REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.lawyer_contacts;