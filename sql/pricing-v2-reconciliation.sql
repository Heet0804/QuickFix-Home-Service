-- Pricing V2 reconciliation and verified legacy checkout retirement.
BEGIN;
SET LOCAL search_path = public, extensions, pg_catalog;
SET LOCAL check_function_bodies = false;

CREATE OR REPLACE FUNCTION public.cancel_booking_by_customer(p_booking_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    b public.bookings%ROWTYPE;
    old_flag text;
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Not authenticated'
        );
    END IF;

    SELECT *
    INTO b
    FROM public.bookings
    WHERE id = p_booking_id
      AND user_id = auth.uid()
    FOR UPDATE;

    IF NOT FOUND
       OR b.status IS NULL
       OR b.status NOT IN (
           'Pending',
           'Scheduled',
           'Confirmed',
           'Accepted',
           'Worker on Way'
       )
       OR b.arrived_at IS NOT NULL
       OR b.qf_paid_at IS NOT NULL
    THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Free cancellation is no longer available'
        );
    END IF;

    old_flag := current_setting(
        'quickfix.trusted_write', true
    );

    PERFORM set_config(
        'quickfix.trusted_write', 'true', true
    );

    UPDATE public.bookings
    SET status = 'Cancelled'
    WHERE id = b.id;

    PERFORM set_config(
        'quickfix.trusted_write',
        COALESCE(old_flag, ''),
        true
    );

    IF COALESCE(b.coins_redeemed, 0) > 0 THEN
        UPDATE public.users
        SET quickcoins_balance =
                quickcoins_balance + b.coins_redeemed,
            quickcoins_redeemed =
                quickcoins_redeemed - b.coins_redeemed
        WHERE id = b.user_id;
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'cancellation_charge', 0,
        'worker_compensation', 0
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.confirm_quote_booking(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint DEFAULT NULL::bigint, p_coins_redeemed integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_q quotes%ROWTYPE;
    v_req service_requests%ROWTYPE;
    v_w workers%ROWTYPE;
    v_row bookings%ROWTYPE;

    v_id text;
    v_base integer;
    v_fee integer;
    v_discount integer;
    v_total integer;
    v_earning integer;
    v_coins integer;
    v_distance double precision;
    v_priority boolean := false;
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Not authenticated'
        );
    END IF;

    -- Lock the parent request first.
    SELECT r.* INTO v_req
    FROM service_requests r
    JOIN quotes q ON q.request_id = r.id
    WHERE q.id = p_quote_id
      AND r.user_id = auth.uid()
    FOR UPDATE OF r;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Request not found'
        );
    END IF;

    -- Prevent duplicate booking creation.
    IF v_req.status = 'booked'
       AND v_req.accepted_quote_id = p_quote_id THEN

        SELECT * INTO v_row
        FROM bookings
        WHERE id = v_req.booking_id
          AND user_id = auth.uid();

        IF FOUND THEN
            RETURN jsonb_build_object(
                'success', true,
                'already_booked', true,
                'booking_id', v_row.id,
                'booking', to_jsonb(v_row)
            );
        END IF;

        RETURN jsonb_build_object(
            'success', false,
            'error', 'Booking record is missing'
        );
    END IF;

    IF v_req.status <> 'open'
       OR v_req.expires_at <= now() THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This request is no longer open'
        );
    END IF;

    -- Lock and validate the selected quotation.
    SELECT * INTO v_q
    FROM quotes
    WHERE id = p_quote_id
      AND request_id = v_req.id
    FOR UPDATE;

    IF NOT FOUND
       OR v_q.status <> 'agreed'
       OR v_q.agreed_amount IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Quotation has not been agreed'
        );
    END IF;

    IF p_expected_amount IS DISTINCT FROM v_q.agreed_amount THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'The agreed price has changed'
        );
    END IF;

    IF v_req.preferred_worker_id IS NOT NULL AND v_req.preferred_worker_id <> v_q.worker_id THEN
        RETURN jsonb_build_object('success', false, 'error', 'This request is reserved for another professional');
    END IF;

    IF v_req.preference_fee > 0 AND p_pass_id IS NOT NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Preferred professional bookings require cash or simulated GPay');
    END IF;

    -- Lock the selected worker.
    SELECT * INTO v_w
    FROM workers
    WHERE id = v_q.worker_id
    FOR UPDATE;

    IF NOT FOUND
       OR NOT public.worker_shift_eligible(v_w, v_req.is_emergency) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This professional is no longer available'
        );
    END IF;

    IF v_w.verification_status IS DISTINCT FROM 'approved' THEN
            RETURN jsonb_build_object(
                'success', false,
                'error', 'This professional is not approved'
            );
        END IF;

        IF v_w.banned_until IS NOT NULL
       AND v_w.banned_until > now() THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This professional is unavailable'
        );
    END IF;

    IF v_w.id = auth.uid() THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'You cannot book yourself'
        );
    END IF;

    IF lower(trim(v_w.skill))
       IS DISTINCT FROM lower(trim(v_req.category)) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Professional category no longer matches'
        );
    END IF;

    IF v_req.is_emergency IS TRUE
       AND v_w.emergency_available IS NOT TRUE THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Professional is unavailable for emergency bookings'
        );
    END IF;

    IF EXISTS (
        SELECT 1
        FROM bookings
        WHERE worker_id = v_w.id
          AND status IN (
              'Accepted',
              'Worker on Way',
              'Arrived'
          )
    ) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This professional is busy with another job'
        );
    END IF;

    -- Validate location and service radius.
    IF NOT public.is_worker_location_fresh(
                v_w.current_lat,
                v_w.current_lng,
                v_w.location_updated_at
            )
       OR v_req.customer_lat IS NULL
       OR v_req.customer_lng IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Required location information is missing or outdated'
        );
    END IF;

    v_distance := public._haversine_km(
        v_w.current_lat,
        v_w.current_lng,
        v_req.customer_lat,
        v_req.customer_lng
    );

    IF v_distance IS NULL
       OR v_distance > LEAST(COALESCE(v_w.radius, 0), 10) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Professional is outside the service radius'
        );
    END IF;

    -- Calculate emergency-adjusted base price.
    v_base := ROUND(
        v_q.agreed_amount *
        CASE
            WHEN v_req.is_emergency IS TRUE
            THEN public.get_setting_num(
                'emergency_multiplier', 1.5
            )
            ELSE 1
        END
    );

    v_base := v_base + 100;

    -- Calculate platform fee.
    v_fee := 0;

    -- Calculate worker earnings.
    v_earning := public.qf_progressive_earning(
            v_base - 100,
            v_req.is_emergency,
            100,
            0.85,
            0.80,
            v_req.preference_fee
        );

    v_coins := COALESCE(p_coins_redeemed, 0);

    v_discount := public.quickcoins_redemption_value(
        v_coins
    );

    IF v_discount IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Invalid QuickCoins redemption amount'
        );
    END IF;

    IF v_req.preference_fee > 0 AND v_discount > v_base + v_fee THEN
        RETURN jsonb_build_object('success', false, 'error', 'QuickCoins cannot cover the preference fee');
    END IF;

    -- Serialize customer benefit usage.
    PERFORM 1
    FROM users
    WHERE id = auth.uid()
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Customer account not found'
        );
    END IF;

    -- Apply existing QuickPass benefits.
    IF p_pass_id IS NOT NULL THEN

        IF v_coins <> 0 THEN
            RETURN jsonb_build_object(
                'success', false,
                'error', 'QuickPass and QuickCoins cannot be combined'
            );
        END IF;

        SELECT COALESCE(up.priority_booking, false)
        INTO v_priority
        FROM user_passes up
        JOIN campaigns c ON c.id = up.campaign_id
        WHERE up.id = p_pass_id
          AND up.user_id = auth.uid()
          AND up.status = 'active'
          AND up.visits_remaining > 0
          AND up.expiry_date > now()
          AND lower(c.service) = lower(v_req.category)
          AND (
              v_req.is_emergency IS NOT TRUE
              OR up.emergency_included IS TRUE
          )
        FOR UPDATE OF up;

        IF NOT FOUND THEN
            RETURN jsonb_build_object(
                'success', false,
                'error', 'Invalid or ineligible QuickPass'
            );
        END IF;

        v_total := 0;

    ELSE

        IF v_coins > 0 AND NOT EXISTS (
            SELECT 1
            FROM users
            WHERE id = auth.uid()
              AND quickcoins_balance >= v_coins
        ) THEN
            RETURN jsonb_build_object(
                'success', false,
                'error', 'Insufficient QuickCoins balance'
            );
        END IF;

        v_total := GREATEST(
            0,
            v_base + v_fee - v_discount + v_req.preference_fee
        );

    END IF;

    -- Reject stale checkout totals.
    IF p_expected_total IS DISTINCT FROM v_total THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Checkout total has changed',
            'expected_total', v_total
        );
    END IF;

    IF p_pass_id IS NOT NULL THEN
        IF p_payment_method IS DISTINCT FROM 'Service Pass' THEN
            RETURN jsonb_build_object(
                'success', false,
                'error', 'Invalid QuickPass payment method'
            );
        END IF;
    ELSE
        IF p_payment_method IS NULL
           OR p_payment_method NOT IN ('cash', 'gpay') THEN
            RETURN jsonb_build_object(
                'success', false,
                'error', 'Invalid payment method'
            );
        END IF;
    END IF;

    IF v_total > 0
       AND NULLIF(trim(p_payment_method), '') IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Please select a payment method'
        );
    END IF;

    -- Generate booking ID.
    v_id := floor(
        extract(epoch FROM clock_timestamp()) * 1000
    )::bigint::text;

    WHILE EXISTS (
        SELECT 1 FROM bookings WHERE id = v_id
    ) LOOP
        v_id := (v_id::bigint + 1)::text;
    END LOOP;

    -- Finalize everything atomically.
    BEGIN

        UPDATE quotes
        SET status = 'accepted',
            updated_at = now()
        WHERE id = p_quote_id;

        UPDATE quotes
        SET status = 'declined',
            updated_at = now()
        WHERE request_id = v_req.id
          AND id <> p_quote_id
          AND status IN (
              'quoted',
              'countered',
              'agreed'
          );

        PERFORM set_config(
            'quickfix.trusted_write',
            'true',
            true
        );

        PERFORM set_config(
            'quickfix.negotiated_quote',
            p_quote_id::text,
            true
        );

        INSERT INTO bookings (
            id,
            user_id,
            worker_id,
            worker_role,
            worker_emoji,
            service,
            date,
            time,
            scheduled_date,
            scheduled_time,
            address,
            notes,
            area_id,
            customer_lat,
            customer_lng,
            payment_method,
            price,
            base_price,
            worker_earning,
            preference_fee,
            status,
            w_status,
            is_emergency,
            is_advance,
            worker_name,
            worker_phone,
            worker_dist,
            pass_id,
            pass_used,
            priority_booking,
            coins_redeemed,
            discount_amount,
            accepted_at,
            created_at,
            quantity,
            job_size,
            recurrence,
            recurrence_parent_id
        )
        VALUES (
            v_id,
            v_req.user_id,
            v_w.id,
            v_w.skill,
            '🔧',
            v_req.category,
            v_req.scheduled_date::text,
            COALESCE(
                to_char(v_req.scheduled_time, 'HH24:MI'),
                ''
            ),
            v_req.scheduled_date,
            v_req.scheduled_time,
            v_req.address,
            v_req.description_original,
            v_req.area_id,
            v_req.customer_lat,
            v_req.customer_lng,
            p_payment_method,
            v_total,
            v_base,
            v_earning,
            v_req.preference_fee,
            'Accepted',
            'Accepted',
            v_req.is_emergency,
            false,
            v_w.name,
            v_w.phone,
            v_distance,
            p_pass_id,
            p_pass_id IS NOT NULL,
            v_priority,
            v_coins,
            v_discount,
            now(),
            now(),
            1,
            'standard',
            v_req.recurrence,
            v_req.recurrence_parent_id
        )
        RETURNING * INTO v_row;

        UPDATE service_requests
        SET status = 'booked',
            accepted_quote_id = p_quote_id,
            booking_id = v_id,
            payment_method = p_payment_method
        WHERE id = v_req.id;

        PERFORM set_config(
            'quickfix.negotiated_quote',
            '',
            true
        );

        PERFORM set_config(
            'quickfix.trusted_write',
            '',
            true
        );

    EXCEPTION WHEN OTHERS THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', SQLERRM
        );
    END;

    RETURN jsonb_build_object(
        'success', true,
        'booking_id', v_id,
        'quote_id', p_quote_id,
        'agreed_amount', v_q.agreed_amount,
        'base_price', v_row.base_price,
        'platform_fee', v_fee,
        'preference_fee', v_row.preference_fee,
        'worker_earning', v_row.worker_earning,
        'discount_amount', v_row.discount_amount,
        'milestone_discount', v_row.milestone_discount,
        'final_price', v_row.price,
        'pass_used', v_row.pass_used,
        'booking', to_jsonb(v_row)
    );

