-- QuickFix live application schema reconciliation (2026-12-30 IST)
-- FRESH DISPOSABLE SUPABASE PROJECT ONLY. NEVER RUN ON PRODUCTION.
-- Generated from the user-provided read-only live metadata export.

WITH checks AS (
SELECT 'Public tables' AS test_name, '36' AS expected, (SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m'))::text AS actual
UNION ALL
SELECT 'Public columns' AS test_name, '420' AS expected, (SELECT count(*) FROM information_schema.columns WHERE table_schema='public')::text AS actual
UNION ALL
SELECT 'Public constraints' AS test_name, '193' AS expected, (SELECT count(*) FROM pg_constraint c JOIN pg_class t ON t.oid=c.conrelid JOIN pg_namespace n ON n.oid=t.relnamespace WHERE n.nspname='public')::text AS actual
UNION ALL
SELECT 'Public indexes' AS test_name, '83' AS expected, (SELECT count(*) FROM pg_indexes WHERE schemaname='public')::text AS actual
UNION ALL
SELECT 'Public sequences' AS test_name, '9' AS expected, (SELECT count(*) FROM pg_sequences WHERE schemaname='public')::text AS actual
UNION ALL
SELECT 'Application functions' AS test_name, '183' AS expected, (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.prokind IN ('f','p','w') AND p.proname<>'rls_auto_enable' AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.classid='pg_proc'::regclass AND d.objid=p.oid AND d.deptype='e'))::text AS actual
UNION ALL
SELECT 'Public application triggers' AS test_name, '51' AS expected, (SELECT count(*) FROM pg_trigger g JOIN pg_class c ON c.oid=g.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND NOT g.tgisinternal)::text AS actual
UNION ALL
SELECT 'Public RLS policies' AS test_name, '68' AS expected, (SELECT count(*) FROM pg_policies WHERE schemaname='public')::text AS actual
UNION ALL
SELECT 'Public tables without RLS' AS test_name, '0' AS expected, (SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p') AND NOT c.relrowsecurity)::text AS actual
UNION ALL
SELECT 'Application storage policies' AS test_name, '17' AS expected, (SELECT count(*) FROM pg_policies WHERE schemaname='storage' AND policyname IN ('admins_can_select_worker_documents', 'allow_worker_photos_upload 15rstgp_0', 'allow_worker_photos_upload 15rstgp_1', 'allow_worker_photos_upload v5d3u8_0', 'allow_worker_photos_upload v5d3u8_2', 'anyone_can_view_booking_photos', 'public_upload_worker_docs', 'qf_booking_videos_insert', 'qf_booking_videos_read', 'qf_price_evidence_read', 'qf_price_evidence_upload', 'qf_request_photos_insert', 'qf_request_photos_read', 'qf_request_videos_insert', 'qf_request_videos_read', 'qf_worker_photos_own_read', 'workers_can_upload_booking_photos'))::text AS actual
UNION ALL
SELECT 'Application storage buckets' AS test_name, '7' AS expected, (SELECT count(*) FROM storage.buckets WHERE id IN ('booking-photos', 'booking-videos', 'qf-price-evidence', 'request-photos', 'request-videos', 'worker-documents', 'worker-photos'))::text AS actual
UNION ALL
SELECT 'Private non-profile buckets' AS test_name, '6' AS expected, (SELECT count(*) FROM storage.buckets WHERE id IN ('booking-photos', 'booking-videos', 'qf-price-evidence', 'request-photos', 'request-videos', 'worker-documents') AND NOT public)::text AS actual
UNION ALL
SELECT 'Realtime application tables' AS test_name, '7' AS expected, (SELECT count(*) FROM pg_publication_tables WHERE pubname='supabase_realtime' AND schemaname='public')::text AS actual
UNION ALL
SELECT 'Legacy auth hook' AS test_name, '1' AS expected, (SELECT count(*) FROM pg_trigger t WHERE tgrelid='auth.users'::regclass AND tgname='on_auth_user_created' AND tgenabled IN ('O','A'))::text AS actual
UNION ALL
SELECT 'Setting: emergency_multiplier' AS test_name, '1.5' AS expected, (SELECT trim_scale(value)::text FROM public.app_settings WHERE key='emergency_multiplier')::text AS actual
UNION ALL
SELECT 'Setting: fee_max' AS test_name, '0' AS expected, (SELECT trim_scale(value)::text FROM public.app_settings WHERE key='fee_max')::text AS actual
UNION ALL
SELECT 'Setting: fee_min' AS test_name, '0' AS expected, (SELECT trim_scale(value)::text FROM public.app_settings WHERE key='fee_min')::text AS actual
UNION ALL
SELECT 'Setting: fee_pct' AS test_name, '0' AS expected, (SELECT trim_scale(value)::text FROM public.app_settings WHERE key='fee_pct')::text AS actual
UNION ALL
SELECT 'Setting: size_large_mult' AS test_name, '1.5' AS expected, (SELECT trim_scale(value)::text FROM public.app_settings WHERE key='size_large_mult')::text AS actual
UNION ALL
SELECT 'Setting: size_small_mult' AS test_name, '0.6' AS expected, (SELECT trim_scale(value)::text FROM public.app_settings WHERE key='size_small_mult')::text AS actual
UNION ALL
SELECT 'Setting: visit_fee' AS test_name, '100' AS expected, (SELECT trim_scale(value)::text FROM public.app_settings WHERE key='visit_fee')::text AS actual
UNION ALL
SELECT 'Setting: worker_share' AS test_name, '0.8' AS expected, (SELECT trim_scale(value)::text FROM public.app_settings WHERE key='worker_share')::text AS actual
UNION ALL
SELECT 'Setting: worker_share_emergency' AS test_name, '0.8' AS expected, (SELECT trim_scale(value)::text FROM public.app_settings WHERE key='worker_share_emergency')::text AS actual
UNION ALL
SELECT 'Setting: worker_share_normal' AS test_name, '0.85' AS expected, (SELECT trim_scale(value)::text FROM public.app_settings WHERE key='worker_share_normal')::text AS actual
UNION ALL
SELECT 'Anonymous location trigger blocked' AS test_name, 'false' AS expected, (SELECT has_function_privilege('anon','public.qf_seed_booking_worker_location()','EXECUTE'))::text AS actual
UNION ALL
SELECT 'Authenticated location trigger blocked' AS test_name, 'false' AS expected, (SELECT has_function_privilege('authenticated','public.qf_seed_booking_worker_location()','EXECUTE'))::text AS actual
UNION ALL
SELECT 'Anonymous worker eligibility blocked' AS test_name, 'false' AS expected, (SELECT has_function_privilege('anon','public.worker_shift_eligible(public.workers,boolean)','EXECUTE'))::text AS actual
UNION ALL
SELECT 'Authenticated worker eligibility preserved' AS test_name, 'true' AS expected, (SELECT has_function_privilege('authenticated','public.worker_shift_eligible(public.workers,boolean)','EXECUTE'))::text AS actual
)
SELECT *, CASE WHEN expected=actual THEN 'PASS' ELSE 'FAIL' END AS result FROM checks ORDER BY test_name;

SELECT
  NOT has_function_privilege('authenticated','public.confirm_quote_booking(uuid,integer,text,integer,bigint,integer)','EXECUTE') AS legacy_checkout_blocked,
  has_function_privilege('authenticated','public.qf_confirm_quote_booking_loyalty_v2(uuid,integer,text,integer,bigint,integer,integer)','EXECUTE') AS v2_checkout_available,
  NOT has_function_privilege('anon','public.qf_confirm_quote_booking_loyalty_v2(uuid,integer,text,integer,bigint,integer,integer)','EXECUTE') AS anonymous_v2_blocked;
