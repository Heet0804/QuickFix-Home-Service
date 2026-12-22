BEGIN;

CREATE TABLE public.qf_worker_rejection_events (
    booking_id text PRIMARY KEY,
    worker_id uuid NOT NULL
        REFERENCES public.workers(id) ON DELETE CASCADE,
    rejected_at timestamptz NOT NULL DEFAULT now(),
    excused boolean NOT NULL DEFAULT false
);

ALTER TABLE public.qf_worker_rejection_events
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.qf_worker_rejection_events
FROM PUBLIC, anon, authenticated;

CREATE INDEX qf_worker_rejection_history_idx
ON public.qf_worker_rejection_events(worker_id, rejected_at);

CREATE FUNCTION public.qf_worker_rejection_penalty(p_worker_id uuid)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT LEAST(
        24,
        GREATEST(0, COUNT(*)::integer - 2) * 3
    )
    FROM public.qf_worker_rejection_events
    WHERE worker_id = p_worker_id
      AND rejected_at >= now() - interval '14 days'
      AND excused IS FALSE;
$$;

REVOKE ALL ON FUNCTION public.qf_worker_rejection_penalty(uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.qf_worker_rejection_penalty(uuid)
TO authenticated;

CREATE OR REPLACE FUNCTION public.reject_booking(p_booking_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    v_worker_id uuid := auth.uid();
BEGIN
    IF v_worker_id IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Not authenticated'
        );
    END IF;

    PERFORM set_config('quickfix.trusted_write', 'true', true);

    UPDATE public.bookings
    SET status = 'Rejected',
        w_status = 'Rejected'
    WHERE id = p_booking_id
      AND worker_id = v_worker_id
      AND status IN ('Pending', 'Scheduled', 'Confirmed');

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Booking not found or no longer rejectable.'
        );
    END IF;

    INSERT INTO public.qf_worker_rejection_events (
        booking_id, worker_id
    )
    VALUES (p_booking_id, v_worker_id)
    ON CONFLICT (booking_id) DO NOTHING;

    RETURN jsonb_build_object('success', true);
END;
$$;

DO $$
DECLARE
    v_definition text;
    v_anchor text :=
        'v_reliability := GREATEST(0, LEAST(100, v_reliability));';
BEGIN
    SELECT pg_get_functiondef(
        'public.get_worker_stats(uuid)'::regprocedure
    ) INTO v_definition;

    IF position('qf_normal_offline_penalty' IN v_definition) = 0 THEN
        RAISE EXCEPTION 'Phase 1 integration missing';
    END IF;

    IF position('qf_worker_rejection_penalty' IN v_definition) > 0 THEN
        RAISE EXCEPTION 'Phase 2 already installed';
    END IF;

    IF (
        length(v_definition)
        - length(replace(v_definition, v_anchor, ''))
    ) <> length(v_anchor) THEN
        RAISE EXCEPTION 'Unexpected scoring definition';
    END IF;

    EXECUTE replace(
        v_definition,
        v_anchor,
        'v_reliability := v_reliability
            - public.qf_worker_rejection_penalty(p_worker_id);'
        || chr(10) || '  ' || v_anchor
    );
END;
$$;

DO $$
BEGIN
    IF has_table_privilege(
        'authenticated',
        'public.qf_worker_rejection_events',
        'INSERT'
    ) OR has_table_privilege(
        'authenticated',
        'public.qf_worker_rejection_events',
        'UPDATE'
    ) OR has_table_privilege(
        'authenticated',
        'public.qf_worker_rejection_events',
        'DELETE'
    ) OR has_table_privilege(
        'anon',
        'public.qf_worker_rejection_events',
        'SELECT'
    ) THEN
        RAISE EXCEPTION 'Rejection history security check failed';
    END IF;

    IF public.qf_worker_rejection_penalty(
        '00000000-0000-0000-0000-000000000000'::uuid
    ) <> 0 THEN
        RAISE EXCEPTION 'Default penalty check failed';
    END IF;

    IF position(
        'qf_worker_rejection_penalty'
        IN pg_get_functiondef(
            'public.get_worker_stats(uuid)'::regprocedure
        )
    ) = 0 THEN
        RAISE EXCEPTION 'Scoring integration failed';
    END IF;

    IF position(
        'qf_normal_offline_penalty'
        IN pg_get_functiondef(
            'public.get_worker_stats(uuid)'::regprocedure
        )
    ) = 0 THEN
        RAISE EXCEPTION 'Phase 1 regression detected';
    END IF;
END;
$$;

NOTIFY pgrst, 'reload schema';

COMMIT;
