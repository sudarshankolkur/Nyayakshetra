
-- Lawyers table for extended lawyer profiles
CREATE TABLE public.lawyers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  bar_registration text NOT NULL,
  mobile text,
  state text,
  city text,
  experience_years integer DEFAULT 0,
  practice_areas text[] DEFAULT '{}',
  courts text[] DEFAULT '{}',
  important_cases text,
  law_firm text,
  bio text,
  profile_image text,
  rating numeric(2,1) DEFAULT 0.0,
  is_approved boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.lawyers ENABLE ROW LEVEL SECURITY;

-- Anyone can view approved lawyers (marketplace)
CREATE POLICY "Anyone can view approved lawyers" ON public.lawyers
  FOR SELECT TO authenticated
  USING (is_approved = true);

-- Lawyers can view own profile even if not approved
CREATE POLICY "Lawyers can view own profile" ON public.lawyers
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- Lawyers can insert own profile
CREATE POLICY "Lawyers can insert own profile" ON public.lawyers
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Lawyers can update own profile
CREATE POLICY "Lawyers can update own profile" ON public.lawyers
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);

-- Admins can manage all lawyers
CREATE POLICY "Admins can manage lawyers" ON public.lawyers
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- IPC Sections reference table
CREATE TABLE public.ipc_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section_number text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL,
  punishment text NOT NULL,
  keywords text[] DEFAULT '{}',
  example text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.ipc_sections ENABLE ROW LEVEL SECURITY;

-- Anyone authenticated can read IPC sections
CREATE POLICY "Anyone can read IPC sections" ON public.ipc_sections
  FOR SELECT TO authenticated USING (true);

-- Only admins can manage IPC sections
CREATE POLICY "Admins can manage IPC sections" ON public.ipc_sections
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Trigger for updated_at on lawyers
CREATE TRIGGER update_lawyers_updated_at
  BEFORE UPDATE ON public.lawyers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Lawyer contact requests table
CREATE TABLE public.lawyer_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lawyer_id uuid NOT NULL REFERENCES public.lawyers(id) ON DELETE CASCADE,
  case_id uuid REFERENCES public.cases(id) ON DELETE SET NULL,
  message text,
  status text DEFAULT 'pending',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.lawyer_contacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can create contacts" ON public.lawyer_contacts
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own contacts" ON public.lawyer_contacts
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Lawyers can view their contacts" ON public.lawyer_contacts
  FOR SELECT TO authenticated
  USING (lawyer_id IN (SELECT id FROM public.lawyers WHERE user_id = auth.uid()));

CREATE POLICY "Lawyers can update their contacts" ON public.lawyer_contacts
  FOR UPDATE TO authenticated
  USING (lawyer_id IN (SELECT id FROM public.lawyers WHERE user_id = auth.uid()));
