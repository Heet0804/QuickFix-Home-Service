BEGIN;

ALTER TABLE public.service_requests
ADD COLUMN preferred_response_deadline timestamptz,
ADD COLUMN preference_fallback_at timestamptz,
ADD COLUMN preference_fallback_reason text;

CREATE FUNCTION public.qf_set_preference_deadline()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF NEW.preferred_worker_id IS NOT NULL THEN
        IF TG_OP = 'INSERT' THEN
            NEW.preferred_response_deadline :=
                now() + CASE
                    WHEN NEW.is_emergency IS TRUE
                    THEN interval '2 minutes'
                    ELSE interval '5 minutes'
                END;
        ELSIF NEW.preferred_worker_id
              IS DISTINCT FROM OLD.preferred_worker_id THEN
            NEW.preferred_response_deadline :=
                now() + CASE
                    WHEN NEW.is_emergency IS TRUE
                    THEN interval '2 minutes'
                    ELSE interval '5 minutes'
                END;
        END IF;
    ELSE
        NEW.preferred_response_deadline := NULL;
    END IF;

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.qf_set_preference_deadline()
FROM PUBLIC, anon, authenticated;

CREATE TRIGGER qf_set_preference_deadline_trigger
BEFORE INSERT OR UPDATE OF preferred_worker_id
ON public.service_requests
FOR EACH ROW
EXECUTE FUNCTION public.qf_set_preference_deadline();

UPDATE public.service_requests
SET preferred_response_deadline =
    now() + CASE
        WHEN is_emergency IS TRUE
        THEN interval '2 minutes'
        ELSE interval '5 minutes'
    END
WHERE preferred_worker_id IS NOT NULL
  AND status = 'open'
  AND expires_at > now();

CREATE INDEX qf_preference_deadline_idx
ON public.service_requests(preferred_response_deadline)
WHERE status = 'open'
  AND preferred_worker_id IS NOT NULL;

CREATE FUNCTION public.qf_release_preferred_request(
    p_request_id uuid,
    p_reason text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_req public.service_requests%ROWTYPE;
BEGIN
    IF p_reason IS NULL OR p_reason NOT IN (
        'worker_declined',
        'worker_withdrew',
        'response_timeout'
    ) THEN
        RETURN false;
    END IF;

    SELECT * INTO v_req
    FROM public.service_requests
    WHERE id = p_request_id
    FOR UPDATE;

    IF NOT FOUND
       OR v_req.status <> 'open'
       OR v_req.expires_at <= now()
       OR v_req.preferred_worker_id IS NULL
       OR v_req.booking_id IS NOT NULL
       OR v_req.accepted_quote_id IS NOT NULL THEN
        RETURN false;
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.quotes q
        WHERE q.request_id = p_request_id
          AND q.status IN (
              'quoted', 'countered', 'agreed'
          )
    ) THEN
        RETURN false;
    END IF;

    IF p_reason = 'response_timeout'
       AND (
           v_req.preferred_response_deadline IS NULL
           OR v_req.preferred_response_deadline > now()
       ) THEN
        RETURN false;
    END IF;

    UPDATE public.service_requests
    SET preferred_worker_id = NULL,
        preference_fee = 0,
        preferred_response_deadline = NULL,
        preference_fallback_at = now(),
        preference_fallback_reason = p_reason
    WHERE id = p_request_id;

    RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION
public.qf_release_preferred_request(uuid,text)
FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.qf_preferred_quote_fallback()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL
       OR auth.uid() IS DISTINCT FROM NEW.worker_id
       OR OLD.status IS NOT DISTINCT FROM NEW.status
       OR NEW.status NOT IN ('declined', 'withdrawn')
    THEN
        RETURN NEW;
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.service_requests r
        WHERE r.id = NEW.request_id
          AND r.preferred_worker_id = NEW.worker_id
          AND r.status = 'open'
    ) THEN
        PERFORM public.qf_release_preferred_request(
            NEW.request_id,
            CASE
                WHEN NEW.status = 'withdrawn'
                THEN 'worker_withdrew'
                ELSE 'worker_declined'
            END
        );
    END IF;

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION
public.qf_preferred_quote_fallback()
FROM PUBLIC, anon, authenticated;