END;
$function$;

CREATE OR REPLACE FUNCTION public.create_booking(p_id text, p_worker_id uuid, p_worker_role text, p_worker_emoji text, p_item_name text, p_is_emergency boolean, p_is_advance boolean, p_date text, p_time text, p_address text, p_notes text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_payment_method text, p_pass_id bigint, p_price integer, p_base_price integer, p_coins_redeemed integer DEFAULT 0, p_quantity integer DEFAULT 1, p_job_size text DEFAULT 'standard'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_arrival_otp text;
  v_completion_otp text;
  v_earning integer;
  v_row bookings%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Not authenticated');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM workers w
    WHERE lower(w.skill) = lower(p_worker_role)
      AND public.worker_shift_eligible(w, p_is_emergency)
      AND (p_is_emergency IS NOT TRUE OR w.emergency_available = true)
  ) THEN
    RETURN jsonb_build_object('success', false, 'error', 'No workers currently available for this service');
  END IF;

  v_arrival_otp    := lpad(floor(random()*1000000)::text, 6, '0');
  v_completion_otp := lpad(floor(random()*1000000)::text, 6, '0');
  v_earning := ROUND(COALESCE(p_base_price,0) * public.get_setting_num(
                CASE WHEN p_is_emergency IS TRUE THEN 'worker_share_emergency'
                     ELSE 'worker_share_normal' END, 0.60
            ));
  PERFORM set_config('quickfix.trusted_write','true', true);
  BEGIN
    INSERT INTO bookings (
      id, user_id, worker_id, worker_role, worker_emoji, service,
      date, time, scheduled_date, scheduled_time, address, notes,
      area_id, customer_lat, customer_lng, payment_method, pass_id,
      price, base_price, worker_earning, status, w_status,
      arrival_otp, completion_otp, is_emergency, is_advance,
      pass_used, coins_redeemed, discount_amount, quantity, job_size, created_at
    ) VALUES (
      p_id, auth.uid(), NULL, p_worker_role, p_worker_emoji, p_item_name,
      p_date, p_time, p_date::date, NULLIF(p_time,'')::time, p_address, p_notes,
      p_area_id, p_customer_lat, p_customer_lng, p_payment_method, p_pass_id,
      p_price, p_base_price, v_earning, 'Pending', 'Pending',
      v_arrival_otp, v_completion_otp, p_is_emergency, p_is_advance,
      (p_pass_id IS NOT NULL), COALESCE(p_coins_redeemed,0), 0, COALESCE(p_quantity,1), COALESCE(p_job_size,'standard'), now()
    )
    RETURNING * INTO v_row;
  EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object('success', false, 'error', SQLERRM);
  END;
  RETURN jsonb_build_object('success', true) || to_jsonb(v_row);
END;
$function$;

CREATE OR REPLACE FUNCTION public.enforce_booking_insert_integrity()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_fee numeric;
    v_discount integer;
    v_expected_price numeric;
    v_completed_count integer;
    v_milestone integer;
    v_active_uses integer;
    v_pass_visits integer;
    v_norm numeric;
    v_emg numeric;
    v_quote_id text;
    v_negotiated boolean;
        v_use_v2 boolean := COALESCE(
            NEW.qf_pricing_version = 2,
            false
        );
BEGIN
    v_quote_id := COALESCE(
        current_setting('quickfix.negotiated_quote', true),
        ''
    );

    v_negotiated := v_quote_id <> '';

        NEW.qf_pricing_version := 0;
        NEW.qf_visit_fee_snapshot := NULL;

        IF v_negotiated THEN
            NEW.qf_pricing_version :=
            CASE WHEN v_use_v2 THEN 2 ELSE 1 END;

            NEW.qf_visit_fee_snapshot :=
            CASE WHEN v_use_v2 THEN 0 ELSE 100 END;
        END IF;

    IF is_admin() AND NOT v_negotiated THEN
        RETURN NEW;
    END IF;

    -- Generate booking OTPs.
    NEW.arrival_otp :=
        lpad(floor(random()*900000+100000)::text, 6, '0');

    NEW.completion_otp :=
        lpad(floor(random()*900000+100000)::text, 6, '0');

    NEW.preference_fee := 0;
    NEW.worker_share_snapshot := public.get_setting_num(
                CASE WHEN NEW.is_emergency IS TRUE THEN 'worker_share_emergency'
                     ELSE 'worker_share_normal' END, 0.60
            );


        IF NEW.qf_pricing_version = 2 THEN
            NEW.worker_share_snapshot := 1;
        END IF;

        -- Validate negotiated bookings.

    IF v_negotiated THEN

        IF NOT EXISTS (
            SELECT 1
            FROM quotes q
            JOIN service_requests r
                ON r.id = q.request_id
            WHERE q.id::text = v_quote_id
              AND q.status = 'accepted'
              AND q.agreed_amount IS NOT NULL
              AND q.worker_id = NEW.worker_id
              AND (r.preferred_worker_id IS NULL OR r.preferred_worker_id = NEW.worker_id)
              AND r.user_id = NEW.user_id
              AND r.status = 'open'
              AND r.expires_at > now()
              AND r.is_emergency
                  IS NOT DISTINCT FROM NEW.is_emergency
              AND lower(trim(r.category)) =
                  lower(trim(NEW.worker_role))
              AND lower(trim(r.category)) =
                  lower(trim(NEW.service))
              AND NEW.base_price = CASE

            WHEN NEW.qf_pricing_version = 2 THEN
                (
                    public.qf_quote_pricing_v2(
                        q.agreed_amount,
                        r.is_emergency
                    )->>'base_price'
                )::integer

            ELSE
                100 + ROUND(
                    q.agreed_amount *
                    CASE
                        WHEN r.is_emergency IS TRUE THEN
                            public.get_setting_num(
                                'emergency_multiplier',
                                1.5
                            )
                        ELSE 1
                    END
                )
            END
        ) THEN
            RAISE EXCEPTION
                'Negotiated booking does not match an accepted quote';
        END IF;

        SELECT r.preference_fee INTO STRICT NEW.preference_fee
        FROM public.quotes q
        JOIN public.service_requests r ON r.id = q.request_id
        WHERE q.id::text = v_quote_id;

        NEW.worker_earning := public.qf_booking_earning(
            NEW,
            NEW.base_price
        );

    ELSE

        -- Preserve legacy catalog-based booking validation.
        NEW.worker_earning := ROUND(NEW.base_price * NEW.worker_share_snapshot);

        v_norm := public.expected_base_price(
            NEW.worker_role,
            NEW.service,
            COALESCE(NEW.quantity, 1),
            false,
            COALESCE(NEW.job_size, 'standard')
        );

        IF v_norm IS NULL THEN
            RAISE EXCEPTION
                'Unknown, inactive or over-quantity service: %',
                NEW.service;
        END IF;

        v_emg := public.expected_base_price(
            NEW.worker_role,
            NEW.service,
            COALESCE(NEW.quantity, 1),
            true,
            COALESCE(NEW.job_size, 'standard')
        );

        IF NEW.base_price IS DISTINCT FROM v_norm
           AND NOT (
               COALESCE(NEW.is_emergency, false)
               AND NEW.base_price IS NOT DISTINCT FROM v_emg
           ) THEN
            RAISE EXCEPTION
                'Base price does not match the service catalog';
        END IF;

        IF NEW.worker_id IS NOT NULL THEN
            RAISE EXCEPTION
                'New bookings must be created unassigned; worker_id is set only via accept_booking()';
        END IF;

        IF NOT EXISTS (
            SELECT 1
            FROM workers w
            WHERE w.skill = NEW.worker_role
              AND public.worker_shift_eligible(w, NEW.is_emergency)
        ) THEN
            RAISE EXCEPTION
                'No available worker exists for this service role';
        END IF;

    END IF;


    -- Validate payment method for all booking creation paths.
    IF COALESCE(NEW.pass_used, false) THEN
        IF NEW.payment_method IS DISTINCT FROM 'Service Pass' THEN
            RAISE EXCEPTION 'Invalid QuickPass payment method';
        END IF;
    ELSE
        IF NEW.payment_method IS NULL
           OR NEW.payment_method NOT IN ('cash', 'gpay') THEN
            RAISE EXCEPTION 'Invalid payment method';
        END IF;
    END IF;

    -- Serialize benefit usage for the customer.

    PERFORM 1
    FROM users
    WHERE id = NEW.user_id
    FOR UPDATE;

    IF NEW.preference_fee > 0 AND COALESCE(NEW.pass_used, false) THEN
        RAISE EXCEPTION 'Preference fee cannot be covered by QuickPass';
    END IF;

    -- Existing QuickPass rules.
    IF COALESCE(NEW.pass_used, false) THEN

        IF NEW.pass_id IS NULL OR NOT EXISTS (
            SELECT 1
            FROM user_passes up
            JOIN campaigns c ON c.id = up.campaign_id
            WHERE up.id = NEW.pass_id
              AND up.user_id = NEW.user_id
              AND up.status = 'active'
              AND up.visits_remaining > 0
              AND up.expiry_date > now()
              AND lower(c.service) =
                  lower(NEW.worker_role)
        ) THEN
            RAISE EXCEPTION
                'Invalid or ineligible service pass for this booking';
        END IF;

        SELECT visits_remaining
        INTO v_pass_visits
        FROM user_passes
        WHERE id = NEW.pass_id
        FOR UPDATE;

        SELECT count(*)
        INTO v_active_uses
        FROM bookings
        WHERE pass_id = NEW.pass_id
          AND status NOT IN ('Cancelled', 'Rejected')
          AND NOT COALESCE(pass_consumed, false)
          AND NOT COALESCE(pass_visit_consumed, false);

        IF v_active_uses >= v_pass_visits THEN
            RAISE EXCEPTION
                'This pass has no remaining visits available right now';
        END IF;

        IF COALESCE(NEW.coins_redeemed, 0) <> 0 THEN
            RAISE EXCEPTION
                'Coin redemption cannot be combined with a service pass';
        END IF;

        NEW.discount_amount := 0;
        NEW.milestone_discount := 0;
        NEW.price := 0;

    ELSE

        -- Existing platform fee calculation.
        v_fee := 0;

        -- Existing QuickCoins redemption rules.
        v_discount := public.quickcoins_redemption_value(
            COALESCE(NEW.coins_redeemed, 0)
        );

        IF v_discount IS NULL THEN
            RAISE EXCEPTION
                'Invalid QuickCoins redemption amount';
        END IF;

        IF NEW.coins_redeemed > 0 THEN
            IF NOT EXISTS (
                SELECT 1
                FROM users u
                WHERE u.id = NEW.user_id
                  AND u.quickcoins_balance >= NEW.coins_redeemed
            ) THEN
                RAISE EXCEPTION
                    'Insufficient QuickCoins balance';
            END IF;
        END IF;

        IF NEW.preference_fee > 0 AND v_discount > NEW.base_price + v_fee THEN
            RAISE EXCEPTION 'QuickCoins cannot cover the preference fee';
        END IF;

        NEW.discount_amount := v_discount;

        v_expected_price := GREATEST(
            0,
            NEW.base_price + v_fee - v_discount + NEW.preference_fee
        );

        IF NEW.price IS DISTINCT FROM v_expected_price THEN
            RAISE EXCEPTION
                'Price does not match required service price and benefits';
        END IF;

        IF NEW.coins_redeemed > 0 THEN
            UPDATE users
            SET quickcoins_balance =
                    quickcoins_balance - NEW.coins_redeemed,
                quickcoins_redeemed =
                    quickcoins_redeemed + NEW.coins_redeemed
            WHERE id = NEW.user_id;
        END IF;



        -- Deterministic loyalty rewards, Phase 7.
        -- Apply only to current quotation-based pricing.

        v_milestone := 0;

        IF v_negotiated AND NEW.qf_pricing_version IN (1, 2) THEN

            v_milestone := LEAST(
                COALESCE(
                    (
                        public.qf_loyalty_state(NEW.user_id)
                        ->>'available'
                    )::integer,
                    0
                ),
                public.qf_loyalty_cap_for_version(
                    NEW.base_price,
                    NEW.is_emergency,
                    v_discount,
                    NEW.qf_pricing_version
                )
            );

        END IF;

        NEW.milestone_discount := v_milestone;

        NEW.price := GREATEST(
            0,
            NEW.price - v_milestone
        );

    END IF;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.enforce_booking_insert_via_rpc()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF current_setting('quickfix.trusted_write', true) = 'true' OR is_admin() THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'Bookings can only be created via create_booking()';
