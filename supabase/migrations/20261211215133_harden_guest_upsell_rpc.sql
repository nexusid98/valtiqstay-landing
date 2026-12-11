CREATE OR REPLACE FUNCTION public.get_hotel_upsells(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_hotel_id uuid;
  v_status text;
  v_expires_at timestamptz;
  v_items jsonb;
BEGIN
  IF p_token IS NULL OR length(p_token) > 128 THEN
    RETURN jsonb_build_object('error', 'invalid_token');
  END IF;

  SELECT hotel_id, status, expires_at
    INTO v_hotel_id, v_status, v_expires_at
  FROM public.checkin_sessions
  WHERE token = p_token;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'invalid_token');
  END IF;

  IF v_status = 'expired' OR v_expires_at < pg_catalog.now() THEN
    RETURN jsonb_build_object('error', 'expired_token');
  END IF;

  IF v_status = 'submitted' THEN
    RETURN jsonb_build_object('error', 'already_submitted');
  END IF;

  SELECT pg_catalog.jsonb_agg(
    pg_catalog.jsonb_build_object(
      'id', i.id,
      'hotel_id', i.hotel_id,
      'key', i.key,
      'label_it', i.label_it,
      'label_en', i.label_en,
      'description_it', i.description_it,
      'description_en', i.description_en,
      'price', i.price,
      'active', i.active,
      'display_order', i.display_order,
      'created_at', i.created_at
    )
    ORDER BY i.display_order ASC, i.created_at ASC
  )
  INTO v_items
  FROM public.upsell_items i
  WHERE i.hotel_id = v_hotel_id
    AND i.active = true;

  RETURN pg_catalog.jsonb_build_object(
    'hotel_id', v_hotel_id,
    'items', COALESCE(v_items, '[]'::jsonb)
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.get_hotel_upsells(text) FROM PUBLIC, authenticated;
GRANT EXECUTE ON FUNCTION public.get_hotel_upsells(text) TO anon, service_role;
