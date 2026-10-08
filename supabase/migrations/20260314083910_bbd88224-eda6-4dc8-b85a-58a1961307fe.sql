-- Allow marketplace to show lawyer names/usernames for lawyer accounts only
DROP POLICY IF EXISTS "Authenticated users can view lawyer profiles" ON public.profiles;

CREATE POLICY "Authenticated users can view lawyer profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (public.has_role(user_id, 'lawyer'::app_role));