END;
$function$;

CREATE OR REPLACE FUNCTION public.expected_base_price(p_skill text, p_service text, p_qty integer, p_emergency boolean, p_size text DEFAULT 'standard'::text)
 RETURNS numeric
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  c public.service_catalog%rowtype;
  v_qty integer := greatest(coalesce(p_qty, 1), 1);
  v_size text := lower(coalesce(p_size, 'standard'));
  v_raw numeric;
begin
  if v_size not in ('small','standard','large') then
    return null;
  end if;
  select * into c from public.service_catalog
   where lower(skill) = lower(p_skill)
     and lower(service_name) = lower(p_service)
     and active;
  if not found or v_qty > c.max_qty then
    return null;
  end if;
  if v_size <> 'standard' and not c.allow_sizes then
    return null;
  end if;
  v_raw := c.base_price + c.extra_unit_price * (v_qty - 1);
  if v_size = 'small' then
    v_raw := round(v_raw * public.get_setting_num('size_small_mult', 0.6));
  elsif v_size = 'large' then
    v_raw := round(v_raw * public.get_setting_num('size_large_mult', 1.5));
  end if;
  if p_emergency then
    return round(v_raw * public.get_setting_num('emergency_multiplier', 1.5));
  end if;
  return v_raw;
end $function$;

CREATE OR REPLACE FUNCTION public.qf_apply_loyalty_revision()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
    v_discount integer;
    v_expected_price integer;
BEGIN

    IF OLD.qf_pricing_version NOT IN (1, 2)
       OR COALESCE(OLD.milestone_discount, 0) <= 0
       OR NEW.base_price IS NOT DISTINCT FROM OLD.base_price
    THEN
        RETURN NEW;
    END IF;

    IF OLD.status IS DISTINCT FROM 'Arrived'
       OR NEW.status IS DISTINCT FROM 'Arrived'
       OR OLD.qf_paid_at IS NOT NULL
       OR NEW.workload_revision->>'state'
            IS DISTINCT FROM 'approved'
    THEN

        RAISE EXCEPTION
            'Loyalty adjustment requires an approved unpaid price revision';

    END IF;

    v_discount := LEAST(
        OLD.milestone_discount,
        public.qf_loyalty_cap_for_version(
            NEW.base_price,
            NEW.is_emergency,
            NEW.discount_amount,
            NEW.qf_pricing_version
        )
    );

    v_expected_price := GREATEST(
        0,
        NEW.base_price
        + NEW.preference_fee
        - NEW.discount_amount
        - v_discount
    );

    IF NEW.price IS DISTINCT FROM v_expected_price

       OR (NEW.workload_revision->>'new_base')::integer
            IS DISTINCT FROM NEW.base_price

       OR (NEW.workload_revision->>'new_milestone_discount')::integer
            IS DISTINCT FROM v_discount

       OR NEW.worker_earning IS DISTINCT FROM
            public.qf_booking_earning(OLD, NEW.base_price)

    THEN

        RAISE EXCEPTION
            'Invalid loyalty or earnings calculation for revised quotation';

    END IF;

    NEW.milestone_discount := v_discount;

    RETURN NEW;

END;
$function$;

CREATE OR REPLACE FUNCTION public.qf_booking_earning(p_booking bookings, p_new_base integer)
 RETURNS integer
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN

        IF p_booking.qf_pricing_version = 2 THEN
            RETURN public.qf_net_from_gross_v2(
                p_new_base,
                p_booking.is_emergency
            );
        END IF;

        IF p_booking.qf_pricing_version = 1 THEN


        RETURN public.qf_progressive_earning(
            GREATEST(
                0,
                p_new_base - p_booking.qf_visit_fee_snapshot
            ),
            p_booking.is_emergency,
            p_booking.qf_visit_fee_snapshot,
            CASE
                WHEN p_booking.is_emergency IS TRUE THEN 0.85
                ELSE p_booking.worker_share_snapshot
            END,
            CASE
                WHEN p_booking.is_emergency IS TRUE
                    THEN p_booking.worker_share_snapshot
                ELSE 0.80
            END,
            p_booking.preference_fee
        );

    END IF;

    RETURN (
        ROUND(p_new_base * p_booking.worker_share_snapshot)
        + ROUND(p_booking.preference_fee * 0.30)
    )::integer;
END;
$function$;

