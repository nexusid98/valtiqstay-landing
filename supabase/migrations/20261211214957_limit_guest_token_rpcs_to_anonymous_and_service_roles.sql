-- Restrict bearer-token guest RPCs to anonymous guests and trusted server role.
BEGIN;
REVOKE EXECUTE ON FUNCTION public.get_stay_by_session_token(text) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.get_hotel_upsells(text) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.start_checkin_session(text) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.submit_checkin_session(text,jsonb,jsonb,jsonb,jsonb) FROM authenticated;
COMMIT;
