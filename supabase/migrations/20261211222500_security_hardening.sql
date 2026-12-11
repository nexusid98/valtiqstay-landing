-- ValtiqStay security hardening.
-- Non-destructive to guest/hotel records. Moves the currently unused Alloggiati
-- credential column into a non-exposed schema, strengthens guest session RPCs,
-- and tightens grants, RLS and missing FK indexes.

BEGIN;

-- Keep integration credentials outside the exposed public schema.
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA private TO service_role;

CREATE TABLE IF NOT EXISTS private.hotel_secrets (
  hotel_id uuid PRIMARY KEY REFERENCES public.hotels(id) ON DELETE CASCADE,
  alloggiati_credentials jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE private.hotel_secrets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE private.hotel_secrets FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE private.hotel_secrets TO service_role;

INSERT INTO private.hotel_secrets (hotel_id, alloggiati_credentials)
SELECT id, alloggiati_credentials
FROM public.hotels
WHERE alloggiati_credentials IS NOT NULL
ON CONFLICT (hotel_id) DO UPDATE
SET alloggiati_credentials = EXCLUDED.alloggiati_credentials,
    updated_at = now();

ALTER TABLE public.hotels DROP COLUMN IF EXISTS alloggiati_credentials;

-- Public guest endpoint: return an explicit allowlist, never whole hotel rows.
CREATE OR REPLACE FUNCTION public.get_stay_by_session_token(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_stay_id uuid;
  v_status text;
  v_expires_at timestamptz;
  v_result jsonb;
BEGIN
  IF p_token IS NULL OR length(p_token) > 128 THEN
    RETURN jsonb_build_object('error', 'invalid_token');
  END IF;

  SELECT stay_id, status, expires_at
    INTO v_stay_id, v_status, v_expires_at
  FROM public.checkin_sessions
  WHERE token = p_token;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'invalid_token');
  END IF;

  IF v_status = 'expired' OR v_expires_at < now() THEN
    RETURN jsonb_build_object('error', 'expired_token');
  END IF;

  IF v_status = 'submitted' THEN
    RETURN jsonb_build_object('error', 'already_submitted');
  END IF;

  SELECT jsonb_build_object(
    'stay', jsonb_build_object(
      'id', s.id,
      'hotel_id', s.hotel_id,
      'arrival_date', s.arrival_date,
      'departure_date', s.departure_date,
      'room_label', s.room_label,
      'booking_ref', s.booking_ref,
      'status', s.status,
      'created_at', s.created_at
    ),
    'hotel', jsonb_build_object(
      'id', h.id,
      'slug', h.slug,
      'name', h.name,
      'logo_url', h.logo_url,
      'hero_url', h.hero_url,
      'accent_navy', h.accent_navy,
      'accent_gold', h.accent_gold,
      'accent_champagne', h.accent_champagne,
      'locale', h.locale,
      'doc_retention_days', h.doc_retention_days,
      'created_at', h.created_at,
      'updated_at', h.updated_at
    ),
    'guests', (
      SELECT jsonb_agg(jsonb_build_object(
        'id', g.id,
        'stay_id', g.stay_id,
        'hotel_id', g.hotel_id,
        'is_lead', g.is_lead,
        'first_name', g.first_name,
        'last_name', g.last_name,
        'birth_date', g.birth_date,
        'birth_place', g.birth_place,
        'nationality', g.nationality,
        'doc_type', g.doc_type,
        'doc_number', g.doc_number,
        'doc_issuing_country', g.doc_issuing_country,
        'doc_expiry_date', g.doc_expiry_date,
        'created_at', g.created_at
      ) ORDER BY g.created_at)
      FROM public.guests g
      WHERE g.stay_id = v_stay_id
    )
  )
  INTO v_result
  FROM public.stays s
  JOIN public.hotels h ON h.id = s.hotel_id
  WHERE s.id = v_stay_id;

  RETURN v_result;
END;
$function$;

-- Increase newly issued bearer-token entropy from 32 bits to approximately 244 bits.
CREATE OR REPLACE FUNCTION public.create_checkin_session(p_arrival_date date, p_departure_date date, p_room_label text DEFAULT NULL::text, p_booking_ref text DEFAULT NULL::text, p_expires_hours integer DEFAULT 48)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
          DECLARE
            v_hotel_id      UUID;
              v_hotel_slug    TEXT;
                v_hotel_locale  TEXT;
                  v_stay_id       UUID;
                    v_session_id    UUID;
                      v_token         TEXT;
                        v_expires_at    TIMESTAMPTZ;
                          v_attempts      INT := 0;
                            v_max_attempts  CONSTANT INT := 10;
                            BEGIN
                              -- Tenant is derived from the caller's profile — never from a parameter.
                                SELECT pr.hotel_id, h.slug, h.locale
                                  INTO v_hotel_id, v_hotel_slug, v_hotel_locale
                                    FROM public.profiles pr
                                      JOIN public.hotels h ON h.id = pr.hotel_id
                                        WHERE pr.id = auth.uid();

                                          IF NOT FOUND THEN
                                              RAISE EXCEPTION 'staff_only';
                                                END IF;

                                                  IF p_arrival_date IS NULL OR p_departure_date IS NULL
                                                       OR p_arrival_date >= p_departure_date THEN
                                                           RAISE EXCEPTION 'invalid_data';
                                                             END IF;

                                                               IF p_expires_hours IS NULL OR p_expires_hours < 1 OR p_expires_hours > 720 THEN
                                                                   RAISE EXCEPTION 'invalid_data';
                                                                     END IF;

                                                                       -- One stay per hotel+booking (partial unique index below) — surface a
                                                                         -- duplicate booking as a readable error instead of a raw unique_violation.
                                                                           BEGIN
                                                                               INSERT INTO public.stays (
                                                                                     hotel_id, arrival_date, departure_date, room_label, booking_ref, status
                                                                                         ) VALUES (
                                                                                               v_hotel_id,
                                                                                                     p_arrival_date,
                                                                                                           p_departure_date,
                                                                                                                 NULLIF(p_room_label, ''),
                                                                                                                       NULLIF(p_booking_ref, ''),
                                                                                                                             'pending'
                                                                                                                                 )
                                                                                                                                     RETURNING id INTO v_stay_id;
                                                                                                                                       EXCEPTION
                                                                                                                                           WHEN unique_violation THEN
                                                                                                                                                 RAISE EXCEPTION 'duplicate_booking';
                                                                                                                                                   END;

                                                                                                                                                     v_expires_at := now() + make_interval(hours => p_expires_hours);

                                                                                                                                                       -- URL-safe token: {hotel-slug}-arrivo-{8 hex chars}, e.g.
                                                                                                                                                         -- bella-vista-arrivo-3fa91c20. Regenerate on unique_violation (token column
                                                                                                                                                           -- is UNIQUE) until a free token is found, then give up loudly.
                                                                                                                                                             LOOP
                                                                                                                                                                 v_attempts := v_attempts + 1;
                                                                                                                                                                     v_token := v_hotel_slug || '-arrivo-'
                                                                                                                                                                                    || replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');

                                                                                                                                                                                        BEGIN
                                                                                                                                                                                              INSERT INTO public.checkin_sessions (
                                                                                                                                                                                                      stay_id, hotel_id, token, status, expires_at
                                                                                                                                                                                                            ) VALUES (
                                                                                                                                                                                                                    v_stay_id, v_hotel_id, v_token, 'pending', v_expires_at
                                                                                                                                                                                                                          )
                                                                                                                                                                                                                                RETURNING id INTO v_session_id;
                                                                                                                                                                                                                                      EXIT;
                                                                                                                                                                                                                                          EXCEPTION
                                                                                                                                                                                                                                                WHEN unique_violation THEN
                                                                                                                                                                                                                                                        IF v_attempts >= v_max_attempts THEN
                                                                                                                                                                                                                                                                  RAISE EXCEPTION 'token_collision';
                                                                                                                                                                                                                                                                          END IF;
                                                                                                                                                                                                                                                                              END;
                                                                                                                                                                                                                                                                                END LOOP;

                                                                                                                                                                                                                                                                                  INSERT INTO public.audit_logs (
                                                                                                                                                                                                                                                                                      hotel_id, actor_id, action, entity_type, entity_id, metadata
                                                                                                                                                                                                                                                                                        ) VALUES (
                                                                                                                                                                                                                                                                                            v_hotel_id,
                                                                                                                                                                                                                                                                                                auth.uid(),
                                                                                                                                                                                                                                                                                                    'session_created',
                                                                                                                                                                                                                                                                                                        'checkin_sessions',
                                                                                                                                                                                                                                                                                                            v_session_id,
                                                                                                                                                                                                                                                                                                                jsonb_build_object(
                                                                                                                                                                                                                                                                                                                      'booking_ref',   NULLIF(p_booking_ref, ''),
                                                                                                                                                                                                                                                                                                                            'room_label',    NULLIF(p_room_label, ''),
                                                                                                                                                                                                                                                                                                                                  'expires_hours', p_expires_hours
                                                                                                                                                                                                                                                                                                                                      )
                                                                                                                                                                                                                                                                                                                                        );

                                                                                                                                                                                                                                                                                                                                          RETURN jsonb_build_object(
                                                                                                                                                                                                                                                                                                                                              'ok',         true,
                                                                                                                                                                                                                                                                                                                                                  'stay_id',    v_stay_id,
                                                                                                                                                                                                                                                                                                                                                      'session_id', v_session_id,
                                                                                                                                                                                                                                                                                                                                                          'token',      v_token,
                                                                                                                                                                                                                                                                                                                                                              'expires_at', v_expires_at,
                                                                                                                                                                                                                                                                                                                                                                  -- Path convention of the app: /{locale}/c/{token}; the hotel's default
                                                                                                                                                                                                                                                                                                                                                                      -- locale is the best available signal here (guest links open there).
                                                                                                                                                                                                                                                                                                                                                                          'link_path',  '/' || COALESCE(v_hotel_locale, 'it') || '/c/' || v_token
                                                                                                                                                                                                                                                                                                                                                                            );
                                                                                                                                                                                                                                                                                                                                                                            END;
                                                                                                                                                                                                                                                                                                                                                                            $function$


-- Serialize guest entry/submission against concurrent requests.
CREATE OR REPLACE FUNCTION public.start_checkin_session(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_stay_id  UUID;
  v_status   TEXT;
  v_expires_at TIMESTAMPTZ;
BEGIN
  SELECT stay_id, status, expires_at
  INTO v_stay_id, v_status, v_expires_at
  FROM public.checkin_sessions
  WHERE token = p_token
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'invalid_token');
  END IF;

  IF v_status = 'expired' OR v_expires_at < now() THEN
    RETURN jsonb_build_object('error', 'expired_token');
  END IF;

  IF v_status = 'submitted' THEN
    RETURN jsonb_build_object('error', 'already_submitted');
  END IF;

  IF v_status = 'pending' THEN
    UPDATE public.checkin_sessions
    SET status = 'in_progress'
    WHERE token = p_token;
  END IF;

  RETURN jsonb_build_object('ok', true, 'status', 'in_progress');
END;
$function$

CREATE OR REPLACE FUNCTION public.submit_checkin_session(p_token text, p_guests jsonb, p_documents jsonb, p_upsells jsonb, p_consent jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_stay_id     UUID;
  v_hotel_id    UUID;
  v_session_id  UUID;
  v_status      TEXT;
  v_expires_at  TIMESTAMPTZ;

  v_guest       JSONB;
  v_guest_id    UUID;
  v_lead_id     UUID;
  v_guest_ids   UUID[] := '{}';
  v_idx         INT := 0;
  v_guest_count INT := 0;

  v_doc         JSONB;
  v_doc_idx     INT;
  v_doc_count   INT := 0;

  v_upsell      JSONB;
  v_upsell_qty  INT;
  v_upsell_count INT := 0;

  v_consent_granted BOOLEAN;
  v_consent_purpose TEXT;
  v_consent_text    TEXT;
  v_ip              TEXT;
  v_ua              TEXT;
BEGIN
  SELECT id, stay_id, hotel_id, status, expires_at
  INTO v_session_id, v_stay_id, v_hotel_id, v_status, v_expires_at
  FROM public.checkin_sessions
  WHERE token = p_token
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'invalid_token');
  END IF;

  IF v_status = 'expired' OR v_expires_at < now() THEN
    RETURN jsonb_build_object('error', 'expired_token');
  END IF;

  IF v_status = 'submitted' THEN
    RETURN jsonb_build_object('error', 'already_submitted');
  END IF;

  -- Validate payload shape and bound the work a public bearer-token RPC can trigger.
  IF jsonb_typeof(COALESCE(p_guests, '[]'::jsonb)) IS DISTINCT FROM 'array'
     OR jsonb_typeof(COALESCE(p_documents, '[]'::jsonb)) IS DISTINCT FROM 'array'
     OR jsonb_typeof(COALESCE(p_upsells, '[]'::jsonb)) IS DISTINCT FROM 'array'
     OR (p_consent IS NOT NULL AND jsonb_typeof(p_consent) NOT IN ('object', 'null')) THEN
    RAISE EXCEPTION 'invalid_data';
  END IF;
  IF jsonb_array_length(COALESCE(p_guests, '[]'::jsonb)) > 50
     OR jsonb_array_length(COALESCE(p_documents, '[]'::jsonb)) > 100
     OR jsonb_array_length(COALESCE(p_upsells, '[]'::jsonb)) > 50 THEN
    RAISE EXCEPTION 'invalid_data';
  END IF;

  IF COALESCE(p_guests, '[]'::jsonb) = '[]'::jsonb THEN
    RETURN jsonb_build_object('error', 'no_guests');
  END IF;

  -- ---------------------------------------------------------------- guests --
  FOR v_guest IN SELECT * FROM jsonb_array_elements(COALESCE(p_guests, '[]'::jsonb)) LOOP
    IF jsonb_typeof(v_guest) IS DISTINCT FROM 'object'
       OR NULLIF(btrim(v_guest->>'first_name'), '') IS NULL
       OR NULLIF(btrim(v_guest->>'last_name'), '') IS NULL
       OR length(v_guest->>'first_name') > 120
       OR length(v_guest->>'last_name') > 120
       OR length(COALESCE(v_guest->>'doc_number', '')) > 64 THEN
      RAISE EXCEPTION 'invalid_data';
    END IF;

    v_guest_id := NULLIF(v_guest->>'id', '')::uuid;
    IF v_guest_id IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM public.guests g WHERE g.id = v_guest_id AND g.stay_id = v_stay_id
    ) THEN
      RAISE EXCEPTION 'invalid_data';
    END IF;

    IF v_guest_id IS NOT NULL
       AND EXISTS (SELECT 1 FROM public.guests g
                   WHERE g.id = v_guest_id AND g.stay_id = v_stay_id) THEN
      UPDATE public.guests g SET
        first_name          = COALESCE(NULLIF(v_guest->>'first_name', ''), g.first_name),
        last_name           = COALESCE(NULLIF(v_guest->>'last_name', ''), g.last_name),
        birth_date          = COALESCE(NULLIF(v_guest->>'birth_date', '')::date, g.birth_date),
        birth_place         = COALESCE(NULLIF(v_guest->>'birth_place', ''), g.birth_place),
        nationality         = COALESCE(NULLIF(v_guest->>'nationality', ''), g.nationality),
        doc_type            = COALESCE(NULLIF(v_guest->>'doc_type', ''), g.doc_type),
        doc_number          = COALESCE(NULLIF(v_guest->>'doc_number', ''), g.doc_number),
        doc_issuing_country = COALESCE(NULLIF(v_guest->>'doc_issuing_country', ''), g.doc_issuing_country),
        doc_expiry_date     = COALESCE(NULLIF(v_guest->>'doc_expiry_date', '')::date, g.doc_expiry_date)
      WHERE g.id = v_guest_id;
    ELSE
      INSERT INTO public.guests (
        stay_id, hotel_id, is_lead,
        first_name, last_name, birth_date, birth_place, nationality,
        doc_type, doc_number, doc_issuing_country, doc_expiry_date
      ) VALUES (
        v_stay_id, v_hotel_id, COALESCE((v_guest->>'is_lead')::boolean, false),
        NULLIF(v_guest->>'first_name', ''),
        NULLIF(v_guest->>'last_name', ''),
        NULLIF(v_guest->>'birth_date', '')::date,
        NULLIF(v_guest->>'birth_place', ''),
        NULLIF(v_guest->>'nationality', ''),
        NULLIF(v_guest->>'doc_type', ''),
        NULLIF(v_guest->>'doc_number', ''),
        NULLIF(v_guest->>'doc_issuing_country', ''),
        NULLIF(v_guest->>'doc_expiry_date', '')::date
      )
      RETURNING id INTO v_guest_id;
    END IF;

    IF COALESCE((v_guest->>'is_lead')::boolean, false) AND v_lead_id IS NULL THEN
      v_lead_id := v_guest_id;
    END IF;

    v_guest_ids := array_append(v_guest_ids, v_guest_id);
    v_guest_count := v_guest_count + 1;
  END LOOP;

  -- ------------------------------------------------------------ documents --
  FOR v_doc IN SELECT * FROM jsonb_array_elements(COALESCE(p_documents, '[]'::jsonb)) LOOP
    -- guest_index must be in range and storage_path must live under the hotel
    v_doc_idx := (v_doc->>'guest_index')::int;
    IF v_doc_idx IS NULL OR v_doc_idx < 0 OR v_doc_idx >= array_length(v_guest_ids, 1) THEN
      CONTINUE;
    END IF;
    IF NULLIF(v_doc->>'storage_path', '') IS NULL
       OR v_doc->>'storage_path' NOT LIKE v_hotel_id::text || '/%'
       OR position('..' in v_doc->>'storage_path') > 0
       OR length(v_doc->>'storage_path') > 512 THEN
      CONTINUE;
    END IF;

    INSERT INTO public.documents (
      guest_id, hotel_id, storage_path,
      doc_type, issuing_country, doc_number, expiry_date
    ) VALUES (
      v_guest_ids[v_doc_idx + 1],
      v_hotel_id,
      v_doc->>'storage_path',
      NULLIF(v_doc->>'doc_type', ''),
      NULLIF(v_doc->>'issuing_country', ''),
      NULLIF(v_doc->>'doc_number', ''),
      NULLIF(v_doc->>'expiry_date', '')::date
    );

    v_doc_count := v_doc_count + 1;
  END LOOP;

  -- -------------------------------------------------------------- upsells --
  FOR v_upsell IN SELECT * FROM jsonb_array_elements(COALESCE(p_upsells, '[]'::jsonb)) LOOP
    v_upsell_qty := COALESCE((v_upsell->>'quantity')::int, 1);
    IF v_upsell_qty <= 0 OR v_upsell_qty > 20 THEN
      RAISE EXCEPTION 'invalid_data';
    END IF;

    -- Only insert if the item actually belongs to this hotel (tenant isolation)
    INSERT INTO public.upsell_requests (stay_id, hotel_id, item_id, quantity, status)
    SELECT v_stay_id, v_hotel_id, i.id, v_upsell_qty, 'requested'
    FROM public.upsell_items i
    WHERE i.id = NULLIF(v_upsell->>'item_id', '')::uuid
      AND i.hotel_id = v_hotel_id;

    IF FOUND THEN
      v_upsell_count := v_upsell_count + 1;
    END IF;
  END LOOP;

  -- -------------------------------------------------------------- consent --
  IF v_lead_id IS NOT NULL THEN
    v_consent_granted := COALESCE((p_consent->>'granted')::boolean, false);
    v_consent_purpose := COALESCE(NULLIF(p_consent->>'purpose', ''), 'marketing');
    v_consent_text    := p_consent->>'text_shown';
    v_ip              := NULLIF(p_consent->>'ip_address', '');
    v_ua              := NULLIF(p_consent->>'user_agent', '');

    INSERT INTO public.consents (
      guest_id, hotel_id, purpose, granted, text_shown, ip_address, user_agent
    ) VALUES (
      v_lead_id, v_hotel_id,
      v_consent_purpose, v_consent_granted, v_consent_text, v_ip, v_ua
    );
  END IF;

  -- ----------------------------------------------------------------- audit --
  INSERT INTO public.audit_logs (
    hotel_id, action, entity_type, entity_id, metadata
  ) VALUES (
    v_hotel_id, 'checkin_submitted', 'checkin_session', v_session_id,
    jsonb_build_object(
      'guest_count',   v_guest_count,
      'document_count', v_doc_count,
      'upsell_count',  v_upsell_count,
      'consent_granted', COALESCE((p_consent->>'granted')::boolean, false)
    )
  );

  -- ------------------------------------------------------- finalize session --
  UPDATE public.checkin_sessions
  SET status = 'submitted', submitted_at = now()
  WHERE id = v_session_id;

  RETURN jsonb_build_object(
    'ok', true,
    'stay_id', v_stay_id,
    'guest_count',   v_guest_count,
    'document_count', v_doc_count,
    'upsell_count',  v_upsell_count
  );
