-- Ensure newly registered lawyers are visible in the marketplace by default
ALTER TABLE public.lawyers
ALTER COLUMN is_approved SET DEFAULT true;

-- Backfill existing lawyer profiles so all registered lawyers appear in marketplace
UPDATE public.lawyers
SET is_approved = true
WHERE is_approved IS DISTINCT FROM true;