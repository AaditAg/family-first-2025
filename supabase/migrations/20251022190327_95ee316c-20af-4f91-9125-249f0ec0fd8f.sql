-- Set REPLICA IDENTITY FULL to ensure complete row data is sent in realtime events
ALTER TABLE public.photos REPLICA IDENTITY FULL;