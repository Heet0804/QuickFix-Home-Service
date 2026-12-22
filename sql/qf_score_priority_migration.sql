BEGIN;

CREATE FUNCTION public.qf_priority_delay(p_score numeric)
RETURNS integer
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
    SELECT CASE
        WHEN p_score >= 90 THEN 0
        WHEN p_score >= 75 THEN 15
        WHEN p_score >= 60 THEN 30
        WHEN p_score >= 40 THEN 60
        ELSE 90
    END;
$$;

REVOKE ALL ON FUNCTION public.qf_priority_delay(numeric)
FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.qf_request_priority_allowed(
    p_request_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_uid uuid := auth.uid();
    v_req public.service_requests%ROWTYPE;
    v_delay integer;
BEGIN
    IF v_uid IS NULL THEN
        RETURN false;
    END IF;

    SELECT * INTO v_req
    FROM public.service_requests
    WHERE id = p_request_id;

    IF NOT FOUND THEN
        RETURN false;
    END IF;

    IF v_req.preferred_worker_id IS NOT NULL THEN
        RETURN v_req.preferred_worker_id = v_uid;
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.quotes q
        WHERE q.request_id = p_request_id
          AND q.worker_id = v_uid
    ) THEN
        RETURN true;
    END IF;

    IF v_req.status <> 'open'
       OR v_req.expires_at <= now()
       OR v_req.user_id = v_uid THEN
        RETURN false;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.workers w
        WHERE w.id = v_uid
          AND public.worker_shift_eligible(
              w, v_req.is_emergency
          )
          AND lower(trim(w.skill)) =
              lower(trim(v_req.category))
          AND public.is_worker_location_fresh(
              w.current_lat,
              w.current_lng,
              w.location_updated_at
          )
          AND v_req.customer_lat IS NOT NULL
          AND v_req.customer_lng IS NOT NULL
          AND public._haversine_km(
              w.current_lat,
              w.current_lng,
              v_req.customer_lat,
              v_req.customer_lng
          ) <= LEAST(COALESCE(w.radius, 0), 10)
    ) THEN
        RETURN false;
    END IF;

    IF v_req.is_emergency IS TRUE THEN
        RETURN true;
    END IF;

    SELECT public.qf_priority_delay(s.worker_score)
    INTO v_delay
    FROM public.get_worker_stats(v_uid) s;

    v_delay := COALESCE(v_delay, 90);

    IF now() >= v_req.created_at
        + v_delay * interval '1 second' THEN
        RETURN true;
    END IF;

    RETURN NOT EXISTS (
        SELECT 1
        FROM public.workers w
        CROSS JOIN LATERAL
            public.get_worker_stats(w.id) s
        WHERE w.id <> v_uid
          AND w.id <> v_req.user_id
          AND public.worker_shift_eligible(
              w, v_req.is_emergency
          )
          AND lower(trim(w.skill)) =
              lower(trim(v_req.category))
          AND public.is_worker_location_fresh(
              w.current_lat,
              w.current_lng,
              w.location_updated_at
          )
          AND public._haversine_km(
              w.current_lat,
              w.current_lng,
              v_req.customer_lat,
              v_req.customer_lng
          ) <= LEAST(COALESCE(w.radius, 0), 10)
          AND NOT EXISTS (
              SELECT 1
              FROM public.bookings b
              WHERE b.worker_id = w.id
                AND b.status IN (
                    'Accepted',
                    'Worker on Way',
                    'Arrived'
                )
          )
          AND public.qf_priority_delay(
              s.worker_score
          ) < v_delay
    );
END;
$$;

REVOKE ALL ON FUNCTION
public.qf_request_priority_allowed(uuid)
FROM PUBLIC, anon, authenticated;

DO $$
DECLARE
    v_definition text;
    v_anchor text;
BEGIN
    SELECT pg_get_functiondef(
        'public.get_worker_requests()'::regprocedure
    ) INTO v_definition;

    v_anchor := 'AND r.expires_at > now()';

    IF (
        length(v_definition)
        - length(replace(v_definition, v_anchor, ''))
    ) <> length(v_anchor) THEN
        RAISE EXCEPTION 'Unexpected request discovery definition';
    END IF;

    EXECUTE replace(
        v_definition,
        v_anchor,
        v_anchor || chr(10) ||
        'AND public.qf_request_priority_allowed(r.id)'
    );

    SELECT pg_get_functiondef(
        'public.submit_quote(uuid,integer)'::regprocedure
    ) INTO v_definition;

    v_anchor := '-- Lock the existing quotation, if present.';

    IF (
        length(v_definition)
        - length(replace(v_definition, v_anchor, ''))
    ) <> length(v_anchor) THEN
        RAISE EXCEPTION 'Unexpected quotation definition';
    END IF;

    EXECUTE replace(
        v_definition,
        v_anchor,
        $patch$
    IF NOT public.qf_request_priority_allowed(p_request_id) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This request is not yet available to you'
        );
    END IF;

    $patch$ || v_anchor
    );

    SELECT pg_get_functiondef(
        'public.can_read_request_translation(uuid,text)'::regprocedure
    ) INTO v_definition;

    v_anchor := 'AND r.expires_at > now()';

    IF (
        length(v_definition)
        - length(replace(v_definition, v_anchor, ''))
    ) <> length(v_anchor) THEN
        RAISE EXCEPTION 'Unexpected translation access definition';
    END IF;

    EXECUTE replace(
        v_definition,
        v_anchor,
        v_anchor || chr(10) ||
        'AND public.qf_request_priority_allowed(r.id)'
    );
END;
$$;

DO $$
DECLARE
    v_signature text;
BEGIN
    IF public.qf_priority_delay(100) <> 0
       OR public.qf_priority_delay(90) <> 0
       OR public.qf_priority_delay(89.9) <> 15
       OR public.qf_priority_delay(75) <> 15
       OR public.qf_priority_delay(74.9) <> 30
       OR public.qf_priority_delay(60) <> 30
       OR public.qf_priority_delay(59.9) <> 60
       OR public.qf_priority_delay(40) <> 60
       OR public.qf_priority_delay(39.9) <> 90
       OR public.qf_priority_delay(0) <> 90 THEN
        RAISE EXCEPTION 'Priority threshold test failed';
    END IF;

    FOREACH v_signature IN ARRAY ARRAY[
        'public.get_worker_requests()',
        'public.submit_quote(uuid,integer)',
        'public.can_read_request_translation(uuid,text)'
    ]
    LOOP
        IF position(
            'qf_request_priority_allowed'
            IN pg_get_functiondef(v_signature::regprocedure)
        ) = 0 THEN
            RAISE EXCEPTION
                'Priority integration missing: %', v_signature;
        END IF;
    END LOOP;

    IF has_function_privilege(
        'anon',
        'public.qf_request_priority_allowed(uuid)',
        'EXECUTE'
    ) OR has_function_privilege(
        'authenticated',
        'public.qf_request_priority_allowed(uuid)',
        'EXECUTE'
    ) THEN
        RAISE EXCEPTION 'Internal function access check failed';
    END IF;

    IF public.qf_request_priority_allowed(
        '00000000-0000-0000-0000-000000000000'::uuid
    ) IS DISTINCT FROM false THEN
        RAISE EXCEPTION 'Unauthorised request check failed';
    END IF;
END;
$$;

NOTIFY pgrst, 'reload schema';

COMMIT;