CREATE OR REPLACE FUNCTION public.qf_booking_revision_amounts(p_booking bookings, p_new_quote integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_base integer;
    v_milestone integer;
BEGIN


        IF p_booking.qf_pricing_version = 2 THEN

            IF p_new_quote IS NULL
               OR p_new_quote NOT BETWEEN 1 AND 100000
               OR p_booking.qf_visit_fee_snapshot IS DISTINCT FROM 0
               OR p_booking.workload_multiplier_snapshot IS DISTINCT FROM 1
               OR p_booking.price IS DISTINCT FROM GREATEST(
                    0,
                    p_booking.base_price
                    + p_booking.preference_fee
                    - p_booking.discount_amount
                    - p_booking.milestone_discount
               )
            THEN
                RAISE EXCEPTION 'Invalid booking revision amount';
            END IF;

            v_base := (
                public.qf_quote_pricing_v2(
                    p_new_quote,
                    p_booking.is_emergency
                )->>'base_price'
            )::integer;

            v_milestone := LEAST(
                GREATEST(
                    0,
                    COALESCE(p_booking.milestone_discount, 0)
                ),
                public.qf_loyalty_cap_for_version(
                    v_base,
                    p_booking.is_emergency,
                    p_booking.discount_amount,
                    2
                )
            );

            RETURN public.qf_quote_pricing_v2(
                p_new_quote,
                p_booking.is_emergency
            ) || jsonb_build_object(
                'new_quote', p_new_quote,
                'new_base', v_base,
                'new_price', GREATEST(
                    0,
                    v_base
                    + p_booking.preference_fee
                    - p_booking.discount_amount
                    - v_milestone
                ),
                'new_earning', p_new_quote,
                'new_milestone_discount', v_milestone,
                'loyalty_credit_released', GREATEST(
                    0,
                    p_booking.milestone_discount - v_milestone
                )
            );

        END IF;

        IF p_booking.qf_pricing_version <> 1 THEN


        RETURN public.qf_workload_amounts(
            p_booking.base_price,
            p_booking.price,
            p_booking.preference_fee,
            p_booking.discount_amount,
            p_booking.milestone_discount,
            p_booking.worker_share_snapshot,
            p_booking.workload_multiplier_snapshot,
            p_new_quote
        ) || jsonb_build_object(
            'new_milestone_discount',
            p_booking.milestone_discount
        );

    END IF;

    IF p_new_quote IS NULL
       OR p_new_quote NOT BETWEEN 1 AND 100000
       OR p_booking.workload_multiplier_snapshot IS NULL
       OR p_booking.workload_multiplier_snapshot NOT BETWEEN 1 AND 10
       OR p_booking.qf_visit_fee_snapshot IS DISTINCT FROM 100
       OR p_booking.price IS DISTINCT FROM GREATEST(
            0,
            p_booking.base_price
            + p_booking.preference_fee
            - p_booking.discount_amount
            - p_booking.milestone_discount
       )
    THEN

        RAISE EXCEPTION 'Invalid booking revision amount';

    END IF;

    v_base :=
        ROUND(
            p_new_quote * p_booking.workload_multiplier_snapshot
        )::integer
        + p_booking.qf_visit_fee_snapshot;

    v_milestone := LEAST(
        GREATEST(
            0,
            COALESCE(p_booking.milestone_discount, 0)
        ),
        public.qf_loyalty_cap(
            v_base,
            p_booking.is_emergency,
            p_booking.discount_amount
        )
    );

    RETURN jsonb_build_object(
        'new_base', v_base,

        'new_price', GREATEST(
            0,
            v_base
            + p_booking.preference_fee
            - p_booking.discount_amount
            - v_milestone
        ),

        'new_earning', public.qf_booking_earning(
            p_booking,
            v_base
        ),

        'new_milestone_discount', v_milestone,

        'loyalty_credit_released', GREATEST(
            0,
            p_booking.milestone_discount - v_milestone
        )
    );

END;
$function$;

CREATE OR REPLACE FUNCTION public.qf_confirm_quote_booking_loyalty(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer, p_expected_loyalty integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
    v_result jsonb;
    v_actual integer;
BEGIN

    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF p_expected_loyalty IS NULL
       OR p_expected_loyalty < 0
    THEN
        RAISE EXCEPTION 'Invalid expected loyalty discount';
    END IF;

    v_result := public.confirm_quote_booking(
        p_quote_id,
        p_expected_amount,
        p_payment_method,
        p_expected_total,
        p_pass_id,
        COALESCE(p_coins_redeemed, 0)
    );

    IF COALESCE((v_result->>'success')::boolean, false)
       IS NOT TRUE
    THEN
        RETURN v_result;
    END IF;

    IF COALESCE((v_result->>'already_booked')::boolean, false)
       IS TRUE
    THEN
        RETURN v_result;
    END IF;

    v_actual := COALESCE(
        (v_result->>'milestone_discount')::integer,
        0
    );

    IF v_actual IS DISTINCT FROM p_expected_loyalty THEN

        -- Raising an exception rolls back the entire attempted booking.
        -- Customer must refresh the checkout and confirm the new amount.

        RAISE EXCEPTION
            'Loyalty discount has changed. Please reopen checkout.';

    END IF;

    RETURN v_result;

END;
$function$;

CREATE OR REPLACE FUNCTION public.qf_confirm_quote_booking_loyalty_v2(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer, p_expected_loyalty integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
    v_result jsonb;
    v_actual integer;
BEGIN

    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF p_expected_loyalty IS NULL
       OR p_expected_loyalty < 0
    THEN
        RAISE EXCEPTION 'Invalid expected loyalty discount';
    END IF;

    v_result := public.qf_confirm_quote_booking_v2_internal(
        p_quote_id,
        p_expected_amount,
        p_payment_method,
        p_expected_total,
        p_pass_id,
        COALESCE(p_coins_redeemed, 0)
    );

    IF COALESCE((v_result->>'success')::boolean, false)
       IS NOT TRUE
    THEN
        RETURN v_result;
    END IF;

    IF COALESCE((v_result->>'already_booked')::boolean, false)
       IS TRUE
    THEN
        RETURN v_result;
    END IF;

    v_actual := COALESCE(
        (v_result->>'milestone_discount')::integer,
        0
    );

    IF v_actual IS DISTINCT FROM p_expected_loyalty THEN

        -- Raising an exception rolls back the entire attempted booking.
        -- Customer must refresh the checkout and confirm the new amount.

        RAISE EXCEPTION
            'Loyalty discount has changed. Please reopen checkout.';

    END IF;

    RETURN v_result;

END;
$function$;

CREATE OR REPLACE FUNCTION public.qf_confirm_quote_booking_v2_internal(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint DEFAULT NULL::bigint, p_coins_redeemed integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_q quotes%ROWTYPE;
    v_req service_requests%ROWTYPE;
    v_w workers%ROWTYPE;
    v_row bookings%ROWTYPE;

    v_id text;
    v_base integer;
    v_fee integer;
    v_discount integer;
    v_total integer;
    v_earning integer;
    v_coins integer;
    v_distance double precision;
    v_priority boolean := false;
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Not authenticated'
        );
    END IF;

    -- Lock the parent request first.
    SELECT r.* INTO v_req
    FROM service_requests r
    JOIN quotes q ON q.request_id = r.id
    WHERE q.id = p_quote_id
      AND r.user_id = auth.uid()
    FOR UPDATE OF r;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Request not found'
        );
    END IF;

    -- Prevent duplicate booking creation.
    IF v_req.status = 'booked'
       AND v_req.accepted_quote_id = p_quote_id THEN

        SELECT * INTO v_row
        FROM bookings
        WHERE id = v_req.booking_id
          AND user_id = auth.uid();

        IF FOUND THEN
            RETURN jsonb_build_object(
                'success', true,
                'already_booked', true,
                'booking_id', v_row.id,
                'booking', to_jsonb(v_row)
            );
        END IF;

        RETURN jsonb_build_object(
            'success', false,
            'error', 'Booking record is missing'
        );
    END IF;

    IF v_req.status <> 'open'
       OR v_req.expires_at <= now() THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This request is no longer open'
        );
    END IF;

    -- Lock and validate the selected quotation.
    SELECT * INTO v_q
    FROM quotes
    WHERE id = p_quote_id
      AND request_id = v_req.id
    FOR UPDATE;

    IF NOT FOUND
       OR v_q.status <> 'agreed'
       OR v_q.agreed_amount IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Quotation has not been agreed'
        );
    END IF;

    IF p_expected_amount IS DISTINCT FROM v_q.agreed_amount THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'The agreed price has changed'
        );
    END IF;

    IF v_req.preferred_worker_id IS NOT NULL AND v_req.preferred_worker_id <> v_q.worker_id THEN
        RETURN jsonb_build_object('success', false, 'error', 'This request is reserved for another professional');
    END IF;

    IF v_req.preference_fee > 0 AND p_pass_id IS NOT NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Preferred professional bookings require cash or simulated GPay');
    END IF;

    -- Lock the selected worker.
    SELECT * INTO v_w
    FROM workers
    WHERE id = v_q.worker_id
    FOR UPDATE;

    IF NOT FOUND
       OR NOT public.worker_shift_eligible(v_w, v_req.is_emergency) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This professional is no longer available'
        );
    END IF;

    IF v_w.verification_status IS DISTINCT FROM 'approved' THEN
            RETURN jsonb_build_object(
                'success', false,
                'error', 'This professional is not approved'
            );
        END IF;

        IF v_w.banned_until IS NOT NULL
       AND v_w.banned_until > now() THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This professional is unavailable'
        );
    END IF;

    IF v_w.id = auth.uid() THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'You cannot book yourself'
        );
    END IF;

    IF lower(trim(v_w.skill))
       IS DISTINCT FROM lower(trim(v_req.category)) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Professional category no longer matches'
        );
    END IF;

    IF v_req.is_emergency IS TRUE
       AND v_w.emergency_available IS NOT TRUE THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Professional is unavailable for emergency bookings'
        );
    END IF;

    IF EXISTS (
        SELECT 1
        FROM bookings
        WHERE worker_id = v_w.id
          AND status IN (
              'Accepted',
              'Worker on Way',
              'Arrived'
          )
    ) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This professional is busy with another job'
        );
    END IF;

    -- Validate location and service radius.
    IF NOT public.is_worker_location_fresh(
                v_w.current_lat,
                v_w.current_lng,
                v_w.location_updated_at
            )
       OR v_req.customer_lat IS NULL
       OR v_req.customer_lng IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Required location information is missing or outdated'
        );
    END IF;

    v_distance := public._haversine_km(
        v_w.current_lat,
        v_w.current_lng,
        v_req.customer_lat,
        v_req.customer_lng
    );

    IF v_distance IS NULL
       OR v_distance > LEAST(COALESCE(v_w.radius, 0), 10) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Professional is outside the service radius'
        );
    END IF;

    -- Calculate emergency-adjusted base price.
    v_base := (
            public.qf_quote_pricing_v2(
                v_q.agreed_amount,
                v_req.is_emergency
            )->>'base_price'
        )::integer;

    -- Calculate platform fee.
    v_fee := 0;

    -- Calculate worker earnings.
    v_earning := v_q.agreed_amount;

    v_coins := COALESCE(p_coins_redeemed, 0);

    v_discount := public.quickcoins_redemption_value(
        v_coins
    );

    IF v_discount IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Invalid QuickCoins redemption amount'
        );
    END IF;

    IF v_req.preference_fee > 0 AND v_discount > v_base + v_fee THEN
        RETURN jsonb_build_object('success', false, 'error', 'QuickCoins cannot cover the preference fee');
    END IF;

    -- Serialize customer benefit usage.
    PERFORM 1
    FROM users
    WHERE id = auth.uid()
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Customer account not found'
        );
    END IF;

    -- Apply existing QuickPass benefits.
    IF p_pass_id IS NOT NULL THEN

        IF v_coins <> 0 THEN
            RETURN jsonb_build_object(
                'success', false,
                'error', 'QuickPass and QuickCoins cannot be combined'
            );
        END IF;

        SELECT COALESCE(up.priority_booking, false)
        INTO v_priority
        FROM user_passes up
        JOIN campaigns c ON c.id = up.campaign_id
        WHERE up.id = p_pass_id
          AND up.user_id = auth.uid()
          AND up.status = 'active'
          AND up.visits_remaining > 0
          AND up.expiry_date > now()
          AND lower(c.service) = lower(v_req.category)
          AND (
              v_req.is_emergency IS NOT TRUE
              OR up.emergency_included IS TRUE
          )
        FOR UPDATE OF up;

        IF NOT FOUND THEN
            RETURN jsonb_build_object(
                'success', false,
                'error', 'Invalid or ineligible QuickPass'
            );
        END IF;

        v_total := 0;

    ELSE

        IF v_coins > 0 AND NOT EXISTS (
            SELECT 1
            FROM users
            WHERE id = auth.uid()
              AND quickcoins_balance >= v_coins
        ) THEN
            RETURN jsonb_build_object(
                'success', false,
                'error', 'Insufficient QuickCoins balance'
            );
        END IF;

        v_total := GREATEST(
            0,
            v_base + v_fee - v_discount + v_req.preference_fee
        );

    END IF;

    -- Reject stale checkout totals.
    IF p_expected_total IS DISTINCT FROM v_total THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Checkout total has changed',
            'expected_total', v_total
        );
    END IF;

    IF p_pass_id IS NOT NULL THEN
        IF p_payment_method IS DISTINCT FROM 'Service Pass' THEN
            RETURN jsonb_build_object(
                'success', false,
                'error', 'Invalid QuickPass payment method'
            );
        END IF;
    ELSE
        IF p_payment_method IS NULL
           OR p_payment_method NOT IN ('cash', 'gpay') THEN
            RETURN jsonb_build_object(
                'success', false,
                'error', 'Invalid payment method'
            );
        END IF;
    END IF;

    IF v_total > 0
       AND NULLIF(trim(p_payment_method), '') IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Please select a payment method'
        );
    END IF;

    -- Generate booking ID.
    v_id := floor(
        extract(epoch FROM clock_timestamp()) * 1000
    )::bigint::text;

    WHILE EXISTS (
        SELECT 1 FROM bookings WHERE id = v_id
    ) LOOP
        v_id := (v_id::bigint + 1)::text;
    END LOOP;

    -- Finalize everything atomically.
    BEGIN

        UPDATE quotes
        SET status = 'accepted',
            updated_at = now()
        WHERE id = p_quote_id;

        UPDATE quotes
        SET status = 'declined',
            updated_at = now()
        WHERE request_id = v_req.id
          AND id <> p_quote_id
          AND status IN (
              'quoted',
              'countered',
              'agreed'
          );

        PERFORM set_config(
            'quickfix.trusted_write',
            'true',
            true
        );

        PERFORM set_config(
            'quickfix.negotiated_quote',
            p_quote_id::text,
            true
        );

        INSERT INTO bookings (
            id,
            user_id,
            worker_id,
            worker_role,
            worker_emoji,
            service,
            date,
            time,
            scheduled_date,
            scheduled_time,
            address,
            notes,
            area_id,
            customer_lat,
            customer_lng,
            payment_method,
            price,
            base_price,
            worker_earning,
            preference_fee,
            status,
            w_status,
            is_emergency,
            is_advance,
            worker_name,
            worker_phone,
            worker_dist,
            pass_id,
            pass_used,
            priority_booking,
            coins_redeemed,
            discount_amount,
            accepted_at,
            created_at,
            quantity,
            job_size,
            recurrence,
            recurrence_parent_id,
            qf_pricing_version
        )
        VALUES (
            v_id,
            v_req.user_id,
            v_w.id,
            v_w.skill,
            '🔧',
            v_req.category,
            v_req.scheduled_date::text,
            COALESCE(
                to_char(v_req.scheduled_time, 'HH24:MI'),
                ''
            ),
            v_req.scheduled_date,
            v_req.scheduled_time,
            v_req.address,
            v_req.description_original,
            v_req.area_id,
            v_req.customer_lat,
            v_req.customer_lng,
            p_payment_method,
            v_total,
            v_base,
            v_earning,
            v_req.preference_fee,
            'Accepted',
            'Accepted',
            v_req.is_emergency,
            false,
            v_w.name,
            v_w.phone,
            v_distance,
            p_pass_id,
            p_pass_id IS NOT NULL,
            v_priority,
            v_coins,
            v_discount,
            now(),
            now(),
            1,
            'standard',
            v_req.recurrence,
            v_req.recurrence_parent_id,
            2
        )
        RETURNING * INTO v_row;

        UPDATE service_requests
        SET status = 'booked',
            accepted_quote_id = p_quote_id,
            booking_id = v_id,
            payment_method = p_payment_method
        WHERE id = v_req.id;

        PERFORM set_config(
            'quickfix.negotiated_quote',
            '',
            true
        );

        PERFORM set_config(
            'quickfix.trusted_write',
            '',
            true
        );

    EXCEPTION WHEN OTHERS THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', SQLERRM
        );
    END;

    RETURN jsonb_build_object(
        'success', true,
        'booking_id', v_id,
        'quote_id', p_quote_id,
        'agreed_amount', v_q.agreed_amount,
        'base_price', v_row.base_price,
        'platform_fee', v_fee,
        'preference_fee', v_row.preference_fee,
        'worker_earning', v_row.worker_earning,
        'discount_amount', v_row.discount_amount,
        'milestone_discount', v_row.milestone_discount,
        'final_price', v_row.price,
        'pass_used', v_row.pass_used,
        'booking', to_jsonb(v_row)
    ) || public.qf_quote_pricing_v2(
        v_q.agreed_amount,
        v_req.is_emergency
    ) || jsonb_build_object(
        'total_payable', v_row.price
    );

END;
$function$;

