-- QuickFix disposable development teardown only. Never run on production.
-- Explicit opt-in in the same session: SET quickfix.allow_dev_teardown = 'yes';
BEGIN;
DO $$ BEGIN IF current_setting('quickfix.allow_dev_teardown', true) IS DISTINCT FROM 'yes' THEN RAISE EXCEPTION 'Development teardown not authorized'; END IF; END $$;
SET LOCAL search_path = public, extensions, pg_catalog;

DROP POLICY IF EXISTS "allow_worker_photos_upload v5d3u8_1" ON storage.objects;
DROP POLICY IF EXISTS "allow_worker_photos_upload v5d3u8_2" ON storage.objects;
DROP POLICY IF EXISTS "allow_worker_photos_upload v5d3u8_0" ON storage.objects;
DROP POLICY IF EXISTS "public_upload_worker_docs" ON storage.objects;
DROP POLICY IF EXISTS "allow_worker_photos_upload 15rstgp_0" ON storage.objects;
DROP POLICY IF EXISTS "allow_worker_photos_upload 15rstgp_1" ON storage.objects;
DROP POLICY IF EXISTS "admins_can_select_worker_documents" ON storage.objects;
DROP POLICY IF EXISTS "anyone_can_view_booking_photos" ON storage.objects;
DROP POLICY IF EXISTS "workers_can_upload_booking_photos" ON storage.objects;
DROP POLICY IF EXISTS "Admins can read their own row" ON public."admins";
DROP POLICY IF EXISTS "app_settings_admin_write" ON public."app_settings";
DROP POLICY IF EXISTS "app_settings_read" ON public."app_settings";
DROP POLICY IF EXISTS "Allow public read areas" ON public."areas";
DROP POLICY IF EXISTS "Customers can update their own bookings" ON public."bookings";
DROP POLICY IF EXISTS "Workers can update assigned bookings" ON public."bookings";
DROP POLICY IF EXISTS "admins_can_select_all_bookings" ON public."bookings";
DROP POLICY IF EXISTS "bookings_update" ON public."bookings";
DROP POLICY IF EXISTS "bookings_user_insert" ON public."bookings";
DROP POLICY IF EXISTS "bookings_user_read" ON public."bookings";
DROP POLICY IF EXISTS "bookings_worker_read" ON public."bookings";
DROP POLICY IF EXISTS "worker update own booking location" ON public."bookings";
DROP POLICY IF EXISTS "Active admins can delete campaigns" ON public."campaigns";
DROP POLICY IF EXISTS "Active admins can insert campaigns" ON public."campaigns";
DROP POLICY IF EXISTS "Active admins can update campaigns" ON public."campaigns";
DROP POLICY IF EXISTS "Active admins can view campaigns" ON public."campaigns";
DROP POLICY IF EXISTS "Admins can delete campaigns" ON public."campaigns";
DROP POLICY IF EXISTS "Admins can insert campaigns" ON public."campaigns";
DROP POLICY IF EXISTS "Admins can update campaigns" ON public."campaigns";
DROP POLICY IF EXISTS "Admins manage campaigns" ON public."campaigns";
DROP POLICY IF EXISTS "Anyone can read active campaigns" ON public."campaigns";
DROP POLICY IF EXISTS "admins_can_select_all_disputes" ON public."disputes";
DROP POLICY IF EXISTS "admins_can_update_disputes" ON public."disputes";
DROP POLICY IF EXISTS "users_can_insert_own_disputes" ON public."disputes";
DROP POLICY IF EXISTS "users_can_select_own_disputes" ON public."disputes";
DROP POLICY IF EXISTS "negotiation_history_read" ON public."quote_negotiation_history";
DROP POLICY IF EXISTS "quotes_read" ON public."quotes";
DROP POLICY IF EXISTS "rt_read" ON public."request_translations";
DROP POLICY IF EXISTS "reviews_insert" ON public."reviews";
DROP POLICY IF EXISTS "reviews_read" ON public."reviews";
DROP POLICY IF EXISTS "reviews_select_own_or_admin" ON public."reviews";
DROP POLICY IF EXISTS "service_catalog_admin_write" ON public."service_catalog";
DROP POLICY IF EXISTS "service_catalog_read" ON public."service_catalog";
DROP POLICY IF EXISTS "sr_read" ON public."service_requests";
DROP POLICY IF EXISTS "Active admins can view all user passes" ON public."user_passes";
DROP POLICY IF EXISTS "Admins read all passes" ON public."user_passes";
DROP POLICY IF EXISTS "Prevent direct inserts - use activate_pass RPC" ON public."user_passes";
DROP POLICY IF EXISTS "Users can update their own passes" ON public."user_passes";
DROP POLICY IF EXISTS "Users can view own passes" ON public."user_passes";
DROP POLICY IF EXISTS "Users can view their own passes" ON public."user_passes";
DROP POLICY IF EXISTS "Active admins can view all users" ON public."users";
DROP POLICY IF EXISTS "Admins read all users" ON public."users";
DROP POLICY IF EXISTS "Users can insert own row" ON public."users";
DROP POLICY IF EXISTS "Users can read own row" ON public."users";
DROP POLICY IF EXISTS "Users can update own row" ON public."users";
DROP POLICY IF EXISTS "admins_can_select_all_users" ON public."users";
DROP POLICY IF EXISTS "workers_can_view_customer_phone_for_active_bookings" ON public."users";
DROP POLICY IF EXISTS "worker_achievements_insert" ON public."worker_achievements";
DROP POLICY IF EXISTS "worker_achievements_select" ON public."worker_achievements";
DROP POLICY IF EXISTS "admins_can_insert_worker_bans" ON public."worker_bans";
DROP POLICY IF EXISTS "admins_can_select_worker_bans" ON public."worker_bans";
DROP POLICY IF EXISTS "admins_can_select_worker_bonuses" ON public."worker_bonuses";
DROP POLICY IF EXISTS "workers_can_select_own_bonuses" ON public."worker_bonuses";
DROP POLICY IF EXISTS "admins_can_update_any_worker" ON public."workers";
DROP POLICY IF EXISTS "admins_can_update_worker_verification" ON public."workers";
DROP POLICY IF EXISTS "workers_own_insert" ON public."workers";
DROP POLICY IF EXISTS "workers_read_own_or_admin" ON public."workers";
DROP POLICY IF EXISTS "workers_update" ON public."workers";
DROP TRIGGER IF EXISTS trg_enforce_booking_insert_integrity ON public.bookings;
DROP TRIGGER IF EXISTS trg_enforce_booking_insert_via_rpc ON public.bookings;
DROP TRIGGER IF EXISTS trg_enforce_booking_update_boundaries ON public.bookings;
DROP TRIGGER IF EXISTS trg_prevent_past_scheduled_date ON public.bookings;
DROP TRIGGER IF EXISTS trg_protect_booking_immutable_fields ON public.bookings;
DROP TRIGGER IF EXISTS trg_zz_store_booking_private_otps ON public.bookings;
DROP TRIGGER IF EXISTS trg_enforce_quote_price_limits ON public.quotes;
DROP TRIGGER IF EXISTS trg_record_quote_negotiation ON public.quotes;
DROP TRIGGER IF EXISTS trg_review_streak ON public.reviews;
DROP TRIGGER IF EXISTS trg_prevent_past_scheduled_date_sr ON public.service_requests;
DROP TRIGGER IF EXISTS trg_prevent_direct_pass_tampering ON public.user_passes;
DROP TRIGGER IF EXISTS trg_prevent_admin_role_on_insert ON public.users;
DROP TRIGGER IF EXISTS trg_prevent_cross_role_phone_users ON public.users;
DROP TRIGGER IF EXISTS trg_prevent_quickcoins_tampering ON public.users;
DROP TRIGGER IF EXISTS trg_prevent_role_self_escalation ON public.users;
DROP TRIGGER IF EXISTS trg_enforce_achievement_catalog ON public.worker_achievements;
DROP TRIGGER IF EXISTS trg_prevent_cross_role_phone_workers ON public.workers;
DROP TRIGGER IF EXISTS trg_prevent_worker_stat_tampering ON public.workers;
DROP TRIGGER IF EXISTS trg_protect_worker_initial_stats ON public.workers;
DROP TRIGGER IF EXISTS trg_protect_worker_sensitive_columns ON public.workers;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS
    public._haversine_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision),
    public.accept_booking(p_booking_id text),
    public.accept_quote(p_quote_id uuid, p_expected_amount integer),
    public.activate_pass(p_campaign_id bigint),
    public.award_quickcoins(p_booking_id text),
    public.can_read_quote_history(p_quote_id uuid),
    public.can_read_request_translation(p_request_id uuid, p_lang text),
    public.cancel_accepted_booking(p_booking_id text),
    public.cancel_booking_by_customer(p_booking_id text),
    public.cancel_request(p_request_id uuid),
    public.check_booking_otp_attempt(p_booking_id text, p_otp_type text, p_correct boolean),
    public.confirm_quote_booking(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer),
    public.consume_pass_visit(p_booking_id text),
    public.counter_quote(p_quote_id uuid, p_offer integer, p_expected_amount integer),
    public.create_booking(p_id text, p_worker_id uuid, p_worker_role text, p_worker_emoji text, p_item_name text, p_is_emergency boolean, p_is_advance boolean, p_date text, p_time text, p_address text, p_notes text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_payment_method text, p_pass_id bigint, p_price integer, p_base_price integer, p_coins_redeemed integer, p_quantity integer, p_job_size text),
    public.customer_decline_quote(p_quote_id uuid),
    public.enforce_achievement_catalog(),
    public.enforce_booking_insert_integrity(),
    public.enforce_booking_insert_via_rpc(),
    public.enforce_booking_update_boundaries(),
    public.enforce_quote_price_limits(),
    public.expected_base_price(p_skill text, p_service text, p_qty integer, p_emergency boolean, p_size text),
    public.get_available_jobs(),
    public.get_customer_area_worker_distances(p_area_id bigint, p_role text, p_emergency_only boolean),
    public.get_customer_quote_distances(),
    public.get_customer_quote_route_points(p_quote_id uuid),
    public.get_customer_requests(),
    public.get_customer_worker_profiles(p_worker_ids uuid[], p_role text, p_available_only boolean),
    public.get_my_booking_otps(),
    public.get_private_quote_route_points(p_quote_id uuid, p_customer_id uuid),
    public.get_setting_num(p_key text, p_default numeric),
    public.get_worker_positive_tags(),
    public.get_worker_requests(),
    public.get_worker_stats(p_worker_id uuid),
    public.get_worker_stats_bulk(p_worker_ids uuid[]),
    public.handle_new_user(),
    public.handle_review_streak(),
    public.is_admin(),
    public.is_request_owner(p_request_id uuid),
    public.normalize_phone(p text),
    public.post_request(p_category text, p_description text, p_date text, p_time text, p_address text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_is_emergency boolean, p_payment_method text),
    public.prevent_admin_role_on_insert(),
    public.prevent_cross_role_phone_reuse(),
    public.prevent_direct_pass_tampering(),
    public.prevent_past_scheduled_date(),
    public.prevent_quickcoins_tampering(),
    public.prevent_role_self_escalation(),
    public.prevent_worker_stat_tampering(),
    public.protect_booking_immutable_fields(),
    public.protect_worker_initial_stats(),
    public.protect_worker_sensitive_columns(),
    public.quickcoins_redemption_value(p_coins integer),
    public.record_quote_negotiation(),
    public.reject_booking(p_booking_id text),
    public.store_booking_private_otps(),
    public.submit_quote(p_request_id uuid, p_amount integer),
    public.verify_arrival_otp(p_booking_id text, p_entered_otp text),
    public.verify_arrival_otp_customer(p_booking_id text, p_entered_otp text),
    public.verify_completion_otp(p_booking_id text, p_entered_otp text),
    public.verify_completion_otp_customer(p_booking_id text, p_entered_otp text),
    public.withdraw_quote(p_quote_id uuid),
    public.worker_can_see_request(p_category text, p_lat double precision, p_lng double precision),
    public.worker_has_quoted(p_request_id uuid),
    public.worker_matches_category(p_category text),
    public.worker_respond_quote(p_quote_id uuid, p_action text, p_expected_offer integer, p_new_amount integer);
DROP TABLE IF EXISTS
    public."admins",
    public."app_settings",
    public."areas",
    public."booking_otp_attempts",
    public."booking_private_otps",
    public."bookings",
    public."campaigns",
    public."disputes",
    public."quote_negotiation_history",
    public."quotes",
    public."request_translations",
    public."reviews",
    public."service_catalog",
    public."service_catalog_old_backup",
    public."service_requests",
    public."user_passes",
    public."users",
    public."worker_achievements",
    public."worker_bans",
    public."worker_bonuses",
    public."workers";
-- Owned sequences are removed with their tables. Storage buckets and files retained.
COMMIT;
