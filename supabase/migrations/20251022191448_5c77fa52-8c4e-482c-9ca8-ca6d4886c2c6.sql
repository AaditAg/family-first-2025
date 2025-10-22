-- Enable REPLICA IDENTITY FULL for photos table to ensure DELETE events include full row data
ALTER TABLE public.photos REPLICA IDENTITY FULL;

-- Also add photos to supabase_realtime publication if not already added
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND tablename = 'photos'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.photos;
  END IF;
END $$;