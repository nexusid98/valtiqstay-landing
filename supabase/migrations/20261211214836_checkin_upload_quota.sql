-- Enforce a database-backed per-session guest document upload quota.
BEGIN;
ALTER TABLE public.checkin_sessions
  ADD COLUMN IF NOT EXISTS upload_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS upload_window_started_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.checkin_sessions
  ADD CONSTRAINT checkin_sessions_upload_count_nonnegative
  CHECK (upload_count >= 0);

CREATE OR REPLACE FUNCTION public.consume_checkin_upload_quota(p_token text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_count integer;
  v_window timestamptz;
BEGIN
  IF p_token IS NULL OR length(p_token) > 128 THEN
    RETURN false;
  END IF;

  SELECT upload_count, upload_window_started_at
    INTO v_count, v_window
  FROM public.checkin_sessions
  WHERE token = p_token
    AND status NOT IN ('submitted', 'expired')
    AND expires_at > pg_catalog.now()
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  IF v_window <= pg_catalog.now() - interval '1 hour' THEN
    UPDATE public.checkin_sessions
    SET upload_count = 1,
        upload_window_started_at = pg_catalog.now()
    WHERE token = p_token;
    RETURN true;
  END IF;

  IF v_count >= 100 THEN
    RETURN false;
  END IF;

  UPDATE public.checkin_sessions
  SET upload_count = upload_count + 1
  WHERE token = p_token;

  RETURN true;
END;
$function$;

REVOKE ALL ON FUNCTION public.consume_checkin_upload_quota(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_checkin_upload_quota(text) TO service_role;
COMMIT;
