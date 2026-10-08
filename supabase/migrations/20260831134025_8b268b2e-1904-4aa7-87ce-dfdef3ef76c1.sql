-- 1. Lock down SECURITY DEFINER trigger/internal functions from API roles
REVOKE ALL ON FUNCTION public.handle_new_user() FROM anon, authenticated, PUBLIC;
REVOKE ALL ON FUNCTION public.update_lawyer_avg_rating() FROM anon, authenticated, PUBLIC;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;

-- 2. cases: lawyers may only view cases of clients they have an accepted contact with
DROP POLICY IF EXISTS "Lawyers can view all cases" ON public.cases;
CREATE POLICY "Lawyers can view cases of connected clients"
ON public.cases FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'lawyer'::public.app_role)
  AND EXISTS (
    SELECT 1
    FROM public.lawyer_contacts lc
    JOIN public.lawyers l ON l.id = lc.lawyer_id
    WHERE l.user_id = auth.uid()
      AND lc.user_id = public.cases.user_id
      AND lc.status = 'accepted'
  )
);

DROP POLICY IF EXISTS "Users can view own cases" ON public.cases;
CREATE POLICY "Users can view own cases" ON public.cases FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can create own cases" ON public.cases;
CREATE POLICY "Users can create own cases" ON public.cases FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own cases" ON public.cases;
CREATE POLICY "Users can update own cases" ON public.cases FOR UPDATE TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can delete own cases" ON public.cases;
CREATE POLICY "Users can delete own cases" ON public.cases FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- 3. lawyers.mobile: no longer readable through the general listing
REVOKE SELECT (mobile) ON public.lawyers FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_lawyer_mobile(_lawyer_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT l.mobile
  FROM public.lawyers l
  WHERE l.id = _lawyer_id
    AND (
      l.user_id = auth.uid()
      OR public.has_role(auth.uid(), 'admin'::public.app_role)
      OR EXISTS (
        SELECT 1 FROM public.lawyer_contacts lc
        WHERE lc.lawyer_id = l.id
          AND lc.user_id = auth.uid()
          AND lc.status = 'accepted'
      )
    )
$$;

REVOKE ALL ON FUNCTION public.get_lawyer_mobile(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_lawyer_mobile(uuid) TO authenticated;

-- 4. user_roles policies scoped to authenticated
DROP POLICY IF EXISTS "Users can view own roles" ON public.user_roles;
CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Admins can manage roles" ON public.user_roles;
CREATE POLICY "Admins can manage roles" ON public.user_roles FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));