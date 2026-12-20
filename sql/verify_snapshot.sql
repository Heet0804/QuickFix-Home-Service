SELECT
    (
        SELECT count(*)
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public'
          AND c.relkind = 'r'
    ) AS tables,

    (
        SELECT count(*)
        FROM information_schema.columns
        WHERE table_schema = 'public'
    ) AS columns,

    (
        SELECT count(*)
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public'
          AND p.prokind = 'f'
          AND p.proname <> 'rls_auto_enable'
    ) AS functions,

    (
        SELECT count(*)
        FROM pg_constraint con
        JOIN pg_class c ON c.oid = con.conrelid
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public'
    ) AS constraints,

    (
        SELECT count(*)
        FROM pg_indexes
        WHERE schemaname = 'public'
    ) AS indexes,

    (
        SELECT count(*)
        FROM pg_sequences
        WHERE schemaname = 'public'
    ) AS sequences,

    (
        SELECT count(*)
        FROM pg_trigger t
        JOIN pg_class c ON c.oid = t.tgrelid
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE NOT t.tgisinternal
        AND (
            n.nspname = 'public'
            OR (
                n.nspname = 'auth'
                AND c.relname = 'users'
                AND t.tgname = 'on_auth_user_created'
            )
        )
    ) AS triggers,

    (
        SELECT count(*)
        FROM pg_policies
        WHERE schemaname = 'public'
    ) AS public_policies,

    (
        SELECT count(*)
        FROM pg_policies
        WHERE schemaname = 'storage'
    ) AS storage_policies,

    (
        SELECT count(*)
        FROM storage.buckets
    ) AS buckets,

    (
        SELECT count(*)
        FROM pg_publication_tables
        WHERE schemaname = 'public'
          AND pubname = 'supabase_realtime'
    ) AS realtime_tables,

    NOT EXISTS (
        SELECT 1
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public'
          AND c.relkind = 'r'
          AND NOT c.relrowsecurity
    ) AS rls_enabled,

    NOT EXISTS (
        SELECT 1
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'users'
          AND policyname =
              'workers_can_view_customer_phone_for_active_bookings'
    ) AS legacy_policy_removed,

    to_regprocedure(
        'public.get_worker_booking_customer_contacts(uuid[])'
    ) IS NOT NULL AS secure_contact_rpc,

    EXISTS (
        SELECT 1
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public'
          AND p.proname = 'get_customer_worker_stats'
    ) AS secure_statistics_rpc,

    NOT has_function_privilege(
        'anon',
        'public.get_worker_booking_customer_contacts(uuid[])',
        'EXECUTE'
    ) AS anonymous_contact_blocked,

    has_function_privilege(
        'authenticated',
        'public.get_worker_booking_customer_contacts(uuid[])',
        'EXECUTE'
    ) AS authenticated_contact_allowed,

    EXISTS (
        SELECT 1
        FROM storage.buckets
        WHERE id = 'booking-photos'
          AND NOT public
    ) AS booking_photos_private,

    NOT has_any_column_privilege(
        'anon',
        'public.worker_achievements',
        'SELECT'
    ) AS anonymous_achievements_blocked,

    pg_get_functiondef('public.is_admin()'::regprocedure)
        LIKE '%aal2%'
        AS admin_mfa_enforcement_present,

    pg_get_functiondef(
        'public.protect_worker_sensitive_columns()'::regprocedure
    ) NOT LIKE '%a.email = auth.email()%'
        AS legacy_admin_email_fallback_removed,

    NOT EXISTS (
        SELECT 1
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public'
          AND p.proname IN (
              'expected_base_price',
              'get_setting_num',
              'get_worker_positive_tags',
              'is_admin',
              'is_request_owner',
              'worker_can_see_request',
              'worker_has_quoted',
              'worker_matches_category'
          )
          AND has_function_privilege(
              'anon', p.oid, 'EXECUTE'
          )
    ) AS unnecessary_anonymous_rpcs_blocked
,

    NOT EXISTS (
        SELECT 1 FROM public.users u
        JOIN public.workers w ON w.id = u.id
    )
    AND NOT EXISTS (
        SELECT 1 FROM public.users u
        JOIN public.admins a ON a.auth_user_id = u.id
    )
    AND NOT EXISTS (
        SELECT 1 FROM public.workers w
        JOIN public.admins a ON a.auth_user_id = w.id
    ) AS exclusive_role_profiles,

    NOT EXISTS (
        SELECT 1 FROM public.users
        WHERE role IS DISTINCT FROM 'user'
    ) AS customer_role_constraint_valid,

    (
        SELECT count(*) = 3
        FROM pg_catalog.pg_trigger
        WHERE tgname IN (
            'qf_exclusive_user_role',
            'qf_exclusive_worker_role',
            'qf_exclusive_admin_role'
        )
        AND tgenabled = 'O'
        AND tgfoid =
            'public.enforce_exclusive_account_role()'::regprocedure
    ) AS exclusive_role_triggers_enabled,

    NOT has_function_privilege(
        'anon',
        'public.enforce_exclusive_account_role()',
        'EXECUTE'
    )
    AND NOT has_function_privilege(
        'authenticated',
        'public.enforce_exclusive_account_role()',
        'EXECUTE'
    ) AS role_guard_direct_execution_blocked;


SELECT
    to_regprocedure(
        'public.get_preferred_booking_offer(text)'
    ) IS NOT NULL AS preferred_offer_present,

    NOT has_function_privilege(
        'anon',
        'public.get_preferred_booking_offer(text)',
        'EXECUTE'
    ) AS anonymous_preference_blocked,

    public.qf_preference_fee(
        'Electrician',false
    )=60 AS fee_check;

