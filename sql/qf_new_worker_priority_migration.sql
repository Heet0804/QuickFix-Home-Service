BEGIN;

CREATE FUNCTION public.qf_effective_priority_delay(
    p_worker_id uuid,
    p_score numeric,
    p_completed_jobs integer
)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
    SELECT CASE
        WHEN p_completed_jobs = 0
         AND (
            SELECT count(*)
            FROM public.qf_worker_rejection_events e
            WHERE e.worker_id = p_worker_id
              AND e.excused IS FALSE
         ) < 3
        THEN 0
        ELSE public.qf_priority_delay(p_score)
    END;
$function$;

REVOKE ALL ON FUNCTION
    public.qf_effective_priority_delay(uuid,numeric,integer)
FROM PUBLIC, anon, authenticated;

DO $patch$
DECLARE
    v_old text;
    v_new text;
    v_anchor_self text :=
        'public.qf_priority_delay(s.worker_score)';
    v_anchor_other text :=
        'public.qf_priority_delay(
              s.worker_score
          )';
BEGIN
    SELECT pg_get_functiondef(
        'public.qf_request_priority_allowed(uuid)'::regprocedure
    ) INTO v_old;

    IF (
        length(v_old)
        - length(replace(v_old, v_anchor_self, ''))
    ) / length(v_anchor_self) <> 1 THEN
        RAISE EXCEPTION 'Self priority anchor mismatch';
    END IF;

    IF (
        length(v_old)
        - length(replace(v_old, v_anchor_other, ''))
    ) / length(v_anchor_other) <> 1 THEN
        RAISE EXCEPTION 'Competing worker priority anchor mismatch';
    END IF;

    v_new := replace(
        v_old,
        v_anchor_self,
        'public.qf_effective_priority_delay(
        v_uid, s.worker_score, s.completed_jobs
    )'
    );

    v_new := replace(
        v_new,
        v_anchor_other,
        'public.qf_effective_priority_delay(
              w.id, s.worker_score, s.completed_jobs
          )'
    );

    EXECUTE v_new;
END;
$patch$;

DO $verify$
DECLARE
    v_test_id uuid := gen_random_uuid();
    v_source text;
    v_role text;
BEGIN
    IF public.qf_effective_priority_delay(
        v_test_id, 0, 0
    ) IS DISTINCT FROM 0 THEN
        RAISE EXCEPTION 'New worker priority test failed';
    END IF;

    IF public.qf_effective_priority_delay(
        v_test_id, 0, 1
    ) IS DISTINCT FROM 90 THEN
        RAISE EXCEPTION 'Existing worker priority test failed';
    END IF;

    IF public.qf_priority_delay(90) <> 0
       OR public.qf_priority_delay(75) <> 15
       OR public.qf_priority_delay(60) <> 30
       OR public.qf_priority_delay(40) <> 60
       OR public.qf_priority_delay(0) <> 90 THEN
        RAISE EXCEPTION 'Priority thresholds changed';
    END IF;

    FOREACH v_role IN ARRAY ARRAY['anon','authenticated']
    LOOP
        IF has_function_privilege(
            v_role,
            'public.qf_effective_priority_delay(uuid,numeric,integer)',
            'EXECUTE'
        ) OR has_function_privilege(
            v_role,
            'public.qf_request_priority_allowed(uuid)',
            'EXECUTE'
        ) THEN
            RAISE EXCEPTION 'Unauthorized access: %', v_role;
        END IF;
    END LOOP;

    SELECT pg_get_functiondef(
        'public.qf_request_priority_allowed(uuid)'::regprocedure
    ) INTO v_source;

    IF strpos(
        v_source,
        'v_uid, s.worker_score, s.completed_jobs'
    ) = 0
    OR strpos(
        v_source,
        'w.id, s.worker_score, s.completed_jobs'
    ) = 0 THEN
        RAISE EXCEPTION 'Priority integration failed';
    END IF;
END;
$verify$;

COMMIT;