CREATE OR REPLACE FUNCTION public.qf_confirm_visit_charge(p_booking_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    b public.bookings%ROWTYPE;
    w public.qf_job_watch%ROWTYPE;
    paid_at timestamptz;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    SELECT *
    INTO b
    FROM public.bookings
    WHERE id = p_booking_id
      AND status = 'Cancelled'
      AND (
          (
              payment_method = 'gpay'
              AND user_id = auth.uid()
          )
          OR (
              payment_method = 'cash'
              AND worker_id = auth.uid()
          )
      )
    FOR UPDATE;

    IF NOT FOUND OR b.qf_pricing_version = 2 THEN
        RAISE EXCEPTION 'Compensation payment is unavailable';
    END IF;

    SELECT *
    INTO w
    FROM public.qf_job_watch
    WHERE booking_id = b.id
    FOR UPDATE;

    IF NOT FOUND
       OR w.compensation_status <> 'eligible'
       OR w.compensation_amount <> 50
    THEN
        RAISE EXCEPTION 'No visiting compensation is currently due';
    END IF;

    paid_at := COALESCE(
        w.compensation_paid_at,
        now()
    );

    UPDATE public.qf_job_watch
    SET compensation_paid_at = paid_at
    WHERE booking_id = b.id;

    UPDATE public.bookings
    SET workload_revision =
        COALESCE(
            workload_revision,
            '{}'::jsonb
        ) || jsonb_build_object(
            'visit_paid_at', paid_at
        )
    WHERE id = b.id;

    RETURN jsonb_build_object(
        'success', true,
        'amount', 50,
        'payment_mode',
            CASE
                WHEN b.payment_method = 'gpay'
                    THEN 'simulated'
                ELSE 'cash_acknowledgement'
            END
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.qf_decline_price_adjustment(p_booking_id text, p_revision_id uuid, p_reason text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    b public.bookings%ROWTYPE;
    r jsonb;

    flags text[] := ARRAY[]::text[];

    recent_worker integer;
    recent_pair integer;

    visiting_fee integer;
    compensation integer;
    decision text;

    old_flag text;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    IF p_reason IS NULL
       OR CHAR_LENGTH(TRIM(p_reason)) NOT BETWEEN 5 AND 500
    THEN
        RAISE EXCEPTION 'Enter a valid cancellation reason';
    END IF;

    SELECT *
    INTO b
    FROM public.bookings
    WHERE id = p_booking_id
      AND user_id = auth.uid()
    FOR UPDATE;

    IF NOT FOUND
       OR b.status IS DISTINCT FROM 'Arrived'
       OR b.qf_paid_at IS NOT NULL
    THEN
        RAISE EXCEPTION 'Booking cannot be cancelled';
    END IF;

    r := b.workload_revision;

    IF r IS NULL
       OR r->>'state' IS DISTINCT FROM 'pending'
       OR r->>'id' IS DISTINCT FROM p_revision_id::text
    THEN
        RAISE EXCEPTION 'Price increase is no longer pending';
    END IF;

    visiting_fee := COALESCE(
        b.qf_visit_fee_snapshot,
        ROUND(
            100 * COALESCE(
                b.workload_multiplier_snapshot, 1
            )
        )::integer
    );

    IF public.qf_is_suspicious_increase(
        CASE
            WHEN b.qf_pricing_version = 2 THEN
                (r->>'old_earning')::integer
            ELSE GREATEST(
                0,
                (r->>'old_base')::integer - visiting_fee
            )
        END,
        CASE
            WHEN b.qf_pricing_version = 2 THEN
                (r->>'new_earning')::integer
            ELSE GREATEST(
                0,
                (r->>'new_base')::integer - visiting_fee
            )
        END
    ) THEN
        flags := array_append(
            flags,
            'unusual_price_increase'
        );
    END IF;

    SELECT COUNT(*)
    INTO recent_worker
    FROM public.qf_job_watch
    WHERE worker_id = b.worker_id
      AND event_type = 'price_increase_rejected'
      AND created_at >= now() - INTERVAL '30 days';

    IF recent_worker >= 2 THEN
        flags := array_append(
            flags,
            'repeated_post_arrival_cancellations'
        );
    END IF;

    SELECT COUNT(*)
    INTO recent_pair
    FROM public.qf_job_watch
    WHERE worker_id = b.worker_id
      AND customer_id = b.user_id
      AND event_type = 'price_increase_rejected'
      AND created_at >= now() - INTERVAL '30 days';

    IF recent_pair >= 2 THEN
        flags := array_append(
            flags,
            'repeated_worker_customer_pair'
        );
    END IF;


        IF b.qf_pricing_version = 2 THEN

            decision := CASE
                WHEN cardinality(flags) > 0 THEN
                    'pending_review'
                ELSE
                    'not_applicable'
            END;

            compensation := 0;

        ELSIF cardinality(flags) > 0 THEN

        decision := 'pending_review';
        compensation := 0;
    ELSE
        decision := 'eligible';
        compensation := 50;
    END IF;

    INSERT INTO public.qf_job_watch (
        booking_id,
        customer_id,
        worker_id,
        event_type,
        original_price,
        revised_price,
        price_increase,
        customer_reason,
        worker_reason,
        evidence_path,
        risk_flags,
        compensation_status,
        compensation_amount
    )
    VALUES (
        b.id,
        b.user_id,
        b.worker_id,
        'price_increase_rejected',
        (r->>'old_price')::integer,
        (r->>'new_price')::integer,
        GREATEST(
            0,
            (r->>'new_base')::integer
                - (r->>'old_base')::integer
        ),
        TRIM(p_reason),
        r->>'reason',
        r->>'evidence_path',
        flags,
        decision,
        compensation
    );

    r := (r - 'customer_reason')
        || jsonb_build_object(
            'state', 'declined',
            'resolved_at', now(),
            'visit_charge', compensation,
            'compensation_status', decision
        );

    old_flag := current_setting(
        'quickfix.trusted_write', true
    );

    PERFORM set_config(
        'quickfix.trusted_write', 'true', true
    );

    UPDATE public.bookings
    SET workload_revision = r,
        status = 'Cancelled'
    WHERE id = b.id;

    PERFORM set_config(
        'quickfix.trusted_write',
        COALESCE(old_flag, ''),
        true
    );

    -- Restore redeemed QuickCoins only once.

    IF COALESCE(b.coins_redeemed, 0) > 0 THEN

        UPDATE public.users
        SET quickcoins_balance =
                quickcoins_balance + b.coins_redeemed,
            quickcoins_redeemed =
                quickcoins_redeemed - b.coins_redeemed
        WHERE id = b.user_id;

    END IF;

    RETURN r;
END;
$function$;

CREATE OR REPLACE FUNCTION public.qf_final_price_ready(b bookings)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
AS $function$
    SELECT
        COALESCE(b.workload_revision->>'state', '') <> 'pending'
        AND (
            b.pass_used IS TRUE
            OR b.pass_id IS NOT NULL
            OR b.payment_method IS NULL
            OR b.payment_method NOT IN ('cash', 'gpay')
            OR b.worker_share_snapshot IS NULL
            OR b.workload_multiplier_snapshot IS NULL
            OR b.payment_method = 'cash'
            OR (
                b.payment_method = 'gpay'
                AND (
                    b.price = 0
                    OR b.qf_paid_at IS NOT NULL
                )
            )
        );
$function$;

CREATE OR REPLACE FUNCTION public.qf_guard_pricing_snapshot()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
    IF NEW.qf_pricing_version IS DISTINCT FROM OLD.qf_pricing_version
       OR NEW.qf_visit_fee_snapshot
          IS DISTINCT FROM OLD.qf_visit_fee_snapshot
    THEN
        RAISE EXCEPTION 'Booking pricing snapshot cannot change';
    END IF;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.qf_guard_workload_revision()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
    IF TG_OP = 'INSERT' THEN
        NEW.workload_revision := NULL;

        NEW.workload_multiplier_snapshot :=
            CASE
                WHEN NEW.qf_pricing_version = 2 THEN 1
                WHEN NEW.is_emergency IS TRUE
                    THEN public.get_setting_num(
                        'emergency_multiplier', 1.5
                    )
                ELSE 1
            END;

        RETURN NEW;
    END IF;

    IF NEW.workload_multiplier_snapshot
       IS DISTINCT FROM OLD.workload_multiplier_snapshot
    THEN
        RAISE EXCEPTION 'Booking multiplier snapshot cannot change';
    END IF;

    IF NEW.workload_revision
       IS DISTINCT FROM OLD.workload_revision
       AND current_user <> 'postgres'
    THEN
        RAISE EXCEPTION
            'Price adjustments require an authorized backend operation';
    END IF;

    IF NEW.status = 'Completed'
       AND OLD.status IS DISTINCT FROM 'Completed'
    THEN
        IF OLD.workload_revision->>'state' = 'pending' THEN
            RAISE EXCEPTION
                'Customer approval of the price increase is pending';
        END IF;

        IF NOT public.is_admin()
           AND NOT public.qf_final_price_ready(NEW)
        THEN
            RAISE EXCEPTION
                'Complete the required payment before completing the booking';
        END IF;
    END IF;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.qf_loyalty_cap(p_base_price integer, p_is_emergency boolean, p_quickcoins_discount integer)
 RETURNS integer
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
    WITH amounts AS (
        SELECT
            GREATEST(
                0,
                COALESCE(p_base_price, 0) - 100
            ) AS service_amount,

            CASE
                WHEN p_is_emergency IS TRUE THEN 80
                ELSE 85
            END AS worker_visit_earning
    )
    SELECT CASE

        WHEN service_amount = 0 THEN 0

        ELSE GREATEST(
            0,
            service_amount
            - (
                public.qf_progressive_earning(
                    service_amount,
                    COALESCE(p_is_emergency, false),
                    100,
                    0.85,
                    0.80,
                    0
                )
                - worker_visit_earning
            )
            - GREATEST(
                0,
                COALESCE(p_quickcoins_discount, 0)
            )
        )

    END
    FROM amounts;
$function$;

CREATE OR REPLACE FUNCTION public.qf_loyalty_cap_for_version(p_base integer, p_is_emergency boolean, p_coins_discount integer, p_version integer)
 RETURNS integer
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
    SELECT CASE
        WHEN p_version = 2 THEN GREATEST(
            0,
            p_base
            - public.qf_net_from_gross_v2(
                p_base,
                p_is_emergency
            )
            - GREATEST(COALESCE(p_coins_discount, 0), 0)
        )
        ELSE public.qf_loyalty_cap(
            p_base,
            p_is_emergency,
            p_coins_discount
        )
    END;
$function$;

CREATE OR REPLACE FUNCTION public.qf_loyalty_countable(p_booking bookings)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
    SELECT COALESCE(
        (p_booking).status = 'Completed'
        AND (p_booking).completed_at IS NOT NULL
        AND (p_booking).user_id IS NOT NULL
        AND (p_booking).worker_id IS NOT NULL
        AND (
            (p_booking).payment_method = 'cash'

            OR (
                (p_booking).payment_method = 'gpay'
                AND (
                    (p_booking).price = 0
                    OR (p_booking).qf_paid_at IS NOT NULL
                )
            )

            OR (
                (p_booking).payment_method = 'Service Pass'
                AND (
                    (p_booking).pass_used IS TRUE
                    OR (p_booking).pass_id IS NOT NULL
                )
            )
        ),
        false
    );
$function$;

CREATE OR REPLACE FUNCTION public.qf_loyalty_preview(p_quote_id uuid, p_pass_id bigint DEFAULT NULL::bigint, p_coins_redeemed integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
    v_quote public.quotes%ROWTYPE;
    v_request public.service_requests%ROWTYPE;
    v_state jsonb;
    v_base integer;
    v_coins_discount integer;
    v_available integer;
    v_cap integer;
    v_loyalty integer;
    v_total integer;
BEGIN

    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT q.*
    INTO v_quote
    FROM public.quotes q
    JOIN public.service_requests r
        ON r.id = q.request_id
    WHERE q.id = p_quote_id
      AND r.user_id = auth.uid()
      AND r.status = 'open'
      AND r.expires_at > now()
      AND q.status = 'agreed'
      AND q.agreed_amount > 0;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Quotation unavailable for checkout';
    END IF;

    SELECT *
    INTO STRICT v_request
    FROM public.service_requests
    WHERE id = v_quote.request_id;

    v_state := public.qf_loyalty_state(auth.uid());

    v_available := COALESCE(
        (v_state->>'available')::integer,
        0
    );

    v_base := 100 + ROUND(
        v_quote.agreed_amount *
        CASE
            WHEN v_request.is_emergency IS TRUE
            THEN public.get_setting_num('emergency_multiplier', 1.5)
            ELSE 1
        END
    )::integer;

    v_coins_discount := public.quickcoins_redemption_value(
        COALESCE(p_coins_redeemed, 0)
    );

    IF v_coins_discount IS NULL THEN
        RAISE EXCEPTION 'Invalid QuickCoins redemption';
    END IF;

    IF p_pass_id IS NOT NULL THEN

        v_cap := 0;
        v_loyalty := 0;
        v_total := 0;

    ELSE

        v_cap := public.qf_loyalty_cap(
            v_base,
            v_request.is_emergency,
            v_coins_discount
        );

        v_loyalty := LEAST(v_available, v_cap);

        v_total := GREATEST(
            0,
            v_base
            + COALESCE(v_request.preference_fee, 0)
            - v_coins_discount
        );

    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'loyalty_balance', v_available,
        'loyalty_discount', v_loyalty,
        'remaining_balance', v_available - v_loyalty,
        'maximum_discount', v_cap,
        'quickcoins_discount', v_coins_discount,
        'expected_total_before_loyalty', v_total,
        'final_price', GREATEST(0, v_total - v_loyalty)
    );

END;
$function$;

CREATE OR REPLACE FUNCTION public.qf_loyalty_preview_v2(p_quote_id uuid, p_pass_id bigint DEFAULT NULL::bigint, p_coins_redeemed integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
    v_quote public.quotes%ROWTYPE;
    v_request public.service_requests%ROWTYPE;
    v_state jsonb;
    v_base integer;
    v_coins_discount integer;
    v_available integer;
    v_cap integer;
    v_loyalty integer;
    v_total integer;
BEGIN

    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT q.*
    INTO v_quote
    FROM public.quotes q
    JOIN public.service_requests r
        ON r.id = q.request_id
    WHERE q.id = p_quote_id
      AND r.user_id = auth.uid()
      AND r.status = 'open'
      AND r.expires_at > now()
      AND q.status = 'agreed'
      AND q.agreed_amount > 0;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Quotation unavailable for checkout';
    END IF;

    SELECT *
    INTO STRICT v_request
    FROM public.service_requests
    WHERE id = v_quote.request_id;

    v_state := public.qf_loyalty_state(auth.uid());

    v_available := COALESCE(
        (v_state->>'available')::integer,
        0
    );

    v_base := (
            public.qf_quote_pricing_v2(
                v_quote.agreed_amount,
                v_request.is_emergency
            )->>'base_price'
        )::integer;

    v_coins_discount := public.quickcoins_redemption_value(
        COALESCE(p_coins_redeemed, 0)
    );

    IF v_coins_discount IS NULL THEN
        RAISE EXCEPTION 'Invalid QuickCoins redemption';
    END IF;

    IF p_pass_id IS NOT NULL THEN

        v_cap := 0;
        v_loyalty := 0;
        v_total := 0;

    ELSE

        v_cap := public.qf_loyalty_cap_for_version(
            v_base,
            v_request.is_emergency,
            v_coins_discount,
            2
        );

        v_loyalty := LEAST(v_available, v_cap);

        v_total := GREATEST(
            0,
            v_base
            + COALESCE(v_request.preference_fee, 0)
            - v_coins_discount
        );

    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'loyalty_balance', v_available,
        'loyalty_discount', v_loyalty,
        'remaining_balance', v_available - v_loyalty,
        'maximum_discount', v_cap,
        'quickcoins_discount', v_coins_discount,
        'expected_total_before_loyalty', v_total,
        'final_price', GREATEST(0, v_total - v_loyalty)
    ) || public.qf_quote_pricing_v2(
        v_quote.agreed_amount,
        v_request.is_emergency
    ) || jsonb_build_object(
        'total_payable', GREATEST(0, v_total - v_loyalty)
    );

END;
$function$;

CREATE OR REPLACE FUNCTION public.qf_loyalty_reserved_amount(p_status text, p_discount integer)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
    SELECT CASE
        WHEN p_status IN ('Cancelled', 'Rejected') THEN 0
        ELSE GREATEST(0, COALESCE(p_discount, 0))
    END;
$function$;

CREATE OR REPLACE FUNCTION public.qf_loyalty_state(p_user_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
DECLARE
    v_completed integer;
    v_earned integer;
    v_used integer;
    v_reserved integer;
    v_next integer;
BEGIN

    SELECT
        COUNT(*) FILTER (
            WHERE public.qf_loyalty_countable(b)
        )::integer,

        COALESCE(
            SUM(
                public.qf_loyalty_reserved_amount(
                    b.status,
                    b.milestone_discount
                )
            ) FILTER (WHERE b.status = 'Completed'),
            0
        )::integer,

        COALESCE(
            SUM(
                public.qf_loyalty_reserved_amount(
                    b.status,
                    b.milestone_discount
                )
            ) FILTER (
                WHERE b.status IS DISTINCT FROM 'Completed'
            ),
            0
        )::integer

    INTO v_completed, v_used, v_reserved
    FROM public.bookings b
    WHERE b.user_id = p_user_id;

    v_earned := public.qf_loyalty_total_reward(v_completed);

    v_next := CASE
        WHEN v_completed < 5 THEN 5
        WHEN v_completed < 10 THEN 10
        WHEN v_completed < 20 THEN 20
        WHEN v_completed < 30 THEN 30
        ELSE ((v_completed / 10) + 1) * 10
    END;

    RETURN jsonb_build_object(
        'completed_bookings', v_completed,
        'total_earned', v_earned,
        'total_used', v_used,
        'reserved', v_reserved,
        'available', GREATEST(
            0,
            v_earned - v_used - v_reserved
        ),
        'next_milestone', v_next,
        'bookings_remaining', v_next - v_completed,
        'next_reward',
            public.qf_loyalty_total_reward(v_next) - v_earned
    );

END;
$function$;

CREATE OR REPLACE FUNCTION public.qf_loyalty_status()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN

    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    RETURN jsonb_build_object('success', true)
        || public.qf_loyalty_state(auth.uid());

END;
$function$;

CREATE OR REPLACE FUNCTION public.qf_loyalty_total_reward(p_completed integer)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
    SELECT
        CASE WHEN p_completed >= 5 THEN 25 ELSE 0 END
        + CASE WHEN p_completed >= 10 THEN 50 ELSE 0 END
        + CASE WHEN p_completed >= 20 THEN 75 ELSE 0 END
        + CASE WHEN p_completed >= 30 THEN 100 ELSE 0 END
        + GREATEST(
            0,
            (COALESCE(p_completed, 0) - 30) / 10
        ) * 100;
$function$;

CREATE OR REPLACE FUNCTION public.qf_net_from_gross_v2(p_gross integer, p_is_emergency boolean)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
    SELECT public.qf_progressive_earning(
        p_gross,
        p_is_emergency,
        0,
        0.85,
        0.80,
        0
    );
$function$;

CREATE OR REPLACE FUNCTION public.qf_preference_fee(p_category text, p_emergency boolean)
 RETURNS integer
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
    SELECT round(
        (
            CASE lower(trim(p_category))
                WHEN 'househelp' THEN 50
                WHEN 'cleaner' THEN 50
                WHEN 'electrician' THEN 60
                WHEN 'plumber' THEN 60
                WHEN 'carpenter' THEN 60
                WHEN 'painter' THEN 60
                WHEN 'massage & wellness' THEN 60
                WHEN 'locksmith' THEN 70
                WHEN 'appliance repair' THEN 70
                WHEN 'mason' THEN 70
                WHEN 'pest control' THEN 70
                WHEN 'packers & movers' THEN 70
                ELSE NULL
            END
        ) *
        CASE
            WHEN p_emergency
            THEN public.get_setting_num('emergency_multiplier', 1.5)
            ELSE 1
        END
    )::integer;
$function$;

CREATE OR REPLACE FUNCTION public.qf_progressive_earning(p_service_amount numeric, p_is_emergency boolean, p_visit_fee numeric DEFAULT 100, p_normal_share numeric DEFAULT 0.85, p_emergency_share numeric DEFAULT 0.80, p_preference_fee numeric DEFAULT 0)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
    SELECT (
        ROUND(
            CASE WHEN COALESCE(p_is_emergency, false) THEN
                LEAST(GREATEST(p_service_amount, 0), 200) * 0.85
                + LEAST(GREATEST(p_service_amount - 200, 0), 300) * 0.85
                + GREATEST(p_service_amount - 500, 0) * 0.80
                + p_visit_fee * p_emergency_share
            ELSE
                LEAST(GREATEST(p_service_amount, 0), 200) * 0.90
                + LEAST(GREATEST(p_service_amount - 200, 0), 300) * 0.87
                + GREATEST(p_service_amount - 500, 0) * 0.85
                + p_visit_fee * p_normal_share
            END
        ) + ROUND(p_preference_fee * 0.30)
    )::integer;
$function$;

CREATE OR REPLACE FUNCTION public.qf_propose_price_adjustment(p_booking_id text, p_breakdown jsonb, p_reason text, p_evidence_path text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    b public.bookings%ROWTYPE;
    q public.quotes%ROWTYPE;

    clean_breakdown jsonb;
    original_breakdown jsonb;

    amounts jsonb;
    revision jsonb;

    total integer;
    visiting_fee integer;
    old_service integer;
    new_service integer;

    suspicious boolean;
    old_flag text;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    SELECT *
    INTO b
    FROM public.bookings
    WHERE id = p_booking_id
      AND worker_id = auth.uid()
    FOR UPDATE;

    IF NOT FOUND
       OR b.status IS DISTINCT FROM 'Arrived'
       OR b.qf_paid_at IS NOT NULL
    THEN
        RAISE EXCEPTION 'Price adjustment is not available';
    END IF;

    clean_breakdown := public.qf_clean_breakdown(
        p_breakdown
    );

    IF clean_breakdown IS NULL THEN
        RAISE EXCEPTION 'Enter a valid item-wise cost breakdown';
    END IF;

    total :=
        (clean_breakdown->>'labour')::integer
        + (clean_breakdown->>'parts')::integer
        + (clean_breakdown->>'material')::integer
        + (clean_breakdown->>'other')::integer;

    IF total NOT BETWEEN 1 AND 100000 THEN
        RAISE EXCEPTION 'Enter a valid service quotation';
    END IF;

    amounts := public.qf_booking_revision_amounts(
        b,
        total
    );

    visiting_fee := COALESCE(
        b.qf_visit_fee_snapshot,
        ROUND(
            100 * COALESCE(
                b.workload_multiplier_snapshot, 1
            )
        )::integer
    );

    old_service := GREATEST(
        0, b.base_price - visiting_fee
    );

    new_service := GREATEST(
        0,
        (amounts->>'new_base')::integer - visiting_fee
    );


        IF b.qf_pricing_version = 2 THEN
            old_service := b.worker_earning;
            new_service := total;
        END IF;

        suspicious := public.qf_is_suspicious_increase(

        old_service,
        new_service
    );

    IF suspicious
       AND NULLIF(TRIM(p_evidence_path), '') IS NULL
    THEN
        RAISE EXCEPTION
            'A supporting photo is required for this price increase';
    END IF;

    IF p_evidence_path IS NOT NULL THEN

        IF split_part(p_evidence_path, '/', 1)
                IS DISTINCT FROM auth.uid()::text
           OR split_part(p_evidence_path, '/', 2)
                IS DISTINCT FROM b.id
           OR NOT EXISTS (
               SELECT 1
               FROM storage.objects o
               WHERE o.bucket_id = 'qf-price-evidence'
                 AND o.name = p_evidence_path
                 AND o.owner_id = auth.uid()::text
           )
        THEN
            RAISE EXCEPTION
                'Supporting photo is unavailable or unauthorized';
        END IF;

    END IF;

    old_flag := current_setting(
        'quickfix.itemized_adjustment', true
    );

    PERFORM set_config(
        'quickfix.itemized_adjustment',
        'true',
        true
    );

    revision := public.qf_workload_revision(
        p_booking_id,
        'propose',
        NULL,
        total,
        p_reason
    );

    PERFORM set_config(
        'quickfix.itemized_adjustment',
        COALESCE(old_flag, ''),
        true
    );

    SELECT x.*
    INTO q
    FROM public.quotes x
    JOIN public.service_requests s
      ON s.accepted_quote_id = x.id
    WHERE s.booking_id = p_booking_id
    LIMIT 1;

    IF q.breakdown IS NOT NULL
       AND q.amount =
           (q.breakdown->>'labour')::integer
           + (q.breakdown->>'parts')::integer
           + (q.breakdown->>'material')::integer
           + (q.breakdown->>'other')::integer
    THEN
        original_breakdown := q.breakdown;
    END IF;

    revision := revision || jsonb_build_object(
        'breakdown', clean_breakdown,
        'quote_breakdown', original_breakdown,
        'quote_discount',
            CASE
                WHEN original_breakdown IS NULL THEN 0
                ELSE q.amount - COALESCE(
                    q.agreed_amount, q.amount
                )
            END,
        'suspicious_increase', suspicious,
        'evidence_path', p_evidence_path
    );

    UPDATE public.bookings
    SET workload_revision = revision
    WHERE id = b.id;

    RETURN revision;
END;
$function$;

CREATE OR REPLACE FUNCTION public.qf_quote_pricing_v2(p_quote integer, p_is_emergency boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
DECLARE
    v_share1 numeric;
    v_share2 numeric;
    v_share3 numeric;
    v_limit1 numeric;
    v_limit2 numeric;
    v_gross numeric;
    v_base integer;
    v_fee integer;
    v_fee_limit1 integer;
    v_fee_limit2 integer;
    v_platform integer;
    v_convenience integer;
BEGIN
    IF p_quote IS NULL OR p_quote NOT BETWEEN 1 AND 100000 THEN
        RAISE EXCEPTION 'Quotation must be between Rs.1 and Rs.100000';
    END IF;

    IF COALESCE(p_is_emergency, false) THEN
        v_share1 := 0.85;
        v_share2 := 0.85;
        v_share3 := 0.80;
    ELSE
        v_share1 := 0.90;
        v_share2 := 0.87;
        v_share3 := 0.85;
    END IF;

    v_limit1 := 200 * v_share1;
    v_limit2 := v_limit1 + 300 * v_share2;

    v_gross := CASE
        WHEN p_quote <= v_limit1 THEN
            p_quote / v_share1
        WHEN p_quote <= v_limit2 THEN
            200 + (p_quote - v_limit1) / v_share2
        ELSE
            500 + (p_quote - v_limit2) / v_share3
    END;

    v_base := ROUND(v_gross)::integer;
    v_fee := v_base - p_quote;

    v_fee_limit1 := ROUND(
        200 * (1 - v_share1)
    )::integer;

    v_fee_limit2 := ROUND(
        300 * (1 - v_share2)
    )::integer;

    -- QuickFix fee allocation:
    -- First slab: 60% platform / 40% convenience
    -- Second slab: 65% platform / 35% convenience
    -- Third slab: 70% platform / 30% convenience

    v_platform := ROUND(
        LEAST(v_fee, v_fee_limit1) * 0.60

        + LEAST(
            GREATEST(v_fee - v_fee_limit1, 0),
            v_fee_limit2
        ) * 0.65

        + GREATEST(
            v_fee - v_fee_limit1 - v_fee_limit2,
            0
        ) * 0.70
    )::integer;

    v_convenience := v_fee - v_platform;

    RETURN jsonb_build_object(
        'pricing_version', 2,
        'quotation', p_quote,
        'visiting_fee', 0,
        'platform_fee', v_platform,
        'convenience_fee', v_convenience,
        'total_fee', v_fee,
        'base_price', v_base,
        'worker_earning', p_quote,
        'quickfix_earning', v_fee,
        'total_payable', v_base,
        'is_emergency', COALESCE(p_is_emergency, false)
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.qf_workload_amounts(p_base integer, p_price integer, p_preference integer, p_discount integer, p_milestone integer, p_share numeric, p_multiplier numeric, p_extra integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_base integer;
begin
  if p_base is null or p_price is null or p_preference is null or p_discount is null
     or p_milestone is null or p_share is null or p_multiplier is null or p_extra is null
     or p_base < 0 or p_base > 1000000 or p_preference < 0 or p_discount < 0 or p_milestone < 0
     or p_share not between 0 and 1 or p_multiplier not between 1 and 10
     or p_extra not between 1 and 100000
     or p_price <> greatest(0,p_base+p_preference-p_discount-p_milestone) then
    raise exception 'Booking price is not eligible';
  end if;
  v_base := round(p_extra*p_multiplier)::integer
          + round(public.get_setting_num('visit_fee',100)*p_multiplier)::integer;
  return jsonb_build_object('new_base',v_base,
    'new_price',greatest(0,v_base+p_preference-p_discount-p_milestone),
    'new_earning',round(v_base*p_share)::integer+round(p_preference*0.30)::integer);
end;
$function$;

CREATE OR REPLACE FUNCTION public.qf_workload_revision(p_booking_id text, p_action text, p_revision_id uuid DEFAULT NULL::uuid, p_extra integer DEFAULT NULL::integer, p_reason text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    b public.bookings%ROWTYPE;
    r jsonb;
    a jsonb;
    u uuid := auth.uid();
    old_flag text;
BEGIN
    IF u IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    SELECT *
    INTO b
    FROM public.bookings
    WHERE id = p_booking_id
      AND (user_id = u OR worker_id = u)
    FOR UPDATE;

    IF NOT FOUND
       OR b.status IS DISTINCT FROM 'Arrived'
    THEN
        RAISE EXCEPTION 'Booking unavailable for price adjustment';
    END IF;

    -- Prevent adjustments after payment.

    IF b.qf_paid_at IS NOT NULL THEN
        RAISE EXCEPTION
            'The booking price cannot change after payment';
    END IF;

    -- Worker submits a new complete service quotation.

    IF p_action = 'propose' THEN

        IF u IS DISTINCT FROM b.worker_id
           OR COALESCE(b.workload_revision->>'state', '')
              IN ('pending', 'approved')
           OR b.pass_used IS TRUE
           OR b.pass_id IS NOT NULL
           OR b.payment_method IS NULL
           OR b.payment_method NOT IN ('cash', 'gpay')
           OR b.worker_share_snapshot IS NULL
           OR b.workload_multiplier_snapshot IS NULL
           OR b.worker_earning IS DISTINCT FROM
              public.qf_booking_earning(b, b.base_price)
           OR p_reason IS NULL
           OR CHAR_LENGTH(TRIM(p_reason)) NOT BETWEEN 10 AND 500
           OR current_setting(
               'quickfix.itemized_adjustment', true
           ) IS DISTINCT FROM 'true'
           OR NOT EXISTS (
               SELECT 1
               FROM public.workers w
               WHERE w.id = u
                 AND w.verification_status = 'approved'
                 AND (
                     w.banned_until IS NULL
                     OR w.banned_until <= now()
                 )
           )
        THEN
            RAISE EXCEPTION
                'This booking cannot receive a price adjustment';
        END IF;

        a := public.qf_booking_revision_amounts(
            b,
            p_extra
        );

        r := a || jsonb_build_object(
            'id', gen_random_uuid(),
            'state', 'pending',
            'reason', TRIM(p_reason),
            'extra', p_extra,
            'old_base', b.base_price,
            'old_price', b.price,
            'old_earning', b.worker_earning,
            'created_at', now(),
            'adjustment_type',
                CASE
                    WHEN (a->>'new_base')::integer < b.base_price
                        THEN 'reduction'
                    WHEN (a->>'new_base')::integer > b.base_price
                        THEN 'increase'
                    ELSE 'unchanged'
                END
        );

        -- PRICE REDUCTION:
        -- Automatically approve without customer approval.

        IF (a->>'new_base')::integer <= b.base_price THEN

            r := r || jsonb_build_object(
                'state', 'approved',
                'automatic_approval', true,
                'resolved_at', now(),
                'payment_method', b.payment_method,
                'payment_mode',
                    CASE
                        WHEN b.payment_method = 'gpay'
                            THEN 'simulated'
                        ELSE 'cash'
                    END
            );

            old_flag := current_setting(
                'quickfix.trusted_write', true
            );

            PERFORM set_config(
                'quickfix.trusted_write',
                'true',
                true
            );

            UPDATE public.bookings
            SET workload_revision = r,
                base_price = (a->>'new_base')::integer,
                price = (a->>'new_price')::integer,
                worker_earning = (a->>'new_earning')::integer
            WHERE id = b.id;

            PERFORM set_config(
                'quickfix.trusted_write',
                COALESCE(old_flag, ''),
                true
            );

            RETURN r;
        END IF;

        -- PRICE INCREASE:
        -- Keep the existing booking amount until approval.

        UPDATE public.bookings
        SET workload_revision = r
        WHERE id = b.id;

        RETURN r;
    END IF;

    r := b.workload_revision;

    IF r IS NULL
       OR r->>'state' IS DISTINCT FROM 'pending'
       OR p_revision_id IS NULL
       OR r->>'id' IS DISTINCT FROM p_revision_id::text
    THEN
        RAISE EXCEPTION 'Price adjustment is no longer pending';
    END IF;

    -- Worker withdraws an unanswered increase.

    IF p_action = 'withdraw'
       AND u = b.worker_id
    THEN

        r := r || jsonb_build_object(
            'state', 'withdrawn',
            'resolved_at', now()
        );

        UPDATE public.bookings
        SET workload_revision = r
        WHERE id = b.id;

        RETURN r;

    -- Customer rejects the increase:
    -- automatically cancel the entire booking.


ELSIF p_action = 'decline'
          AND u = b.user_id
    THEN

        RETURN public.qf_decline_price_adjustment(
            p_booking_id,
            p_revision_id,
            p_reason
        );

    ELSIF p_action = 'approve'
          AND u = b.user_id
    THEN

        IF b.pass_used IS TRUE
           OR b.pass_id IS NOT NULL
           OR b.payment_method IS NULL
           OR b.payment_method NOT IN ('cash', 'gpay')
           OR b.base_price IS DISTINCT FROM
              (r->>'old_base')::integer
           OR b.price IS DISTINCT FROM
              (r->>'old_price')::integer
           OR b.worker_earning IS DISTINCT FROM
              (r->>'old_earning')::integer
        THEN
            RAISE EXCEPTION 'Booking price has changed';
        END IF;

        a := public.qf_booking_revision_amounts(
            b,
            (r->>'extra')::integer
        );

        IF (a->>'new_base')::integer
               IS DISTINCT FROM (r->>'new_base')::integer
           OR (a->>'new_price')::integer
               IS DISTINCT FROM (r->>'new_price')::integer
           OR (a->>'new_earning')::integer
               IS DISTINCT FROM (r->>'new_earning')::integer
        THEN
            RAISE EXCEPTION 'Price adjustment amounts have changed';
        END IF;

        r := r || jsonb_build_object(
            'state', 'approved',
            'automatic_approval', false,
            'resolved_at', now(),
            'payment_method', b.payment_method,
            'payment_mode',
                CASE
                    WHEN b.payment_method = 'gpay'
                        THEN 'simulated'
                    ELSE 'cash'
                END
        );

        old_flag := current_setting(
            'quickfix.workload_approval',
            true
        );

        PERFORM set_config(
            'quickfix.workload_approval',
            'true',
            true
        );

        UPDATE public.bookings
        SET workload_revision = r,
            base_price = (a->>'new_base')::integer,
            price = (a->>'new_price')::integer,
            worker_earning = (a->>'new_earning')::integer
        WHERE id = b.id;

        PERFORM set_config(
            'quickfix.workload_approval',
            COALESCE(old_flag, ''),
            true
        );

        RETURN r;

    ELSE
        RAISE EXCEPTION 'Unauthorized price adjustment action';
    END IF;
END;
$function$;

ALTER FUNCTION public.cancel_booking_by_customer(p_booking_id text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.cancel_booking_by_customer(p_booking_id text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.cancel_booking_by_customer(p_booking_id text) TO postgres;
GRANT EXECUTE ON FUNCTION public.cancel_booking_by_customer(p_booking_id text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_booking_by_customer(p_booking_id text) TO service_role;
ALTER FUNCTION public.confirm_quote_booking(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.confirm_quote_booking(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.confirm_quote_booking(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer) TO postgres;
GRANT EXECUTE ON FUNCTION public.confirm_quote_booking(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer) TO service_role;
ALTER FUNCTION public.create_booking(p_id text, p_worker_id uuid, p_worker_role text, p_worker_emoji text, p_item_name text, p_is_emergency boolean, p_is_advance boolean, p_date text, p_time text, p_address text, p_notes text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_payment_method text, p_pass_id bigint, p_price integer, p_base_price integer, p_coins_redeemed integer, p_quantity integer, p_job_size text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.create_booking(p_id text, p_worker_id uuid, p_worker_role text, p_worker_emoji text, p_item_name text, p_is_emergency boolean, p_is_advance boolean, p_date text, p_time text, p_address text, p_notes text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_payment_method text, p_pass_id bigint, p_price integer, p_base_price integer, p_coins_redeemed integer, p_quantity integer, p_job_size text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_booking(p_id text, p_worker_id uuid, p_worker_role text, p_worker_emoji text, p_item_name text, p_is_emergency boolean, p_is_advance boolean, p_date text, p_time text, p_address text, p_notes text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_payment_method text, p_pass_id bigint, p_price integer, p_base_price integer, p_coins_redeemed integer, p_quantity integer, p_job_size text) TO postgres;
GRANT EXECUTE ON FUNCTION public.create_booking(p_id text, p_worker_id uuid, p_worker_role text, p_worker_emoji text, p_item_name text, p_is_emergency boolean, p_is_advance boolean, p_date text, p_time text, p_address text, p_notes text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_payment_method text, p_pass_id bigint, p_price integer, p_base_price integer, p_coins_redeemed integer, p_quantity integer, p_job_size text) TO service_role;
ALTER FUNCTION public.enforce_booking_insert_integrity() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.enforce_booking_insert_integrity() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.enforce_booking_insert_integrity() TO postgres;
GRANT EXECUTE ON FUNCTION public.enforce_booking_insert_integrity() TO service_role;
ALTER FUNCTION public.enforce_booking_insert_via_rpc() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.enforce_booking_insert_via_rpc() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.enforce_booking_insert_via_rpc() TO postgres;
GRANT EXECUTE ON FUNCTION public.enforce_booking_insert_via_rpc() TO service_role;
ALTER FUNCTION public.expected_base_price(p_skill text, p_service text, p_qty integer, p_emergency boolean, p_size text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.expected_base_price(p_skill text, p_service text, p_qty integer, p_emergency boolean, p_size text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.expected_base_price(p_skill text, p_service text, p_qty integer, p_emergency boolean, p_size text) TO postgres;
GRANT EXECUTE ON FUNCTION public.expected_base_price(p_skill text, p_service text, p_qty integer, p_emergency boolean, p_size text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.expected_base_price(p_skill text, p_service text, p_qty integer, p_emergency boolean, p_size text) TO service_role;
ALTER FUNCTION public.qf_apply_loyalty_revision() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_apply_loyalty_revision() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_apply_loyalty_revision() TO postgres;
GRANT EXECUTE ON FUNCTION public.qf_apply_loyalty_revision() TO service_role;
ALTER FUNCTION public.qf_booking_earning(p_booking bookings, p_new_base integer) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_booking_earning(p_booking bookings, p_new_base integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_booking_earning(p_booking bookings, p_new_base integer) TO postgres;
GRANT EXECUTE ON FUNCTION public.qf_booking_earning(p_booking bookings, p_new_base integer) TO service_role;
ALTER FUNCTION public.qf_booking_revision_amounts(p_booking bookings, p_new_quote integer) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_booking_revision_amounts(p_booking bookings, p_new_quote integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_booking_revision_amounts(p_booking bookings, p_new_quote integer) TO postgres;
GRANT EXECUTE ON FUNCTION public.qf_booking_revision_amounts(p_booking bookings, p_new_quote integer) TO service_role;
ALTER FUNCTION public.qf_confirm_quote_booking_loyalty(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer, p_expected_loyalty integer) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_confirm_quote_booking_loyalty(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer, p_expected_loyalty integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_confirm_quote_booking_loyalty(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer, p_expected_loyalty integer) TO postgres;
GRANT EXECUTE ON FUNCTION public.qf_confirm_quote_booking_loyalty(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer, p_expected_loyalty integer) TO service_role;
ALTER FUNCTION public.qf_confirm_quote_booking_loyalty_v2(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer, p_expected_loyalty integer) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_confirm_quote_booking_loyalty_v2(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer, p_expected_loyalty integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_confirm_quote_booking_loyalty_v2(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer, p_expected_loyalty integer) TO postgres;
GRANT EXECUTE ON FUNCTION public.qf_confirm_quote_booking_loyalty_v2(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer, p_expected_loyalty integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.qf_confirm_quote_booking_loyalty_v2(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer, p_expected_loyalty integer) TO authenticated;
ALTER FUNCTION public.qf_confirm_quote_booking_v2_internal(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_confirm_quote_booking_v2_internal(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_confirm_quote_booking_v2_internal(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer) TO postgres;
GRANT EXECUTE ON FUNCTION public.qf_confirm_quote_booking_v2_internal(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer) TO service_role;
ALTER FUNCTION public.qf_confirm_visit_charge(p_booking_id text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_confirm_visit_charge(p_booking_id text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_confirm_visit_charge(p_booking_id text) TO postgres;
GRANT EXECUTE ON FUNCTION public.qf_confirm_visit_charge(p_booking_id text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.qf_confirm_visit_charge(p_booking_id text) TO service_role;
ALTER FUNCTION public.qf_decline_price_adjustment(p_booking_id text, p_revision_id uuid, p_reason text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_decline_price_adjustment(p_booking_id text, p_revision_id uuid, p_reason text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_decline_price_adjustment(p_booking_id text, p_revision_id uuid, p_reason text) TO postgres;
GRANT EXECUTE ON FUNCTION public.qf_decline_price_adjustment(p_booking_id text, p_revision_id uuid, p_reason text) TO service_role;
ALTER FUNCTION public.qf_final_price_ready(b bookings) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_final_price_ready(b bookings) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_final_price_ready(b bookings) TO postgres;
GRANT EXECUTE ON FUNCTION public.qf_final_price_ready(b bookings) TO service_role;
ALTER FUNCTION public.qf_guard_pricing_snapshot() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_guard_pricing_snapshot() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_guard_pricing_snapshot() TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.qf_guard_pricing_snapshot() TO postgres;
GRANT EXECUTE ON FUNCTION public.qf_guard_pricing_snapshot() TO anon;
GRANT EXECUTE ON FUNCTION public.qf_guard_pricing_snapshot() TO authenticated;
GRANT EXECUTE ON FUNCTION public.qf_guard_pricing_snapshot() TO service_role;
ALTER FUNCTION public.qf_guard_workload_revision() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_guard_workload_revision() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_guard_workload_revision() TO postgres;
ALTER FUNCTION public.qf_loyalty_cap(p_base_price integer, p_is_emergency boolean, p_quickcoins_discount integer) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_loyalty_cap(p_base_price integer, p_is_emergency boolean, p_quickcoins_discount integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_loyalty_cap(p_base_price integer, p_is_emergency boolean, p_quickcoins_discount integer) TO postgres;
GRANT EXECUTE ON FUNCTION public.qf_loyalty_cap(p_base_price integer, p_is_emergency boolean, p_quickcoins_discount integer) TO service_role;
ALTER FUNCTION public.qf_loyalty_cap_for_version(p_base integer, p_is_emergency boolean, p_coins_discount integer, p_version integer) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_loyalty_cap_for_version(p_base integer, p_is_emergency boolean, p_coins_discount integer, p_version integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_loyalty_cap_for_version(p_base integer, p_is_emergency boolean, p_coins_discount integer, p_version integer) TO postgres;
GRANT EXECUTE ON FUNCTION public.qf_loyalty_cap_for_version(p_base integer, p_is_emergency boolean, p_coins_discount integer, p_version integer) TO service_role;
ALTER FUNCTION public.qf_loyalty_countable(p_booking bookings) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_loyalty_countable(p_booking bookings) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_loyalty_countable(p_booking bookings) TO postgres;
GRANT EXECUTE ON FUNCTION public.qf_loyalty_countable(p_booking bookings) TO service_role;
ALTER FUNCTION public.qf_loyalty_preview(p_quote_id uuid, p_pass_id bigint, p_coins_redeemed integer) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_loyalty_preview(p_quote_id uuid, p_pass_id bigint, p_coins_redeemed integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_loyalty_preview(p_quote_id uuid, p_pass_id bigint, p_coins_redeemed integer) TO postgres;
GRANT EXECUTE ON FUNCTION public.qf_loyalty_preview(p_quote_id uuid, p_pass_id bigint, p_coins_redeemed integer) TO service_role;
ALTER FUNCTION public.qf_loyalty_preview_v2(p_quote_id uuid, p_pass_id bigint, p_coins_redeemed integer) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_loyalty_preview_v2(p_quote_id uuid, p_pass_id bigint, p_coins_redeemed integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_loyalty_preview_v2(p_quote_id uuid, p_pass_id bigint, p_coins_redeemed integer) TO postgres;
GRANT EXECUTE ON FUNCTION public.qf_loyalty_preview_v2(p_quote_id uuid, p_pass_id bigint, p_coins_redeemed integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.qf_loyalty_preview_v2(p_quote_id uuid, p_pass_id bigint, p_coins_redeemed integer) TO authenticated;
ALTER FUNCTION public.qf_loyalty_reserved_amount(p_status text, p_discount integer) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_loyalty_reserved_amount(p_status text, p_discount integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_loyalty_reserved_amount(p_status text, p_discount integer) TO postgres;
GRANT EXECUTE ON FUNCTION public.qf_loyalty_reserved_amount(p_status text, p_discount integer) TO service_role;
ALTER FUNCTION public.qf_loyalty_state(p_user_id uuid) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_loyalty_state(p_user_id uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_loyalty_state(p_user_id uuid) TO postgres;
GRANT EXECUTE ON FUNCTION public.qf_loyalty_state(p_user_id uuid) TO service_role;
ALTER FUNCTION public.qf_loyalty_status() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_loyalty_status() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_loyalty_status() TO postgres;
GRANT EXECUTE ON FUNCTION public.qf_loyalty_status() TO service_role;
GRANT EXECUTE ON FUNCTION public.qf_loyalty_status() TO authenticated;
ALTER FUNCTION public.qf_loyalty_total_reward(p_completed integer) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_loyalty_total_reward(p_completed integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_loyalty_total_reward(p_completed integer) TO postgres;
GRANT EXECUTE ON FUNCTION public.qf_loyalty_total_reward(p_completed integer) TO service_role;
ALTER FUNCTION public.qf_net_from_gross_v2(p_gross integer, p_is_emergency boolean) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_net_from_gross_v2(p_gross integer, p_is_emergency boolean) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_net_from_gross_v2(p_gross integer, p_is_emergency boolean) TO postgres;
GRANT EXECUTE ON FUNCTION public.qf_net_from_gross_v2(p_gross integer, p_is_emergency boolean) TO service_role;
ALTER FUNCTION public.qf_preference_fee(p_category text, p_emergency boolean) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_preference_fee(p_category text, p_emergency boolean) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_preference_fee(p_category text, p_emergency boolean) TO postgres;
GRANT EXECUTE ON FUNCTION public.qf_preference_fee(p_category text, p_emergency boolean) TO service_role;
ALTER FUNCTION public.qf_progressive_earning(p_service_amount numeric, p_is_emergency boolean, p_visit_fee numeric, p_normal_share numeric, p_emergency_share numeric, p_preference_fee numeric) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_progressive_earning(p_service_amount numeric, p_is_emergency boolean, p_visit_fee numeric, p_normal_share numeric, p_emergency_share numeric, p_preference_fee numeric) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_progressive_earning(p_service_amount numeric, p_is_emergency boolean, p_visit_fee numeric, p_normal_share numeric, p_emergency_share numeric, p_preference_fee numeric) TO postgres;
GRANT EXECUTE ON FUNCTION public.qf_progressive_earning(p_service_amount numeric, p_is_emergency boolean, p_visit_fee numeric, p_normal_share numeric, p_emergency_share numeric, p_preference_fee numeric) TO service_role;
ALTER FUNCTION public.qf_propose_price_adjustment(p_booking_id text, p_breakdown jsonb, p_reason text, p_evidence_path text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_propose_price_adjustment(p_booking_id text, p_breakdown jsonb, p_reason text, p_evidence_path text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_propose_price_adjustment(p_booking_id text, p_breakdown jsonb, p_reason text, p_evidence_path text) TO postgres;
GRANT EXECUTE ON FUNCTION public.qf_propose_price_adjustment(p_booking_id text, p_breakdown jsonb, p_reason text, p_evidence_path text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.qf_propose_price_adjustment(p_booking_id text, p_breakdown jsonb, p_reason text, p_evidence_path text) TO service_role;
ALTER FUNCTION public.qf_quote_pricing_v2(p_quote integer, p_is_emergency boolean) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_quote_pricing_v2(p_quote integer, p_is_emergency boolean) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_quote_pricing_v2(p_quote integer, p_is_emergency boolean) TO postgres;
GRANT EXECUTE ON FUNCTION public.qf_quote_pricing_v2(p_quote integer, p_is_emergency boolean) TO service_role;
GRANT EXECUTE ON FUNCTION public.qf_quote_pricing_v2(p_quote integer, p_is_emergency boolean) TO authenticated;
ALTER FUNCTION public.qf_workload_amounts(p_base integer, p_price integer, p_preference integer, p_discount integer, p_milestone integer, p_share numeric, p_multiplier numeric, p_extra integer) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_workload_amounts(p_base integer, p_price integer, p_preference integer, p_discount integer, p_milestone integer, p_share numeric, p_multiplier numeric, p_extra integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_workload_amounts(p_base integer, p_price integer, p_preference integer, p_discount integer, p_milestone integer, p_share numeric, p_multiplier numeric, p_extra integer) TO postgres;
ALTER FUNCTION public.qf_workload_revision(p_booking_id text, p_action text, p_revision_id uuid, p_extra integer, p_reason text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_workload_revision(p_booking_id text, p_action text, p_revision_id uuid, p_extra integer, p_reason text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_workload_revision(p_booking_id text, p_action text, p_revision_id uuid, p_extra integer, p_reason text) TO postgres;
GRANT EXECUTE ON FUNCTION public.qf_workload_revision(p_booking_id text, p_action text, p_revision_id uuid, p_extra integer, p_reason text) TO authenticated;
COMMIT;
