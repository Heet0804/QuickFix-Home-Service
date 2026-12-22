-- Phase 5: shared database migration; apply only to a database without Phase 5.
BEGIN;
CREATE TABLE public.qf_worker_leave_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), worker_id uuid NOT NULL REFERENCES public.workers(id) ON DELETE CASCADE,
 from_date date NOT NULL, to_date date NOT NULL, reason text NOT NULL, status text NOT NULL DEFAULT 'pending',
 admin_remarks text, reviewed_by uuid, reviewed_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(),
 CHECK (to_date >= from_date), CHECK (char_length(btrim(reason)) BETWEEN 1 AND 1000), CHECK (status IN ('pending','approved','rejected'))
);
ALTER TABLE public.qf_worker_leave_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.qf_worker_leave_requests FROM PUBLIC, anon, authenticated;
CREATE INDEX qf_worker_leave_lookup_idx ON public.qf_worker_leave_requests(worker_id,status,from_date,to_date);
CREATE TABLE public.qf_emergency_observation_config (id integer PRIMARY KEY CHECK(id=1), effective_from timestamptz NOT NULL);
INSERT INTO public.qf_emergency_observation_config VALUES (1,now());
ALTER TABLE public.qf_emergency_observation_config ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.qf_emergency_observation_config FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.qf_worker_on_approved_leave(p_worker_id uuid, p_at timestamp with time zone)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
    SELECT EXISTS (
        SELECT 1
        FROM public.qf_worker_leave_requests l
        WHERE l.worker_id = p_worker_id
          AND l.status = 'approved'
          AND (p_at AT TIME ZONE 'Asia/Kolkata')::date
              BETWEEN l.from_date AND l.to_date
    );
$function$;

