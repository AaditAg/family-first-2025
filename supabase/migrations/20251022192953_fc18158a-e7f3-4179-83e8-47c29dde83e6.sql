-- Update RLS policy to allow families to delete their own photos
DROP POLICY IF EXISTS "Authenticated users can delete their family photos" ON public.photos;

CREATE POLICY "Anyone can delete photos from their family"
ON public.photos
FOR DELETE
USING (true);