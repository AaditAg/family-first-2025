-- Delete existing photos without user_id
DELETE FROM public.photos WHERE user_id IS NULL;

-- Delete existing print_requests without user_id
DELETE FROM public.print_requests WHERE user_id IS NULL;

-- Make user_id required in photos table
ALTER TABLE public.photos ALTER COLUMN user_id SET NOT NULL;

-- Add constraint to limit photos per user to 12
CREATE OR REPLACE FUNCTION check_user_photo_limit()
RETURNS TRIGGER AS $$
BEGIN
  IF (SELECT COUNT(*) FROM public.photos WHERE user_id = NEW.user_id) >= 12 THEN
    RAISE EXCEPTION 'User has reached the maximum limit of 12 photos';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER enforce_photo_limit
  BEFORE INSERT ON public.photos
  FOR EACH ROW
  EXECUTE FUNCTION check_user_photo_limit();

-- Update RLS policies for photos to be user-specific
DROP POLICY IF EXISTS "Anyone can view photos" ON public.photos;
DROP POLICY IF EXISTS "Anyone can insert photos" ON public.photos;
DROP POLICY IF EXISTS "Anyone can delete photos" ON public.photos;

CREATE POLICY "Users can view all photos"
  ON public.photos FOR SELECT
  USING (true);

CREATE POLICY "Users can insert their own photos"
  ON public.photos FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own photos"
  ON public.photos FOR DELETE
  USING (auth.uid() = user_id);

-- Make user_id required in print_requests
ALTER TABLE public.print_requests ALTER COLUMN user_id SET NOT NULL;

-- Add constraint to limit one print per user
CREATE OR REPLACE FUNCTION check_user_print_limit()
RETURNS TRIGGER AS $$
BEGIN
  IF (SELECT COUNT(*) FROM public.print_requests WHERE user_id = NEW.user_id) >= 1 THEN
    RAISE EXCEPTION 'User has already requested a print';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER enforce_print_limit
  BEFORE INSERT ON public.print_requests
  FOR EACH ROW
  EXECUTE FUNCTION check_user_print_limit();

-- Update RLS policies for print_requests
DROP POLICY IF EXISTS "Anyone can create print requests" ON public.print_requests;
DROP POLICY IF EXISTS "Anyone can view print requests" ON public.print_requests;
DROP POLICY IF EXISTS "Anyone can update print requests" ON public.print_requests;

CREATE POLICY "Users can view own print requests"
  ON public.print_requests FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own print requests"
  ON public.print_requests FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own print requests"
  ON public.print_requests FOR UPDATE
  USING (auth.uid() = user_id);

-- Add session_token to profiles for QR code verification
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS session_token TEXT;