CREATE OR REPLACE FUNCTION public.qf_emergency_leave_overlap(p_worker_id uuid, p_start timestamp with time zone, p_end timestamp with time zone, p_status text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
    SELECT EXISTS (
        SELECT 1
        FROM public.qf_worker_leave_requests l
        WHERE l.worker_id = p_worker_id
          AND l.status = p_status
          AND (
              l.from_date::timestamp
              AT TIME ZONE 'Asia/Kolkata'
          ) < p_end
          AND (
              (l.to_date + 1)::timestamp
              AT TIME ZONE 'Asia/Kolkata'
          ) > p_start
    );
$function$;

CREATE OR REPLACE FUNCTION public.qf_emergency_cycle_start(p_worker_id uuid)
 RETURNS timestamp with time zone
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
    SELECT GREATEST(
        (
            SELECT effective_from
            FROM public.qf_emergency_observation_config
            WHERE id = 1
        ),
        COALESCE(
            (
                SELECT MAX(reviewed_at)
                FROM public.emergency_disciplinary_records
                WHERE worker_id = p_worker_id
                  AND decision = 'confirmed'
            ),
            '-infinity'::timestamptz
        ),
        COALESCE(
            (
                SELECT MAX(reinstated_at)
                FROM public.emergency_reinstatement_history
                WHERE worker_id = p_worker_id
            ),
            '-infinity'::timestamptz
        )
    );
$function$;

CREATE OR REPLACE FUNCTION public.qf_emergency_observation_count(p_worker_id uuid, p_shift_end timestamp with time zone)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
    SELECT COUNT(*)::integer
    FROM public.emergency_shift_history h
    WHERE h.worker_id = p_worker_id
      AND h.shift_start >=
          public.qf_emergency_cycle_start(p_worker_id)
      AND h.shift_end <= p_shift_end
      AND h.status = 'completed'
      AND h.tracking_complete IS TRUE
      AND h.potential_violation IS TRUE
      AND h.unavailable_seconds > 21600
      AND NOT EXISTS (
          SELECT 1
          FROM public.emergency_disciplinary_records d
          WHERE d.shift_id = h.id
      )
      AND NOT public.qf_emergency_leave_overlap(
          h.worker_id,
          h.shift_start,
          h.shift_end,
          'approved'
      )
      AND NOT public.qf_emergency_leave_overlap(
          h.worker_id,
          h.shift_start,
          h.shift_end,
          'pending'
      );
$function$;

CREATE OR REPLACE FUNCTION public.qf_emergency_review_eligible(p_shift_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
    SELECT EXISTS (
        SELECT 1
        FROM public.emergency_shift_history h
        JOIN public.workers w ON w.id = h.worker_id
        WHERE h.id = p_shift_id
          AND w.emergency_revoked IS NOT TRUE
          AND h.shift_start >=
              public.qf_emergency_cycle_start(h.worker_id)
          AND h.status = 'completed'
          AND h.tracking_complete IS TRUE
          AND h.potential_violation IS TRUE
          AND h.unavailable_seconds > 21600
          AND h.shift_end <= now()
          AND NOT EXISTS (
              SELECT 1
              FROM public.emergency_disciplinary_records d
              WHERE d.shift_id = h.id
          )
          AND NOT public.qf_emergency_leave_overlap(
              h.worker_id,
              h.shift_start,
              h.shift_end,
              'approved'
          )
          AND NOT EXISTS (
              SELECT 1
              FROM public.emergency_shift_history p
              WHERE p.worker_id = h.worker_id
                AND p.shift_start >=
                    public.qf_emergency_cycle_start(h.worker_id)
                AND p.status = 'completed'
                AND p.potential_violation IS TRUE
                AND NOT EXISTS (
                    SELECT 1
                    FROM public.emergency_disciplinary_records d
                    WHERE d.shift_id = p.id
                )
                AND public.qf_emergency_leave_overlap(
                    p.worker_id,
                    p.shift_start,
                    p.shift_end,
                    'pending'
                )
          )
          AND public.qf_emergency_observation_count(
              h.worker_id, h.shift_end
          ) = 3
    );
$function$;

CREATE OR REPLACE FUNCTION public.qf_submit_worker_leave(p_from_date date, p_to_date date, p_reason text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
    v_uid uuid := auth.uid();
    v_id uuid;
    v_today date :=
        (now() AT TIME ZONE 'Asia/Kolkata')::date;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    PERFORM 1
    FROM public.workers
    WHERE id = v_uid
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Professional account required';
    END IF;

    IF p_from_date IS NULL
       OR p_to_date IS NULL
       OR NOT isfinite(p_from_date)
       OR NOT isfinite(p_to_date)
       OR p_from_date < v_today
       OR p_to_date < p_from_date THEN
        RAISE EXCEPTION 'Invalid leave dates';
    END IF;

    IF p_reason IS NULL
       OR char_length(btrim(p_reason))
          NOT BETWEEN 1 AND 1000 THEN
        RAISE EXCEPTION 'Enter a valid leave reason';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.qf_worker_leave_requests l
        WHERE l.worker_id = v_uid
          AND l.status IN ('pending', 'approved')
          AND l.from_date <= p_to_date
          AND l.to_date >= p_from_date
    ) THEN
        RAISE EXCEPTION 'An overlapping leave request already exists';
    END IF;

    INSERT INTO public.qf_worker_leave_requests (
        worker_id, from_date, to_date, reason
    )
    VALUES (
        v_uid, p_from_date, p_to_date, btrim(p_reason)
    )
    RETURNING id INTO v_id;

    RETURN jsonb_build_object(
        'success', true,
        'leave_id', v_id
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.qf_list_worker_leaves()
 RETURNS SETOF qf_worker_leave_requests
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    RETURN QUERY
    SELECT l.*
    FROM public.qf_worker_leave_requests l
    WHERE l.worker_id = auth.uid()
       OR public.is_admin()
    ORDER BY l.created_at DESC;
END;
$function$;

CREATE OR REPLACE FUNCTION public.qf_review_worker_leave(p_leave_id uuid, p_decision text, p_remarks text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
    v_worker_id uuid;
BEGIN
    IF auth.uid() IS NULL
       OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Admin access required';
    END IF;

    IF p_decision IS NULL
       OR p_decision NOT IN ('approved', 'rejected') THEN
        RAISE EXCEPTION 'Invalid leave decision';
    END IF;

    IF p_remarks IS NULL
       OR char_length(btrim(p_remarks))
          NOT BETWEEN 1 AND 1000 THEN
        RAISE EXCEPTION 'Review remarks required';
    END IF;

    SELECT worker_id INTO v_worker_id
    FROM public.qf_worker_leave_requests
    WHERE id = p_leave_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Leave request not found';
    END IF;

    PERFORM 1
    FROM public.workers
    WHERE id = v_worker_id
    FOR UPDATE;

    UPDATE public.qf_worker_leave_requests
    SET status = p_decision,
        admin_remarks = btrim(p_remarks),
        reviewed_by = auth.uid(),
        reviewed_at = now()
    WHERE id = p_leave_id
      AND status = 'pending';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Leave request already reviewed';
    END IF;


        IF p_decision = 'approved' THEN
            UPDATE public.workers
            SET is_available = false,
                emergency_online = false
            WHERE id = v_worker_id
              AND public.qf_worker_on_approved_leave(id, now());
        END IF;

        RETURN jsonb_build_object(
        'success', true,
        'status', p_decision
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.qf_enforce_worker_leave()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
    IF public.qf_worker_on_approved_leave(
        NEW.id, now()
    ) THEN
        NEW.is_available := false;
        NEW.emergency_online := false;
    END IF;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.qf_sync_worker_leaves()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
    UPDATE public.workers w
    SET is_available = false,
        emergency_online = false
    WHERE (
        w.is_available IS TRUE
        OR w.emergency_online IS TRUE
    )
    AND public.qf_worker_on_approved_leave(
        w.id, now()
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.qf_guard_emergency_discipline() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_worker_id uuid;
BEGIN
 IF NEW.decision <> 'confirmed' THEN RETURN NEW; END IF;
 SELECT h.worker_id INTO v_worker_id FROM public.emergency_shift_history h
 WHERE h.id=NEW.shift_id AND h.status='completed' AND h.tracking_complete IS TRUE AND h.potential_violation IS TRUE
 AND h.unavailable_seconds > 21600 AND h.shift_end <= now() AND h.shift_start >= public.qf_emergency_cycle_start(h.worker_id)
 AND NOT public.qf_emergency_leave_overlap(h.worker_id,h.shift_start,h.shift_end,'approved')
 AND NOT public.qf_emergency_leave_overlap(h.worker_id,h.shift_start,h.shift_end,'pending')
 AND public.qf_emergency_observation_count(h.worker_id,h.shift_end)=3;
 IF NOT FOUND OR v_worker_id IS DISTINCT FROM NEW.worker_id THEN RAISE EXCEPTION 'Invalid observation confirmation'; END IF;
 RETURN NEW;
END; $$;

CREATE OR REPLACE FUNCTION public.qf_close_emergency_observation_cycle()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
    IF NEW.decision <> 'confirmed' THEN
        RETURN NEW;
    END IF;

    UPDATE public.emergency_shift_history h
    SET potential_violation = false,
        exclusion_reason =
            'Observation cycle completed; disciplinary decision recorded'
    WHERE h.worker_id = NEW.worker_id
      AND h.id <> NEW.shift_id
      AND h.status = 'completed'
      AND h.potential_violation IS TRUE
      AND h.shift_end <= NEW.reviewed_at
      AND NOT EXISTS (
          SELECT 1
          FROM public.emergency_disciplinary_records d
          WHERE d.shift_id = h.id
      );

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.qf_get_emergency_observation(p_worker_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
    v_count integer;
    v_pending boolean;
BEGIN
    IF auth.uid() IS NULL OR (
        auth.uid() IS DISTINCT FROM p_worker_id
        AND NOT public.is_admin()
    ) THEN
        RAISE EXCEPTION 'Access denied';
    END IF;

    v_count := public.qf_emergency_observation_count(
        p_worker_id, now()
    );

    SELECT EXISTS (
        SELECT 1
        FROM public.emergency_shift_history h
        WHERE h.worker_id = p_worker_id
          AND h.status = 'completed'
          AND h.potential_violation IS TRUE
          AND NOT EXISTS (
              SELECT 1
              FROM public.emergency_disciplinary_records d
              WHERE d.shift_id = h.id
          )
          AND public.qf_emergency_leave_overlap(
              h.worker_id,
              h.shift_start,
              h.shift_end,
              'pending'
          )
    ) INTO v_pending;

    RETURN jsonb_build_object(
        'worker_id', p_worker_id,
        'observation_days', LEAST(v_count, 3),
        'required_days', 3,
        'pending_leave_review', v_pending,
        'eligible_for_review',
            v_count >= 3 AND NOT v_pending,
        'status',
            CASE
                WHEN v_pending THEN 'leave_review_pending'
                WHEN v_count >= 3 THEN 'review_required'
                WHEN v_count > 0 THEN 'observing'
                ELSE 'clear'
            END
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.qf_admin_emergency_review_queue()
 RETURNS TABLE(shift_id uuid, worker_id uuid, worker_name text, shift_start timestamp with time zone, shift_end timestamp with time zone, unavailable_seconds integer, observation_days integer, review_eligible boolean, observation_status text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
    IF auth.uid() IS NULL
       OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Admin access required';
    END IF;

    RETURN QUERY
    SELECT
        h.id,
        h.worker_id,
        w.name::text,
        h.shift_start,
        h.shift_end,
        h.unavailable_seconds,
        LEAST(
            public.qf_emergency_observation_count(
                h.worker_id, now()
            ), 3
        ),
        public.qf_emergency_review_eligible(h.id),
        CASE
            WHEN public.qf_emergency_leave_overlap(
                h.worker_id,
                h.shift_start,
                h.shift_end,
                'approved'
            ) THEN 'approved_leave'
            WHEN public.qf_emergency_leave_overlap(
                h.worker_id,
                h.shift_start,
                h.shift_end,
                'pending'
            ) THEN 'leave_review_pending'
            WHEN public.qf_emergency_review_eligible(h.id)
                THEN 'review_required'
            ELSE 'observing'
        END
    FROM public.emergency_shift_history h
    JOIN public.workers w ON w.id = h.worker_id
    WHERE h.status = 'completed'
      AND h.tracking_complete IS TRUE
      AND h.potential_violation IS TRUE
      AND NOT EXISTS (
          SELECT 1
          FROM public.emergency_disciplinary_records d
          WHERE d.shift_id = h.id
      )
    ORDER BY h.shift_start ASC;
END;
$function$;

CREATE OR REPLACE FUNCTION public.qf_normal_offline_penalty(p_worker_id uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
    SELECT LEAST(
        20,
        GREATEST(0, COUNT(*)::integer - 2) * 2
    )
    FROM (
        SELECT shift_start
        FROM public.qf_normal_offline_periods
        WHERE worker_id = p_worker_id
          AND excused IS FALSE
          AND NOT EXISTS (
              SELECT 1
              FROM public.qf_worker_leave_requests l
              WHERE l.worker_id = p_worker_id
                AND l.status IN ('approved', 'pending')
                AND (shift_start AT TIME ZONE 'Asia/Kolkata')::date
                    BETWEEN l.from_date AND l.to_date
          )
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
$function$;

CREATE OR REPLACE FUNCTION public.worker_shift_eligible(p_worker workers, p_is_emergency boolean)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
    SELECT COALESCE(
        p_worker.verification_status = 'approved'
 AND NOT public.qf_worker_on_approved_leave(p_worker.id, now())

        AND (
            p_worker.banned_until IS NULL
            OR p_worker.banned_until <= now()
        )

        AND CASE
            WHEN p_is_emergency IS TRUE THEN

                public.is_emergency_hours()

                AND p_worker.emergency_available IS TRUE

                AND lower(trim(p_worker.skill))
                    IN ('electrician', 'plumber', 'locksmith', 'appliance repair', 'househelp', 'cleaner')

                AND CASE
                    WHEN p_worker.availability_shift_start
                        IS DISTINCT FROM
                        public.current_availability_shift()
                    THEN true
                    ELSE p_worker.emergency_online IS TRUE
                END

            ELSE

                NOT public.is_emergency_hours()

                AND p_worker.availability_shift_start
                    IS NOT DISTINCT FROM
                    public.current_availability_shift()

                AND p_worker.is_available IS TRUE

        END,
        false
    );
$function$;

CREATE OR REPLACE FUNCTION public.set_worker_availability(p_emergency boolean, p_online boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_worker public.workers%ROWTYPE;
    v_shift timestamptz := public.current_availability_shift();
    v_emergency boolean := public.is_emergency_hours();
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    IF p_emergency IS NULL OR p_online IS NULL THEN
        RAISE EXCEPTION 'Invalid availability status';
    END IF;

    SELECT *
    INTO v_worker
    FROM public.workers
    WHERE id = auth.uid()
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Worker not found';
    END IF;

    IF p_emergency IS DISTINCT FROM v_emergency THEN
        RAISE EXCEPTION 'This toggle is locked during the current shift';
    END IF;

    IF p_online THEN
        IF public.qf_worker_on_approved_leave(auth.uid(), now()) THEN
            RAISE EXCEPTION 'You are currently on approved leave';
        END IF;


        IF v_worker.verification_status
            IS DISTINCT FROM 'approved'
        THEN
            RAISE EXCEPTION 'Worker account is not approved';
        END IF;

        IF v_worker.banned_until > now() THEN
            RAISE EXCEPTION 'Worker account is suspended';
        END IF;

    END IF;

    IF p_emergency AND (
        v_worker.emergency_available IS NOT TRUE
        OR COALESCE(lower(trim(v_worker.skill)), '')
            NOT IN ('electrician', 'plumber', 'locksmith', 'appliance repair', 'househelp', 'cleaner')
    ) THEN
        RAISE EXCEPTION 'Not eligible for emergency services';
    END IF;

    UPDATE public.workers
    SET
        is_available = CASE
            WHEN p_emergency THEN false
            ELSE p_online
        END,

        emergency_online = CASE
            WHEN p_emergency THEN p_online
            ELSE false
        END,

        availability_shift_start = v_shift

    WHERE id = auth.uid()
    RETURNING * INTO v_worker;

    RETURN jsonb_build_object(
        'success', true,
        'is_available', v_worker.is_available,
        'emergency_online', v_worker.emergency_online,
        'emergency_available', v_worker.emergency_available,
        'availability_shift_start',
            v_worker.availability_shift_start,
        'emergency_hours', v_emergency
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.sync_emergency_availability_tracking()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
    PERFORM public.initialize_emergency_shift_history();

    PERFORM public.sync_worker_availability_shifts();
 PERFORM public.qf_sync_worker_leaves();

    PERFORM public.monitor_emergency_worker_reachability();

    PERFORM public.finalize_emergency_shift_history();
END;
$function$;

CREATE OR REPLACE FUNCTION public.review_emergency_violation(p_shift_id uuid, p_decision text, p_reason text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_shift public.emergency_shift_history%ROWTYPE;
    v_worker public.workers%ROWTYPE;

    v_worker_id uuid;
    v_last_shift timestamptz;
    v_clean_shifts integer := 0;
    v_count integer := 0;

    v_action text := 'none';
    v_ban_id uuid;
    v_record_id uuid;

    v_duration interval;
    v_duration_label text;
    v_banned_until timestamptz;

    v_now timestamptz := now();

BEGIN

    -- Admin-only operation

    IF auth.uid() IS NULL
       OR NOT public.is_admin()
    THEN
        RAISE EXCEPTION 'Admin access required';
    END IF;


    -- Validate review inputs

    IF p_decision IS NULL
       OR p_decision NOT IN ('confirmed', 'dismissed')
    THEN
        RAISE EXCEPTION 'Invalid review decision';
    END IF;

    IF p_reason IS NULL
       OR length(trim(p_reason)) = 0
       OR length(trim(p_reason)) > 1000
    THEN
        RAISE EXCEPTION
            'Review reason must contain 1 to 1000 characters';
    END IF;


    -- Identify professional

    SELECT worker_id
    INTO v_worker_id
    FROM public.emergency_shift_history
    WHERE id = p_shift_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Emergency shift not found';
    END IF;


    -- Serialize disciplinary actions per professional

    SELECT *
    INTO v_worker
    FROM public.workers
    WHERE id = v_worker_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Worker not found';
    END IF;


    SELECT *
    INTO v_shift
    FROM public.emergency_shift_history
    WHERE id = p_shift_id
    FOR UPDATE;


    -- Only genuine completed potential violations

    IF v_shift.status IS DISTINCT FROM 'completed'
       OR v_shift.tracking_complete IS NOT TRUE
       OR v_shift.potential_violation IS NOT TRUE
       OR v_shift.unavailable_seconds IS NULL
       OR v_shift.unavailable_seconds <= 21600
       OR v_shift.shift_end > v_now
    THEN
        RAISE EXCEPTION
            'This shift is not eligible for disciplinary review';
    END IF;


    -- Prevent duplicate decisions

    IF EXISTS (
        SELECT 1
        FROM public.emergency_disciplinary_records
        WHERE shift_id = p_shift_id
    )
    THEN
        RAISE EXCEPTION 'This shift has already been reviewed';
    END IF;



    IF p_decision = 'confirmed'
       AND NOT public.qf_emergency_review_eligible(p_shift_id)
    THEN
        RAISE EXCEPTION
            'Observation incomplete or leave review pending';
    END IF;

    -- Prevent out-of-order disciplinary history

    IF EXISTS (
        SELECT 1
        FROM public.emergency_disciplinary_records d
        JOIN public.emergency_shift_history h
            ON h.id = d.shift_id
        WHERE d.worker_id = v_worker_id
          AND h.shift_start > v_shift.shift_start
    )
    THEN
        RAISE EXCEPTION
            'A newer shift has already been reviewed';
    END IF;


    -- Dismiss without punishment

    IF p_decision = 'dismissed' THEN

        INSERT INTO public.emergency_disciplinary_records (
            shift_id,
            worker_id,
            reviewed_by,
            decision,
            review_reason,
            unavailable_seconds,
            violation_number,
            action_taken
        )
        VALUES (
            p_shift_id,
            v_worker_id,
            auth.uid(),
            'dismissed',
            trim(p_reason),
            v_shift.unavailable_seconds,
            NULL,
            'none'
        )
        RETURNING id INTO v_record_id;

        RETURN jsonb_build_object(
            'success', true,
            'record_id', v_record_id,
            'decision', 'dismissed',
            'action_taken', 'none'
        );

    END IF;


    IF v_worker.emergency_revoked IS TRUE THEN
        RAISE EXCEPTION
            'Emergency eligibility is already revoked';
    END IF;



    IF EXISTS (

        SELECT 1
        FROM public.emergency_reinstatement_history r

        WHERE r.worker_id = v_worker_id
          AND r.reinstated_at > v_shift.shift_start

    )
    THEN

        RAISE EXCEPTION
            'This shift predates the latest reinstatement';

    END IF;


    -- Find previous confirmed violation

    SELECT
        d.violation_number,
        h.shift_start
    INTO
        v_count,
        v_last_shift
    FROM public.emergency_disciplinary_records d
    JOIN public.emergency_shift_history h
        ON h.id = d.shift_id
    WHERE d.worker_id = v_worker_id
      AND d.decision = 'confirmed'
      AND h.shift_start < v_shift.shift_start

      AND h.shift_start >= COALESCE(
          (
              SELECT MAX(r.reinstated_at)
              FROM public.emergency_reinstatement_history r
              WHERE r.worker_id = v_worker_id
          ),
          '-infinity'::timestamptz
      )
    ORDER BY h.shift_start DESC
    LIMIT 1;

    v_count := COALESCE(v_count, 0);


    -- Reset after 30 completed clean shifts

    IF v_last_shift IS NOT NULL THEN

        SELECT COUNT(*)::integer
        INTO v_clean_shifts
        FROM public.emergency_shift_history h
        WHERE h.worker_id = v_worker_id
          AND h.shift_start > v_last_shift
          AND h.shift_start < v_shift.shift_start
          AND h.status = 'completed'
          AND h.tracking_complete IS TRUE
          AND h.potential_violation IS FALSE
         AND h.unavailable_seconds <= 21600
         AND h.exclusion_reason IS NULL
         AND NOT public.qf_emergency_leave_overlap(
             h.worker_id,
             h.shift_start,
             h.shift_end,
             'approved'
         )
         AND NOT public.qf_emergency_leave_overlap(
             h.worker_id,
             h.shift_start,
             h.shift_end,
             'pending'
         );

        IF v_clean_shifts >= 30 THEN
            v_count := 0;
        END IF;

    END IF;


    v_count := v_count + 1;


    -- Determine punishment automatically

    CASE v_count

        WHEN 1 THEN
            v_action := 'warning';

        WHEN 2 THEN
            v_action := 'ban_12h';
            v_duration := interval '12 hours';
            v_duration_label := 'Emergency violation - 12 hours';

        WHEN 3 THEN
            v_action := 'ban_72h_final_warning';
            v_duration := interval '72 hours';
            v_duration_label := 'Emergency violation - 72 hours';

        WHEN 4 THEN
            v_action := 'emergency_revoked';

        ELSE
            RAISE EXCEPTION 'Invalid disciplinary level';

    END CASE;


    -- Apply temporary ban without shortening an existing ban

    IF v_count IN (2, 3) THEN

        v_banned_until := GREATEST(
            COALESCE(v_worker.banned_until, v_now),
            v_now + v_duration
        );

        UPDATE public.workers
        SET
            banned_until = v_banned_until,
            ban_count = ban_count + 1,
            last_ban_duration_label = v_duration_label,
            is_available = false,
            emergency_online = false
        WHERE id = v_worker_id;

        INSERT INTO public.worker_bans (
            worker_id,
            duration_label,
            banned_at,
            banned_until
        )
        VALUES (
            v_worker_id,
            v_duration_label,
            v_now,
            v_banned_until
        )
        RETURNING id INTO v_ban_id;

    END IF;


    -- Fourth violation: revoke emergency eligibility only

    IF v_count = 4 THEN

        UPDATE public.workers
        SET
            emergency_revoked = true,
            emergency_available = false,
            emergency_online = false
        WHERE id = v_worker_id;

    END IF;


    -- Store permanent disciplinary history

    INSERT INTO public.emergency_disciplinary_records (
        shift_id,
        worker_id,
        reviewed_by,
        decision,
        review_reason,
        unavailable_seconds,
        violation_number,
        action_taken,
        ban_id
    )
    VALUES (
        p_shift_id,
        v_worker_id,
        auth.uid(),
        'confirmed',
        trim(p_reason),
        v_shift.unavailable_seconds,
        v_count,
        v_action,
        v_ban_id
    )
    RETURNING id INTO v_record_id;


    RETURN jsonb_build_object(
        'success', true,
        'record_id', v_record_id,
        'decision', 'confirmed',
        'violation_number', v_count,
        'action_taken', v_action,
        'banned_until', v_banned_until,
        'emergency_revoked', v_count = 4
    );

END;
$function$;
REVOKE ALL ON FUNCTION public.qf_worker_on_approved_leave(uuid,timestamp with time zone) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.qf_emergency_leave_overlap(uuid,timestamp with time zone,timestamp with time zone,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.qf_emergency_cycle_start(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.qf_emergency_observation_count(uuid,timestamp with time zone) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.qf_emergency_review_eligible(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.qf_submit_worker_leave(date,date,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.qf_submit_worker_leave(date,date,text) TO authenticated;
REVOKE ALL ON FUNCTION public.qf_list_worker_leaves() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.qf_list_worker_leaves() TO authenticated;
REVOKE ALL ON FUNCTION public.qf_review_worker_leave(uuid,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.qf_review_worker_leave(uuid,text,text) TO authenticated;
REVOKE ALL ON FUNCTION public.qf_enforce_worker_leave() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.qf_sync_worker_leaves() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.qf_guard_emergency_discipline() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.qf_close_emergency_observation_cycle() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.qf_get_emergency_observation(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.qf_get_emergency_observation(uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.qf_admin_emergency_review_queue() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.qf_admin_emergency_review_queue() TO authenticated;
CREATE TRIGGER qf_enforce_worker_leave_trigger BEFORE UPDATE OF is_available,emergency_online,availability_shift_start ON public.workers FOR EACH ROW EXECUTE FUNCTION public.qf_enforce_worker_leave();
CREATE TRIGGER qf_guard_emergency_discipline_trigger BEFORE INSERT ON public.emergency_disciplinary_records FOR EACH ROW EXECUTE FUNCTION public.qf_guard_emergency_discipline();
CREATE TRIGGER qf_close_emergency_observation_cycle_trigger AFTER INSERT ON public.emergency_disciplinary_records FOR EACH ROW EXECUTE FUNCTION public.qf_close_emergency_observation_cycle();
SELECT public.qf_sync_worker_leaves();
NOTIFY pgrst, 'reload schema';
COMMIT;