CREATE TRIGGER qf_preferred_quote_fallback_trigger
AFTER UPDATE OF status
ON public.quotes
FOR EACH ROW
EXECUTE FUNCTION public.qf_preferred_quote_fallback();

CREATE FUNCTION public.qf_decline_preferred_request(
    p_request_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_req public.service_requests%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Not authenticated'
        );
    END IF;

    SELECT * INTO v_req
    FROM public.service_requests
    WHERE id = p_request_id
      AND preferred_worker_id = auth.uid()
      AND status = 'open'
      AND expires_at > now()
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Preferred request not found'
        );
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.quotes
        WHERE request_id = p_request_id
          AND status IN ('quoted', 'countered', 'agreed')
    ) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Use the existing quotation response options'
        );
    END IF;

    IF NOT public.qf_release_preferred_request(
        p_request_id, 'worker_declined'
    ) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Request cannot be released'
        );
    END IF;

    RETURN jsonb_build_object('success', true);
END;
$$;

REVOKE ALL ON FUNCTION
public.qf_decline_preferred_request(uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
public.qf_decline_preferred_request(uuid)
TO authenticated;

CREATE FUNCTION public.qf_sync_preferred_fallback()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_request record;
BEGIN
    FOR v_request IN
        SELECT r.id
        FROM public.service_requests r
        WHERE r.status = 'open'
          AND r.expires_at > now()
          AND r.preferred_worker_id IS NOT NULL
          AND r.preferred_response_deadline <= now()
          AND r.booking_id IS NULL
          AND r.accepted_quote_id IS NULL
          AND NOT EXISTS (
              SELECT 1
              FROM public.quotes q
              WHERE q.request_id = r.id
                AND q.status IN (
                    'quoted', 'countered', 'agreed'
                )
          )
        ORDER BY r.preferred_response_deadline
        LIMIT 200
        FOR UPDATE OF r SKIP LOCKED
    LOOP
        PERFORM public.qf_release_preferred_request(
            v_request.id,
            'response_timeout'
        );
    END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION
public.qf_sync_preferred_fallback()
FROM PUBLIC, anon, authenticated;

SELECT cron.schedule(
    'quickfix-preferred-fallback',
    '* * * * *',
    'SELECT public.qf_sync_preferred_fallback();'
);

DO $$
BEGIN
    IF has_function_privilege(
        'anon',
        'public.qf_decline_preferred_request(uuid)',
        'EXECUTE'
    ) THEN
        RAISE EXCEPTION 'Anonymous decline access detected';
    END IF;

    IF NOT has_function_privilege(
        'authenticated',
        'public.qf_decline_preferred_request(uuid)',
        'EXECUTE'
    ) THEN
        RAISE EXCEPTION 'Authenticated decline access missing';
    END IF;

    IF has_function_privilege(
        'authenticated',
        'public.qf_release_preferred_request(uuid,text)',
        'EXECUTE'
    ) OR has_function_privilege(
        'authenticated',
        'public.qf_sync_preferred_fallback()',
        'EXECUTE'
    ) THEN
        RAISE EXCEPTION 'Internal fallback access exposed';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM cron.job
        WHERE jobname = 'quickfix-preferred-fallback'
          AND active IS TRUE
          AND schedule = '* * * * *'
    ) THEN
        RAISE EXCEPTION 'Fallback scheduler missing';
    END IF;

    IF public.qf_release_preferred_request(
        '00000000-0000-0000-0000-000000000000'::uuid,
        'response_timeout'
    ) IS DISTINCT FROM false THEN
        RAISE EXCEPTION 'Invalid request test failed';
    END IF;
END;
$$;

NOTIFY pgrst, 'reload schema';

COMMIT;
