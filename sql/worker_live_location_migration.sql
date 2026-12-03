BEGIN;

DO $migration$
DECLARE
    v_function record;
    v_definition text;
    v_alias text;
    v_freshness text;
    v_count integer;
    v_processed integer := 0;
BEGIN
    FOR v_function IN
        SELECT
            p.oid,
            p.proname,
            pg_get_functiondef(p.oid) AS definition,
            targets.expected_refs,
            targets.worker_alias,
            targets.expected_freshness
        FROM pg_proc p
        JOIN pg_namespace n
            ON n.oid = p.pronamespace
        JOIN (
            VALUES
                ('accept_booking', 4, 'v_worker', 1),
                ('confirm_quote_booking', 4, 'v_w', 1),
                ('get_available_jobs', 2, 'v_worker', 1),
                ('get_customer_area_worker_distances', 4, 'w', 1),
                ('get_customer_quote_distances', 4, 'w', 1),
                ('get_customer_quote_route_points', 4, 'w', 1),
                ('get_private_quote_route_points', 4, 'w', 1),
                ('get_worker_requests', 8, 'w', 2),
                ('submit_quote', 4, 'v_worker', 1),
                ('worker_can_see_request', 4, 'w', 1),
                ('worker_respond_quote', 4, 'w', 1)
        ) AS targets(
            function_name,
            expected_refs,
            worker_alias,
            expected_freshness
        )
            ON p.proname = targets.function_name
        WHERE n.nspname = 'public'
          AND p.prokind = 'f'
        ORDER BY p.proname
    LOOP
        v_definition := v_function.definition;
        v_alias := v_function.worker_alias;

        -- Verify the original coordinate reference count.

        SELECT count(*)
        INTO v_count
        FROM regexp_matches(
            v_definition,
            '\m(v_worker|v_w|w)\.(lat|lng)\M',
            'g'
        );

        IF v_count <> v_function.expected_refs THEN
            RAISE EXCEPTION
                'Unexpected coordinate references in %: expected %, found %',
                v_function.proname,
                v_function.expected_refs,
                v_count;
        END IF;


        -- Replace registered worker coordinates only.
        -- Customer and area coordinates remain unchanged.

        v_definition := regexp_replace(
            v_definition,
            '\m(v_worker|v_w|w)\.lat\M',
            '\1.current_lat',
            'g'
        );

        v_definition := regexp_replace(
            v_definition,
            '\m(v_worker|v_w|w)\.lng\M',
            '\1.current_lng',
            'g'
        );


        -- Build the worker-specific freshness expression.

        v_freshness := format(
            'public.is_worker_location_fresh(
                %1$s.current_lat,
                %1$s.current_lng,
                %1$s.location_updated_at
            )',
            v_alias
        );


        -- Replace missing-coordinate checks with
        -- missing, invalid or stale GPS checks.

        v_definition := regexp_replace(
            v_definition,
            format(
                '\m%s\.current_lat IS NULL[[:space:]]+OR[[:space:]]+%s\.current_lng IS NULL\M',
                v_alias,
                v_alias
            ),
            'NOT ' || v_freshness,
            'g'
        );


        -- Replace positive coordinate availability checks.

        v_definition := regexp_replace(
            v_definition,
            format(
                '\m%s\.current_lat IS NOT NULL[[:space:]]+AND[[:space:]]+%s\.current_lng IS NOT NULL\M',
                v_alias,
                v_alias
            ),
            v_freshness,
            'g'
        );


        -- Replace coordinate range checks.

        v_definition := regexp_replace(
            v_definition,
            format(
                '\m%s\.current_lat BETWEEN -90 AND 90[[:space:]]+AND[[:space:]]+%s\.current_lng BETWEEN -180 AND 180\M',
                v_alias,
                v_alias
            ),
            v_freshness,
            'g'
        );


        -- get_available_jobs has no existing worker
        -- coordinate availability check.
        -- Add an explicit freshness condition.

        IF v_function.proname = 'get_available_jobs' THEN

            v_definition := replace(
                v_definition,
                'AND _haversine_km(',
                'AND ' || v_freshness ||
                E'\n      AND _haversine_km('
            );

        END IF;


        -- Improve location-related validation messages.

        v_definition := replace(
            v_definition,
            'Required location information is missing',
            'Required location information is missing or outdated'
        );


        -- Verify that the expected freshness checks exist.

        SELECT count(*)
        INTO v_count
        FROM regexp_matches(
            v_definition,
            'public\.is_worker_location_fresh\(',
            'g'
        );

        IF v_count <> v_function.expected_freshness THEN
            RAISE EXCEPTION
                'Unexpected freshness checks in %: expected %, found %',
                v_function.proname,
                v_function.expected_freshness,
                v_count;
        END IF;


        -- Ensure no registered worker coordinates remain.

        IF v_definition ~
            '\m(v_worker|v_w|w)\.(lat|lng)\M'
        THEN
            RAISE EXCEPTION
                'Registered coordinate references remain in %',
                v_function.proname;
        END IF;


        -- Apply the updated function definition.

        EXECUTE v_definition;

        v_processed := v_processed + 1;

        RAISE NOTICE
            'Updated function: %',
            v_function.proname;

    END LOOP;


    -- Ensure every required function was processed.

    IF v_processed <> 11 THEN
        RAISE EXCEPTION
            'Expected 11 functions, processed %',
            v_processed;
    END IF;

    RAISE NOTICE
        'Successfully updated all 11 worker location functions';

END;
$migration$;

COMMIT;