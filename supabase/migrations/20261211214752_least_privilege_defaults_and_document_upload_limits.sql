-- Least-privilege defaults and document upload restrictions.
BEGIN;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON ALL TABLES IN SCHEMA public FROM authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC, anon;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_stay_by_session_token(text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_hotel_upsells(text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.start_checkin_session(text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.submit_checkin_session(text,jsonb,jsonb,jsonb,jsonb) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_checkin_session(date,date,text,text,integer) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.current_hotel_id() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.current_profile_role() TO authenticated, service_role;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLES FROM authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM PUBLIC, anon;

UPDATE storage.buckets
SET file_size_limit = 10485760,
    allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp','application/pdf']::text[]
WHERE id = 'documents';
COMMIT;
