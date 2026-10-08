CREATE POLICY "Users in contacts can view each other profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  user_id IN (
    SELECT lc.user_id FROM public.lawyer_contacts lc
    JOIN public.lawyers l ON l.id = lc.lawyer_id
    WHERE l.user_id = auth.uid()
    UNION
    SELECT l.user_id FROM public.lawyer_contacts lc
    JOIN public.lawyers l ON l.id = lc.lawyer_id
    WHERE lc.user_id = auth.uid()
  )
);