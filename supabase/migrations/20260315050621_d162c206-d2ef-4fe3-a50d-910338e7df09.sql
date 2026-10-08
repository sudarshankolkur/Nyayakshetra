
CREATE TABLE public.lawyer_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lawyer_id uuid NOT NULL REFERENCES public.lawyers(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(lawyer_id, user_id)
);

ALTER TABLE public.lawyer_ratings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can view ratings"
  ON public.lawyer_ratings FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Users can insert own rating"
  ON public.lawyer_ratings FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own rating"
  ON public.lawyer_ratings FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);

-- Function to auto-update lawyer average rating
CREATE OR REPLACE FUNCTION public.update_lawyer_avg_rating()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  UPDATE public.lawyers
  SET rating = (
    SELECT COALESCE(AVG(rating), 0)
    FROM public.lawyer_ratings
    WHERE lawyer_id = COALESCE(NEW.lawyer_id, OLD.lawyer_id)
  )
  WHERE id = COALESCE(NEW.lawyer_id, OLD.lawyer_id);
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_avg_rating
  AFTER INSERT OR UPDATE OR DELETE ON public.lawyer_ratings
  FOR EACH ROW EXECUTE FUNCTION public.update_lawyer_avg_rating();
