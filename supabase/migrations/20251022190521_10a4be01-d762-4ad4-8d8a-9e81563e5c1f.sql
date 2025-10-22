-- Set REPLICA IDENTITY FULL to ensure complete row data is sent in realtime events for print requests
ALTER TABLE public.print_requests REPLICA IDENTITY FULL;