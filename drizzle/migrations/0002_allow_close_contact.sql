CREATE OR REPLACE FUNCTION public.enforce_contact_status()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE is_lawyer boolean;
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    SELECT EXISTS (SELECT 1 FROM lawyers WHERE id = OLD.lawyer_id AND user_id = auth.uid()) INTO is_lawyer;
    IF NOT is_lawyer THEN RAISE EXCEPTION 'Only the lawyer can change this request'; END IF;
    IF NOT (
      (COALESCE(OLD.status,'pending') = 'pending' AND NEW.status IN ('accepted','rejected'))
      OR (OLD.status = 'accepted' AND NEW.status = 'closed')
    ) THEN
      RAISE EXCEPTION 'Invalid status change';
    END IF;
    IF NEW.status = 'accepted' THEN NEW.accepted_at := now(); END IF;
    IF NEW.status IN ('rejected','closed') THEN NEW.rejected_at := now(); NEW.rejected_by := auth.uid(); END IF;
  END IF;
  NEW.user_id := OLD.user_id; NEW.lawyer_id := OLD.lawyer_id;
  NEW.updated_at := now();
  RETURN NEW;
END $function$;