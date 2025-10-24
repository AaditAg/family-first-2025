-- Drop existing restrictive policies on families table
DROP POLICY IF EXISTS "Admins can insert families" ON public.families;
DROP POLICY IF EXISTS "Admins can delete families" ON public.families;

-- Create new permissive policies that allow anyone to insert and delete
CREATE POLICY "Anyone can insert families"
ON public.families
FOR INSERT
TO public
WITH CHECK (true);

CREATE POLICY "Anyone can delete families"
ON public.families
FOR DELETE
TO public
USING (true);