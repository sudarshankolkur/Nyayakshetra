-- Deduplicate any existing duplicates first (keep oldest)
DELETE FROM public.lawyer_contacts a
USING public.lawyer_contacts b
WHERE a.user_id = b.user_id
  AND a.lawyer_id = b.lawyer_id
  AND a.created_at > b.created_at;

CREATE UNIQUE INDEX IF NOT EXISTS lawyer_contacts_user_lawyer_unique
  ON public.lawyer_contacts (user_id, lawyer_id);