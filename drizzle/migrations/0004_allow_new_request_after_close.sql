DROP INDEX IF EXISTS public.lawyer_contacts_user_lawyer_unique;
CREATE UNIQUE INDEX IF NOT EXISTS lawyer_contacts_user_lawyer_open_unique
  ON public.lawyer_contacts (user_id, lawyer_id)
  WHERE COALESCE(status, 'pending') IN ('pending', 'accepted');