-- Drop the existing insert policy that requires delivery_address
DROP POLICY IF EXISTS "Anyone can create print requests" ON public.print_requests;

-- Create new insert policy without delivery_address requirement
CREATE POLICY "Anyone can create print requests"
ON public.print_requests
FOR INSERT
TO public
WITH CHECK (family_slug IS NOT NULL);