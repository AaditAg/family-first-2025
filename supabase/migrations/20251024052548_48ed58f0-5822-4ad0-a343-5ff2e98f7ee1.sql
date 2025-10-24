-- Create families table
CREATE TABLE public.families (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.families ENABLE ROW LEVEL SECURITY;

-- Allow anyone to view families (needed for QR scanning)
CREATE POLICY "Anyone can view families"
  ON public.families
  FOR SELECT
  USING (true);

-- Only admins can create families
CREATE POLICY "Admins can insert families"
  ON public.families
  FOR INSERT
  WITH CHECK (is_admin());

-- Only admins can delete families
CREATE POLICY "Admins can delete families"
  ON public.families
  FOR DELETE
  USING (is_admin());

-- Seed existing families
INSERT INTO public.families (name, slug) VALUES
  ('Family 1', 'family1'),
  ('Family 2', 'family2'),
  ('Family 3', 'family3'),
  ('Family 4', 'family4'),
  ('Family 5', 'family5'),
  ('Family 6', 'family6'),
  ('Family 7', 'family7'),
  ('Family 8', 'family8'),
  ('Family 9', 'family9'),
  ('Family 10', 'family10'),
  ('Family 11', 'family11'),
  ('Family 12', 'family12');