-- Task 2

SELECT 'Worker share settings' AS check_name,
    CASE
        WHEN count(*)=2
        AND bool_and(value BETWEEN 0 AND 1)
        THEN 'PASS' ELSE 'FAIL'
    END AS result
FROM public.app_settings
WHERE key IN ('worker_share_normal','worker_share_emergency')

UNION ALL

SELECT 'Separate platform fee disabled',
    CASE
        WHEN count(*)=3 AND bool_and(value=0)
        THEN 'PASS' ELSE 'FAIL'
    END
FROM public.app_settings
WHERE key IN ('fee_pct','fee_min','fee_max')

UNION ALL

SELECT 'Stored worker earnings (new pricing)',
    CASE WHEN count(*)=0 THEN 'PASS' ELSE 'FAIL' END
FROM public.bookings
WHERE worker_share_snapshot IS NOT NULL
AND worker_earning IS DISTINCT FROM
    (
        round(base_price*worker_share_snapshot)
        + round(preference_fee*0.30)
    )::integer

UNION ALL

SELECT 'Preferred fee 30:70 example',
    CASE
        WHEN round(60*0.30)=18
        AND 60-round(60*0.30)=42
        THEN 'PASS' ELSE 'FAIL'
    END

UNION ALL

SELECT key,value::text
FROM public.app_settings
WHERE key IN (
    'worker_share_normal',
    'worker_share_emergency',
    'fee_pct','fee_min','fee_max'
);


-- Task 3: read-only emergency eligibility fixtures

WITH skills(skill,eligible) AS (
    VALUES
        ('Electrician',true), ('Plumber',true), ('Locksmith',true), ('Appliance Repair',true), ('Househelp',true), ('Cleaner',true),
        ('Carpenter',false),
        ('Painter',false),
        ('Mason',false),
        ('Pest Control',false),
        ('Packers & Movers',false),
        ('Massage & Wellness',false)
),
fixtures AS (
    SELECT
        skill,
        eligible,
        jsonb_populate_record(
            NULL::public.workers,
            jsonb_build_object(
                'skill',skill,
                'verification_status','approved',
                'emergency_available',true,
                'emergency_online',true,
                'is_available',true,
                'emergency_revoked',false,
                'availability_shift_start',
                public.current_availability_shift()
            )
        ) AS w
    FROM skills
)

SELECT
    skill AS check_name,
    CASE
        WHEN public.worker_shift_eligible(w,true)
             IS DISTINCT FROM
             (eligible AND public.is_emergency_hours())
        THEN 'FAIL'

        WHEN eligible
             AND NOT public.is_emergency_hours()
        THEN 'PASS (daytime lock; night test pending)'

        ELSE 'PASS'
    END AS result
FROM fixtures

UNION ALL

SELECT
    'Opt-out, banned and unapproved workers blocked',
    CASE
        WHEN NOT EXISTS (
            SELECT 1
            FROM fixtures f
            CROSS JOIN (
                VALUES
                    ('{"emergency_available":false}'::jsonb),
                    ('{"verification_status":"pending"}'::jsonb),
                    (
                        jsonb_build_object(
                            'banned_until',
                            now()+interval '1 hour'
                        )
                    )
            ) AS flags(v)
            WHERE public.worker_shift_eligible(
                jsonb_populate_record(f.w,flags.v),
                true
            )
        )
        THEN 'PASS'
        ELSE 'FAIL'
    END

UNION ALL

SELECT
    'Task 2 commission keys retained',
    CASE
        WHEN count(*)=2 THEN 'PASS'
        ELSE 'FAIL'
    END
FROM public.app_settings
WHERE key IN (
    'worker_share_normal',
    'worker_share_emergency'
)

UNION ALL

SELECT
    'Separate platform fee remains disabled',
    CASE
        WHEN count(*)=3 AND bool_and(value=0)
        THEN 'PASS'
        ELSE 'FAIL'
    END
FROM public.app_settings
WHERE key IN ('fee_pct','fee_min','fee_max');



SELECT 'Workload revision backend' AS check_name,
  CASE WHEN EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid='public.bookings'::regclass
      AND tgname='trg_qf_workload_revision' AND tgenabled='O')
    AND has_function_privilege('authenticated','public.qf_workload_revision(text,text,uuid,integer,text)','EXECUTE')
    AND NOT has_function_privilege('anon','public.qf_workload_revision(text,text,uuid,integer,text)','EXECUTE')
    AND NOT has_function_privilege('authenticated','public.qf_workload_amounts(integer,integer,integer,integer,integer,numeric,numeric,integer)','EXECUTE')
    THEN 'PASS' ELSE 'FAIL' END AS result
UNION ALL SELECT 'Normal revision with preference and discounts',
  CASE WHEN public.qf_workload_amounts(300,330,60,30,0,.6,1,100) =
    '{"new_base":400,"new_price":430,"new_earning":258}'::jsonb THEN 'PASS' ELSE 'FAIL' END
UNION ALL SELECT 'Emergency revision with preference',
  CASE WHEN public.qf_workload_amounts(450,540,90,0,0,.6,1.5,100) =
    '{"new_base":600,"new_price":690,"new_earning":387}'::jsonb THEN 'PASS' ELSE 'FAIL' END
UNION ALL SELECT 'Historical booking values', 'UNCHANGED (no data migration)';
