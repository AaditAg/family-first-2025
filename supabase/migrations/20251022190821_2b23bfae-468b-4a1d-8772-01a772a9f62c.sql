-- Add print_requests table to supabase_realtime publication to enable real-time updates
ALTER PUBLICATION supabase_realtime ADD TABLE public.print_requests;