EXCEPTION
  WHEN OTHERS THEN
    -- Do not return internal SQL errors to an unauthenticated guest.
    RETURN jsonb_build_object('error', 'invalid_data');
END;
$function$


-- Remove direct table access from anon; guest operations remain available only
-- through the narrowly scoped SECURITY DEFINER RPCs below.
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon;

-- Reassert intended RPC audience. Guest RPCs are explicit public API endpoints;
-- staff-only helpers and session creation are never callable by anon/PUBLIC.
REVOKE ALL ON FUNCTION public.get_stay_by_session_token(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_stay_by_session_token(text) TO anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.get_hotel_upsells(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_hotel_upsells(text) TO anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.start_checkin_session(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.start_checkin_session(text) TO anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.submit_checkin_session(text, jsonb, jsonb, jsonb, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_checkin_session(text, jsonb, jsonb, jsonb, jsonb) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.create_checkin_session(date, date, text, text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_checkin_session(date, date, text, text, integer) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.current_hotel_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_hotel_id() TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.current_profile_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_profile_role() TO authenticated, service_role;

-- An audit event must belong to the authenticated caller's hotel and identity.
DROP POLICY IF EXISTS audit_logs_staff_insert ON public.audit_logs;
CREATE POLICY audit_logs_staff_insert ON public.audit_logs
FOR INSERT TO authenticated
WITH CHECK (
  hotel_id = (SELECT public.current_hotel_id())
  AND actor_id = (SELECT auth.uid())
);

-- Avoid per-row re-evaluation of auth.uid() in these policies.
DROP POLICY IF EXISTS profiles_self_delete ON public.profiles;
CREATE POLICY profiles_self_delete ON public.profiles
FOR DELETE TO authenticated
USING (id = (SELECT auth.uid()));

-- Use role targeting rather than deprecated auth.role() checks.
DROP POLICY IF EXISTS staff_access_documents ON storage.objects;
CREATE POLICY staff_access_documents ON storage.objects
FOR ALL TO authenticated
USING (
  bucket_id = 'documents'
  AND (storage.foldername(name))[1] = (SELECT public.current_hotel_id())::text
)
WITH CHECK (
  bucket_id = 'documents'
  AND (storage.foldername(name))[1] = (SELECT public.current_hotel_id())::text
);

-- Add covering indexes for foreign keys flagged by the live advisor.
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_id
  ON public.audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_checkin_sessions_hotel_id
  ON public.checkin_sessions(hotel_id);
CREATE INDEX IF NOT EXISTS idx_consents_hotel_id
  ON public.consents(hotel_id);
CREATE INDEX IF NOT EXISTS idx_upsell_requests_item_id
  ON public.upsell_requests(item_id);

COMMIT;
