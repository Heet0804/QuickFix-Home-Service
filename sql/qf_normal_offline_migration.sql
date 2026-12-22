BEGIN;

CREATE TABLE public.qf_normal_offline_periods (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    worker_id uuid NOT NULL
        REFERENCES public.workers(id) ON DELETE CASCADE,
    shift_start timestamptz NOT NULL,
    offline_from timestamptz NOT NULL,
    offline_until timestamptz,
    excused boolean NOT NULL DEFAULT false,
    CHECK (offline_until IS NULL OR offline_until >= offline_from)
);

ALTER TABLE public.qf_normal_offline_periods ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.qf_normal_offline_periods
FROM PUBLIC, anon, authenticated;

CREATE UNIQUE INDEX qf_normal_offline_open_idx
ON public.qf_normal_offline_periods(worker_id, shift_start)
WHERE offline_until IS NULL;

CREATE INDEX qf_normal_offline_history_idx
ON public.qf_normal_offline_periods(worker_id, shift_start);

CREATE FUNCTION public.qf_track_normal_offline()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_shift timestamptz := public.current_availability_shift();
BEGIN
    UPDATE public.qf_normal_offline_periods
    SET offline_until = LEAST(now(), shift_start + interval '12 hours')
    WHERE worker_id = NEW.id
      AND offline_until IS NULL
      AND (
          shift_start IS DISTINCT FROM v_shift
          OR NEW.is_available IS TRUE
          OR NEW.verification_status IS DISTINCT FROM 'approved'
          OR NEW.banned_until > now()
      );

    IF NOT public.is_emergency_hours()
       AND OLD.is_available IS TRUE
       AND NEW.is_available IS FALSE
       AND OLD.availability_shift_start = v_shift
       AND NEW.availability_shift_start = v_shift
       AND NEW.verification_status = 'approved'
       AND (NEW.banned_until IS NULL OR NEW.banned_until <= now())
    THEN
        INSERT INTO public.qf_normal_offline_periods (
            worker_id, shift_start, offline_from
        )
        VALUES (NEW.id, v_shift, now())
        ON CONFLICT DO NOTHING;
    END IF;

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.qf_track_normal_offline()
FROM PUBLIC, anon, authenticated;

CREATE TRIGGER qf_track_normal_offline_trigger
AFTER UPDATE OF is_available, availability_shift_start,
    verification_status, banned_until
ON public.workers
FOR EACH ROW
EXECUTE FUNCTION public.qf_track_normal_offline();

CREATE FUNCTION public.qf_normal_offline_penalty(p_worker_id uuid)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT LEAST(20, GREATEST(0, COUNT(*)::integer - 2) * 2)
    FROM (
        SELECT shift_start
        FROM public.qf_normal_offline_periods
        WHERE worker_id = p_worker_id
          AND excused IS FALSE
          AND shift_start >= now() - interval '14 days'
          AND shift_start + interval '12 hours' <= now()
        GROUP BY shift_start
        HAVING SUM(
            EXTRACT(EPOCH FROM (
                LEAST(
                    COALESCE(offline_until, now()),
                    shift_start + interval '12 hours'
                ) - offline_from
            ))
        ) >= 7200
    ) qualifying_days;
$$;

REVOKE ALL ON FUNCTION public.qf_normal_offline_penalty(uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.qf_normal_offline_penalty(uuid)
TO authenticated;

DO $$
DECLARE
    v_definition text;
    v_anchor text :=
        'v_reliability := GREATEST(0, LEAST(100, v_reliability));';
BEGIN
    SELECT pg_get_functiondef(
        'public.get_worker_stats(uuid)'::regprocedure
    ) INTO v_definition;

    IF (
        length(v_definition)
        - length(replace(v_definition, v_anchor, ''))
    ) <> length(v_anchor) THEN
        RAISE EXCEPTION 'Unexpected scoring function';
    END IF;

    IF position('qf_normal_offline_penalty' IN v_definition) > 0 THEN
        RAISE EXCEPTION 'Migration already applied';
    END IF;

    EXECUTE replace(
        v_definition,
        v_anchor,
        'v_reliability := v_reliability
            - public.qf_normal_offline_penalty(p_worker_id);'
        || chr(10) || '  ' || v_anchor
    );
END;
$$;

DO $$
BEGIN
    IF has_table_privilege(
        'authenticated',
        'public.qf_normal_offline_periods',
        'INSERT'
    ) OR has_table_privilege(
        'authenticated',
        'public.qf_normal_offline_periods',
        'UPDATE'
    ) OR has_table_privilege(
        'anon',
        'public.qf_normal_offline_periods',
        'SELECT'
    ) THEN
        RAISE EXCEPTION 'Availability history security check failed';
    END IF;

    IF public.qf_normal_offline_penalty(
        '00000000-0000-0000-0000-000000000000'::uuid
    ) <> 0 THEN
        RAISE EXCEPTION 'Default penalty check failed';
    END IF;

    IF position(
        'qf_normal_offline_penalty'
        IN pg_get_functiondef(
            'public.get_worker_stats(uuid)'::regprocedure
        )
    ) = 0 THEN
        RAISE EXCEPTION 'Score integration failed';
    END IF;
END;
$$;

NOTIFY pgrst, 'reload schema';

COMMIT;
