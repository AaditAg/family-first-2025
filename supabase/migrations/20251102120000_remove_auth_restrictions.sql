-- Allow public access by family slug instead of Supabase auth

-- Relax constraints so records can be created without a Supabase user
ALTER TABLE public.photos ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.print_requests ALTER COLUMN user_id DROP NOT NULL;

-- Add family slug columns used by the application
ALTER TABLE public.photos ADD COLUMN IF NOT EXISTS family_slug TEXT;
ALTER TABLE public.print_requests ADD COLUMN IF NOT EXISTS family_slug TEXT;

-- Ensure existing data can still be viewed
UPDATE public.photos SET family_slug = COALESCE(family_slug, 'shared');
UPDATE public.print_requests SET family_slug = COALESCE(family_slug, 'shared');

-- Recreate triggers to enforce limits per family slug instead of user id
DROP TRIGGER IF EXISTS enforce_photo_limit ON public.photos;
DROP TRIGGER IF EXISTS enforce_print_limit ON public.print_requests;

CREATE OR REPLACE FUNCTION check_user_photo_limit()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_slug text := COALESCE(NEW.family_slug, '');
BEGIN
  IF target_slug = '' THEN
    RETURN NEW;
  END IF;

  IF (SELECT COUNT(*) FROM public.photos WHERE COALESCE(family_slug, '') = target_slug) >= 12 THEN
    RAISE EXCEPTION 'Family has reached the maximum limit of 12 photos';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER enforce_photo_limit
  BEFORE INSERT ON public.photos
  FOR EACH ROW
  EXECUTE FUNCTION check_user_photo_limit();

CREATE OR REPLACE FUNCTION check_user_print_limit()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_slug text := COALESCE(NEW.family_slug, '');
BEGIN
  IF target_slug = '' THEN
    RETURN NEW;
  END IF;

  IF (SELECT COUNT(*) FROM public.print_requests WHERE COALESCE(family_slug, '') = target_slug) >= 1 THEN
    RAISE EXCEPTION 'Family has already requested a print';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER enforce_print_limit
  BEFORE INSERT ON public.print_requests
  FOR EACH ROW
  EXECUTE FUNCTION check_user_print_limit();

-- Update policies to remove auth.uid() dependency
DROP POLICY IF EXISTS "Users can view all photos" ON public.photos;
DROP POLICY IF EXISTS "Users can insert their own photos" ON public.photos;
DROP POLICY IF EXISTS "Users can delete their own photos" ON public.photos;

CREATE POLICY "Public can view photos"
  ON public.photos FOR SELECT
  USING (true);

CREATE POLICY "Public can insert photos"
  ON public.photos FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Public can delete photos"
  ON public.photos FOR DELETE
  USING (true);

DROP POLICY IF EXISTS "Users can view own print requests" ON public.print_requests;
DROP POLICY IF EXISTS "Users can create own print requests" ON public.print_requests;
DROP POLICY IF EXISTS "Users can update own print requests" ON public.print_requests;

CREATE POLICY "Public can view print requests"
  ON public.print_requests FOR SELECT
  USING (true);

CREATE POLICY "Public can create print requests"
  ON public.print_requests FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Public can update print requests"
  ON public.print_requests FOR UPDATE
  USING (true);
