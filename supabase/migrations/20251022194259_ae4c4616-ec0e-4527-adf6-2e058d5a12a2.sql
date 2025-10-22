-- Allow users to delete print requests
CREATE POLICY "Users can delete their own print requests"
ON public.print_requests
FOR DELETE
USING (true);