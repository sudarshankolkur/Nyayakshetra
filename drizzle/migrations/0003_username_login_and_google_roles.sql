-- New profiles get a unique (case-insensitive) username; existing duplicates are left untouched
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE base text; candidate text; n int := 0;
BEGIN
  base := regexp_replace(COALESCE(NULLIF(NEW.raw_user_meta_data->>'username',''), split_part(NEW.email, '@', 1)), '[^A-Za-z0-9_.]', '', 'g');
  IF length(base) < 3 THEN base := base || 'user'; END IF;
  candidate := base;
  WHILE EXISTS (SELECT 1 FROM public.profiles WHERE lower(username) = lower(candidate)) LOOP
    n := n + 1; candidate := base || n::text;
  END LOOP;
  INSERT INTO public.profiles (user_id, username, full_name)
  VALUES (NEW.id, candidate, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''));
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, CASE WHEN NEW.raw_user_meta_data->>'role' = 'lawyer' THEN 'lawyer'::app_role ELSE 'user'::app_role END);
  RETURN NEW;
END;
$function$;

-- Block a profile username change that collides with someone else's
CREATE OR REPLACE FUNCTION public.prevent_duplicate_username()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.username IS DISTINCT FROM OLD.username AND EXISTS (
    SELECT 1 FROM public.profiles WHERE lower(username) = lower(NEW.username) AND user_id <> NEW.user_id) THEN
    RAISE EXCEPTION 'This username is already taken. Please choose another.' USING ERRCODE = '23505';
  END IF;
  RETURN NEW;
END $function$;
REVOKE EXECUTE ON FUNCTION public.prevent_duplicate_username() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS profiles_unique_username ON public.profiles;
CREATE TRIGGER profiles_unique_username BEFORE UPDATE OF username ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_duplicate_username();

-- Username availability check for the sign-up form (returns only true/false)
CREATE OR REPLACE FUNCTION public.username_available(_username text)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$ SELECT NOT EXISTS (SELECT 1 FROM public.profiles WHERE lower(username) = lower(trim(_username))) $$;
GRANT EXECUTE ON FUNCTION public.username_available(text) TO anon, authenticated;

-- A brand-new (Google) account that chose "Lawyer" can switch its own role once
CREATE OR REPLACE FUNCTION public.claim_lawyer_role()
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  IF EXISTS (SELECT 1 FROM user_roles WHERE user_id = uid AND role = 'lawyer') THEN RETURN; END IF;
  IF EXISTS (SELECT 1 FROM lawyer_contacts WHERE user_id = uid) OR EXISTS (SELECT 1 FROM cases WHERE user_id = uid)
     OR (SELECT created_at FROM auth.users WHERE id = uid) < now() - interval '1 day' THEN
    RAISE EXCEPTION 'This account cannot be converted to a lawyer account';
  END IF;
  DELETE FROM user_roles WHERE user_id = uid AND role = 'user';
  INSERT INTO user_roles (user_id, role) VALUES (uid, 'lawyer');
END $function$;
REVOKE EXECUTE ON FUNCTION public.claim_lawyer_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_lawyer_role() TO authenticated;