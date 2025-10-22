-- Drop triggers and functions with CASCADE
DROP TRIGGER IF EXISTS enforce_photo_limit ON public.photos CASCADE;
DROP FUNCTION IF EXISTS check_user_photo_limit() CASCADE;

DROP TRIGGER IF EXISTS enforce_print_limit ON public.print_requests CASCADE;
DROP FUNCTION IF EXISTS check_user_print_limit() CASCADE;

-- Recreate functions with proper search_path
CREATE OR REPLACE FUNCTION check_user_photo_limit()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (SELECT COUNT(*) FROM public.photos WHERE user_id = NEW.user_id) >= 12 THEN
    RAISE EXCEPTION 'User has reached the maximum limit of 12 photos';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION check_user_print_limit()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (SELECT COUNT(*) FROM public.print_requests WHERE user_id = NEW.user_id) >= 1 THEN
    RAISE EXCEPTION 'User has already requested a print';
  END IF;
  RETURN NEW;
END;
$$;

-- Recreate triggers
CREATE TRIGGER enforce_photo_limit
  BEFORE INSERT ON public.photos
  FOR EACH ROW
  EXECUTE FUNCTION check_user_photo_limit();

CREATE TRIGGER enforce_print_limit
  BEFORE INSERT ON public.print_requests
  FOR EACH ROW
  EXECUTE FUNCTION check_user_print_limit();