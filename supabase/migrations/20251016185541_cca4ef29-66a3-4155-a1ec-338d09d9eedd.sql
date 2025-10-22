-- Drop existing RLS policies on photos
DROP POLICY IF EXISTS "Users can view their own photos" ON photos;
DROP POLICY IF EXISTS "Users can insert their own photos" ON photos;
DROP POLICY IF EXISTS "Users can delete their own photos" ON photos;

-- Drop existing RLS policies on print_requests
DROP POLICY IF EXISTS "Users can view their own print requests" ON print_requests;
DROP POLICY IF EXISTS "Users can create their own print requests" ON print_requests;
DROP POLICY IF EXISTS "Users can update their own print requests" ON print_requests;

-- Make user_id nullable in photos table since we don't need auth
ALTER TABLE photos ALTER COLUMN user_id DROP NOT NULL;

-- Make user_id nullable in print_requests table
ALTER TABLE print_requests ALTER COLUMN user_id DROP NOT NULL;

-- Create public policies for photos
CREATE POLICY "Anyone can view photos"
ON photos FOR SELECT
USING (true);

CREATE POLICY "Anyone can insert photos"
ON photos FOR INSERT
WITH CHECK (true);

CREATE POLICY "Anyone can delete photos"
ON photos FOR DELETE
USING (true);

-- Create public policies for print_requests
CREATE POLICY "Anyone can view print requests"
ON print_requests FOR SELECT
USING (true);

CREATE POLICY "Anyone can create print requests"
ON print_requests FOR INSERT
WITH CHECK (true);

CREATE POLICY "Anyone can update print requests"
ON print_requests FOR UPDATE
USING (true);

-- Update storage policies to be public
DROP POLICY IF EXISTS "Users can upload their own photos" ON storage.objects;
DROP POLICY IF EXISTS "Users can view their own photos" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can upload photos" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view photos" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can delete photos" ON storage.objects;

CREATE POLICY "Public can upload family photos"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'family-photos');

CREATE POLICY "Public can view family photos"
ON storage.objects FOR SELECT
USING (bucket_id = 'family-photos');

CREATE POLICY "Public can delete family photos"
ON storage.objects FOR DELETE
USING (bucket_id = 'family-photos');