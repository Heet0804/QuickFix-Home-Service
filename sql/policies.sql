-- QuickFix B8 synchronized database snapshot
-- FRESH DISPOSABLE SUPABASE PROJECT ONLY
-- NEVER EXECUTE ON THE PRODUCTION DATABASE
BEGIN;
SET LOCAL search_path = public, extensions, pg_catalog;

CREATE POLICY "Admins can read their own row" ON public.admins AS PERMISSIVE FOR SELECT TO authenticated USING ((auth_user_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY app_settings_admin_write ON public.app_settings AS PERMISSIVE FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY app_settings_read ON public.app_settings AS PERMISSIVE FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow public read areas" ON public.areas AS PERMISSIVE FOR SELECT TO PUBLIC USING (true);

CREATE POLICY "Customers can update their own bookings" ON public.bookings AS PERMISSIVE FOR UPDATE TO authenticated USING ((auth.uid() = user_id)) WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Workers can update assigned bookings" ON public.bookings AS PERMISSIVE FOR UPDATE TO authenticated USING ((auth.uid() = worker_id)) WITH CHECK ((auth.uid() = worker_id));

CREATE POLICY admins_can_select_all_bookings ON public.bookings AS PERMISSIVE FOR SELECT TO authenticated USING (( SELECT is_admin() AS is_admin));

CREATE POLICY bookings_update ON public.bookings AS PERMISSIVE FOR UPDATE TO PUBLIC USING (((auth.uid() = user_id) OR (auth.uid() = worker_id)));

CREATE POLICY bookings_user_insert ON public.bookings AS PERMISSIVE FOR INSERT TO PUBLIC WITH CHECK (((auth.uid() = user_id) AND (status = 'Pending'::text) AND (current_setting('quickfix.trusted_write'::text, true) = 'true'::text)));

CREATE POLICY bookings_user_read ON public.bookings AS PERMISSIVE FOR SELECT TO PUBLIC USING ((auth.uid() = user_id));

CREATE POLICY bookings_worker_read ON public.bookings AS PERMISSIVE FOR SELECT TO PUBLIC USING ((auth.uid() = worker_id));

CREATE POLICY "worker update own booking location" ON public.bookings AS PERMISSIVE FOR UPDATE TO PUBLIC USING (((auth.uid())::text = (worker_id)::text));

CREATE POLICY "Active admins can delete campaigns" ON public.campaigns AS PERMISSIVE FOR DELETE TO authenticated USING (( SELECT is_admin() AS is_admin));

CREATE POLICY "Active admins can insert campaigns" ON public.campaigns AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (( SELECT is_admin() AS is_admin));

CREATE POLICY "Active admins can update campaigns" ON public.campaigns AS PERMISSIVE FOR UPDATE TO authenticated USING (( SELECT is_admin() AS is_admin)) WITH CHECK (( SELECT is_admin() AS is_admin));

CREATE POLICY "Active admins can view campaigns" ON public.campaigns AS PERMISSIVE FOR SELECT TO authenticated USING (( SELECT is_admin() AS is_admin));

CREATE POLICY "Admins can delete campaigns" ON public.campaigns AS PERMISSIVE FOR DELETE TO authenticated USING (( SELECT is_admin() AS is_admin));

CREATE POLICY "Admins can insert campaigns" ON public.campaigns AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (( SELECT is_admin() AS is_admin));

CREATE POLICY "Admins can update campaigns" ON public.campaigns AS PERMISSIVE FOR UPDATE TO authenticated USING (( SELECT is_admin() AS is_admin)) WITH CHECK (( SELECT is_admin() AS is_admin));

CREATE POLICY "Admins manage campaigns" ON public.campaigns AS PERMISSIVE FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY "Anyone can read active campaigns" ON public.campaigns AS PERMISSIVE FOR SELECT TO PUBLIC USING ((status = 'active'::text));

CREATE POLICY qf_customers_read_owned_pass_campaigns ON public.campaigns AS PERMISSIVE FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM user_passes up
  WHERE ((up.campaign_id = campaigns.id) AND (up.user_id = auth.uid())))));

CREATE POLICY admins_can_select_all_disputes ON public.disputes AS PERMISSIVE FOR SELECT TO authenticated USING (( SELECT is_admin() AS is_admin));

CREATE POLICY admins_can_update_disputes ON public.disputes AS PERMISSIVE FOR UPDATE TO authenticated USING (( SELECT is_admin() AS is_admin)) WITH CHECK (( SELECT is_admin() AS is_admin));

CREATE POLICY users_can_insert_own_disputes ON public.disputes AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((auth.uid() = user_id) AND (status = 'open'::text) AND (admin_note IS NULL) AND (resolved_at IS NULL) AND (EXISTS ( SELECT 1
   FROM bookings b
  WHERE ((b.id = disputes.booking_id) AND (b.user_id = auth.uid()) AND (NOT (b.worker_id IS DISTINCT FROM disputes.worker_id)))))));

CREATE POLICY users_can_select_own_disputes ON public.disputes AS PERMISSIVE FOR SELECT TO PUBLIC USING ((auth.uid() = user_id));

CREATE POLICY emergency_activity_admin_read ON public.emergency_activity_logs AS PERMISSIVE FOR SELECT TO authenticated USING (is_admin());

CREATE POLICY emergency_disciplinary_admin_read ON public.emergency_disciplinary_records AS PERMISSIVE FOR SELECT TO authenticated USING (is_admin());

CREATE POLICY emergency_disciplinary_worker_read ON public.emergency_disciplinary_records AS PERMISSIVE FOR SELECT TO authenticated USING ((worker_id = auth.uid()));

CREATE POLICY emergency_reinstatement_admin_read ON public.emergency_reinstatement_history AS PERMISSIVE FOR SELECT TO authenticated USING (is_admin());

CREATE POLICY emergency_shift_admin_read ON public.emergency_shift_history AS PERMISSIVE FOR SELECT TO authenticated USING (is_admin());

CREATE POLICY negotiation_history_read ON public.quote_negotiation_history AS PERMISSIVE FOR SELECT TO authenticated USING (can_read_quote_history(quote_id));

CREATE POLICY quotes_read ON public.quotes AS PERMISSIVE FOR SELECT TO authenticated USING (((worker_id = auth.uid()) OR is_request_owner(request_id) OR is_admin()));

CREATE POLICY rt_read ON public.request_translations AS PERMISSIVE FOR SELECT TO authenticated USING (can_read_request_translation(request_id, lang));

CREATE POLICY reviews_insert ON public.reviews AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (false);

CREATE POLICY reviews_read ON public.reviews AS PERMISSIVE FOR SELECT TO authenticated USING (((auth.uid() = user_id) OR (auth.uid() = worker_id) OR is_admin()));

CREATE POLICY reviews_select_own_or_admin ON public.reviews AS PERMISSIVE FOR SELECT TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) OR ( SELECT is_admin() AS is_admin)));

CREATE POLICY service_catalog_admin_write ON public.service_catalog AS PERMISSIVE FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY service_catalog_read ON public.service_catalog AS PERMISSIVE FOR SELECT TO authenticated USING (true);

CREATE POLICY sr_read ON public.service_requests AS PERMISSIVE FOR SELECT TO authenticated USING (((user_id = auth.uid()) OR is_admin()));

CREATE POLICY "Active admins can view all user passes" ON public.user_passes AS PERMISSIVE FOR SELECT TO authenticated USING (( SELECT is_admin() AS is_admin));

CREATE POLICY "Admins read all passes" ON public.user_passes AS PERMISSIVE FOR SELECT TO authenticated USING (is_admin());

CREATE POLICY "Prevent direct inserts - use activate_pass RPC" ON public.user_passes AS PERMISSIVE FOR INSERT TO PUBLIC WITH CHECK (false);

CREATE POLICY "Users can update their own passes" ON public.user_passes AS PERMISSIVE FOR UPDATE TO PUBLIC USING ((auth.uid() = user_id)) WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Users can view own passes" ON public.user_passes AS PERMISSIVE FOR SELECT TO PUBLIC USING ((auth.uid() = user_id));

CREATE POLICY "Users can view their own passes" ON public.user_passes AS PERMISSIVE FOR SELECT TO authenticated USING ((auth.uid() = user_id));

CREATE POLICY "Active admins can view all users" ON public.users AS PERMISSIVE FOR SELECT TO authenticated USING (( SELECT is_admin() AS is_admin));

CREATE POLICY "Admins read all users" ON public.users AS PERMISSIVE FOR SELECT TO authenticated USING (is_admin());

CREATE POLICY "Users can insert own row" ON public.users AS PERMISSIVE FOR INSERT TO PUBLIC WITH CHECK (((auth.uid() = id) AND (role = 'user'::text)));

CREATE POLICY "Users can read own row" ON public.users AS PERMISSIVE FOR SELECT TO PUBLIC USING ((auth.uid() = id));

CREATE POLICY "Users can update own row" ON public.users AS PERMISSIVE FOR UPDATE TO PUBLIC USING ((auth.uid() = id)) WITH CHECK ((auth.uid() = id));

CREATE POLICY admins_can_select_all_users ON public.users AS PERMISSIVE FOR SELECT TO authenticated USING (( SELECT is_admin() AS is_admin));

CREATE POLICY worker_achievements_insert ON public.worker_achievements AS PERMISSIVE FOR INSERT TO PUBLIC WITH CHECK ((auth.uid() = worker_id));

CREATE POLICY worker_achievements_select ON public.worker_achievements AS PERMISSIVE FOR SELECT TO PUBLIC USING (true);

CREATE POLICY admins_can_insert_worker_bans ON public.worker_bans AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (( SELECT is_admin() AS is_admin));

CREATE POLICY admins_can_select_worker_bans ON public.worker_bans AS PERMISSIVE FOR SELECT TO authenticated USING (( SELECT is_admin() AS is_admin));

CREATE POLICY admins_can_select_worker_bonuses ON public.worker_bonuses AS PERMISSIVE FOR SELECT TO authenticated USING (( SELECT is_admin() AS is_admin));

CREATE POLICY workers_can_select_own_bonuses ON public.worker_bonuses AS PERMISSIVE FOR SELECT TO PUBLIC USING ((auth.uid() = worker_id));

CREATE POLICY admins_can_update_any_worker ON public.workers AS PERMISSIVE FOR UPDATE TO authenticated USING (( SELECT is_admin() AS is_admin)) WITH CHECK (( SELECT is_admin() AS is_admin));

CREATE POLICY admins_can_update_worker_verification ON public.workers AS PERMISSIVE FOR UPDATE TO authenticated USING (( SELECT is_admin() AS is_admin)) WITH CHECK (( SELECT is_admin() AS is_admin));

CREATE POLICY workers_own_insert ON public.workers AS PERMISSIVE FOR INSERT TO PUBLIC WITH CHECK ((auth.uid() = id));

CREATE POLICY workers_read_own_or_admin ON public.workers AS PERMISSIVE FOR SELECT TO authenticated USING (((auth.uid() = id) OR is_admin()));

CREATE POLICY workers_update ON public.workers AS PERMISSIVE FOR UPDATE TO PUBLIC USING ((auth.uid() = id)) WITH CHECK ((auth.uid() = id));

REVOKE ALL PRIVILEGES ON TABLE public.admins FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.admins TO postgres;
GRANT INSERT ON TABLE public.admins TO postgres;
GRANT MAINTAIN ON TABLE public.admins TO postgres;
GRANT REFERENCES ON TABLE public.admins TO postgres;
GRANT SELECT ON TABLE public.admins TO postgres;
GRANT TRIGGER ON TABLE public.admins TO postgres;
GRANT TRUNCATE ON TABLE public.admins TO postgres;
GRANT UPDATE ON TABLE public.admins TO postgres;
GRANT MAINTAIN ON TABLE public.admins TO anon;
GRANT MAINTAIN ON TABLE public.admins TO authenticated;
GRANT SELECT ON TABLE public.admins TO authenticated;
GRANT DELETE ON TABLE public.admins TO service_role;
GRANT INSERT ON TABLE public.admins TO service_role;
GRANT MAINTAIN ON TABLE public.admins TO service_role;
GRANT REFERENCES ON TABLE public.admins TO service_role;
GRANT SELECT ON TABLE public.admins TO service_role;
GRANT TRIGGER ON TABLE public.admins TO service_role;
GRANT TRUNCATE ON TABLE public.admins TO service_role;
GRANT UPDATE ON TABLE public.admins TO service_role;

REVOKE ALL PRIVILEGES ON SEQUENCE public.admins_id_seq FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON SEQUENCE public.admins_id_seq TO postgres;
GRANT UPDATE ON SEQUENCE public.admins_id_seq TO postgres;
GRANT USAGE ON SEQUENCE public.admins_id_seq TO postgres;
GRANT SELECT ON SEQUENCE public.admins_id_seq TO anon;
GRANT UPDATE ON SEQUENCE public.admins_id_seq TO anon;
GRANT USAGE ON SEQUENCE public.admins_id_seq TO anon;
GRANT SELECT ON SEQUENCE public.admins_id_seq TO authenticated;
GRANT UPDATE ON SEQUENCE public.admins_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE public.admins_id_seq TO authenticated;
GRANT SELECT ON SEQUENCE public.admins_id_seq TO service_role;
GRANT UPDATE ON SEQUENCE public.admins_id_seq TO service_role;
GRANT USAGE ON SEQUENCE public.admins_id_seq TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.app_settings FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.app_settings TO postgres;
GRANT INSERT ON TABLE public.app_settings TO postgres;
GRANT MAINTAIN ON TABLE public.app_settings TO postgres;
GRANT REFERENCES ON TABLE public.app_settings TO postgres;
GRANT SELECT ON TABLE public.app_settings TO postgres;
GRANT TRIGGER ON TABLE public.app_settings TO postgres;
GRANT TRUNCATE ON TABLE public.app_settings TO postgres;
GRANT UPDATE ON TABLE public.app_settings TO postgres;
GRANT MAINTAIN ON TABLE public.app_settings TO anon;
GRANT DELETE ON TABLE public.app_settings TO authenticated;
GRANT INSERT ON TABLE public.app_settings TO authenticated;
GRANT MAINTAIN ON TABLE public.app_settings TO authenticated;
GRANT SELECT ON TABLE public.app_settings TO authenticated;
GRANT UPDATE ON TABLE public.app_settings TO authenticated;
GRANT DELETE ON TABLE public.app_settings TO service_role;
GRANT INSERT ON TABLE public.app_settings TO service_role;
GRANT MAINTAIN ON TABLE public.app_settings TO service_role;
GRANT REFERENCES ON TABLE public.app_settings TO service_role;
GRANT SELECT ON TABLE public.app_settings TO service_role;
GRANT TRIGGER ON TABLE public.app_settings TO service_role;
GRANT TRUNCATE ON TABLE public.app_settings TO service_role;
GRANT UPDATE ON TABLE public.app_settings TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.areas FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.areas TO postgres;
GRANT INSERT ON TABLE public.areas TO postgres;
GRANT MAINTAIN ON TABLE public.areas TO postgres;
GRANT REFERENCES ON TABLE public.areas TO postgres;
GRANT SELECT ON TABLE public.areas TO postgres;
GRANT TRIGGER ON TABLE public.areas TO postgres;
GRANT TRUNCATE ON TABLE public.areas TO postgres;
GRANT UPDATE ON TABLE public.areas TO postgres;
GRANT MAINTAIN ON TABLE public.areas TO anon;
GRANT SELECT ON TABLE public.areas TO anon;
GRANT MAINTAIN ON TABLE public.areas TO authenticated;
GRANT SELECT ON TABLE public.areas TO authenticated;
GRANT DELETE ON TABLE public.areas TO service_role;
GRANT INSERT ON TABLE public.areas TO service_role;
GRANT MAINTAIN ON TABLE public.areas TO service_role;
GRANT REFERENCES ON TABLE public.areas TO service_role;
GRANT SELECT ON TABLE public.areas TO service_role;
GRANT TRIGGER ON TABLE public.areas TO service_role;
GRANT TRUNCATE ON TABLE public.areas TO service_role;
GRANT UPDATE ON TABLE public.areas TO service_role;

REVOKE ALL PRIVILEGES ON SEQUENCE public.areas_id_seq FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON SEQUENCE public.areas_id_seq TO postgres;
GRANT UPDATE ON SEQUENCE public.areas_id_seq TO postgres;
GRANT USAGE ON SEQUENCE public.areas_id_seq TO postgres;
GRANT SELECT ON SEQUENCE public.areas_id_seq TO anon;
GRANT UPDATE ON SEQUENCE public.areas_id_seq TO anon;
GRANT USAGE ON SEQUENCE public.areas_id_seq TO anon;
GRANT SELECT ON SEQUENCE public.areas_id_seq TO authenticated;
GRANT UPDATE ON SEQUENCE public.areas_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE public.areas_id_seq TO authenticated;
GRANT SELECT ON SEQUENCE public.areas_id_seq TO service_role;
GRANT UPDATE ON SEQUENCE public.areas_id_seq TO service_role;
GRANT USAGE ON SEQUENCE public.areas_id_seq TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.booking_otp_attempts FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.booking_otp_attempts TO postgres;
GRANT INSERT ON TABLE public.booking_otp_attempts TO postgres;
GRANT MAINTAIN ON TABLE public.booking_otp_attempts TO postgres;
GRANT REFERENCES ON TABLE public.booking_otp_attempts TO postgres;
GRANT SELECT ON TABLE public.booking_otp_attempts TO postgres;
GRANT TRIGGER ON TABLE public.booking_otp_attempts TO postgres;
GRANT TRUNCATE ON TABLE public.booking_otp_attempts TO postgres;
GRANT UPDATE ON TABLE public.booking_otp_attempts TO postgres;
GRANT DELETE ON TABLE public.booking_otp_attempts TO service_role;
GRANT INSERT ON TABLE public.booking_otp_attempts TO service_role;
GRANT MAINTAIN ON TABLE public.booking_otp_attempts TO service_role;
GRANT REFERENCES ON TABLE public.booking_otp_attempts TO service_role;
GRANT SELECT ON TABLE public.booking_otp_attempts TO service_role;
GRANT TRIGGER ON TABLE public.booking_otp_attempts TO service_role;
GRANT TRUNCATE ON TABLE public.booking_otp_attempts TO service_role;
GRANT UPDATE ON TABLE public.booking_otp_attempts TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.booking_private_otps FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.booking_private_otps TO postgres;
GRANT INSERT ON TABLE public.booking_private_otps TO postgres;
GRANT MAINTAIN ON TABLE public.booking_private_otps TO postgres;
GRANT REFERENCES ON TABLE public.booking_private_otps TO postgres;
GRANT SELECT ON TABLE public.booking_private_otps TO postgres;
GRANT TRIGGER ON TABLE public.booking_private_otps TO postgres;
GRANT TRUNCATE ON TABLE public.booking_private_otps TO postgres;
GRANT UPDATE ON TABLE public.booking_private_otps TO postgres;
GRANT DELETE ON TABLE public.booking_private_otps TO service_role;
GRANT INSERT ON TABLE public.booking_private_otps TO service_role;
GRANT MAINTAIN ON TABLE public.booking_private_otps TO service_role;
GRANT REFERENCES ON TABLE public.booking_private_otps TO service_role;
GRANT SELECT ON TABLE public.booking_private_otps TO service_role;
GRANT TRIGGER ON TABLE public.booking_private_otps TO service_role;
GRANT TRUNCATE ON TABLE public.booking_private_otps TO service_role;
GRANT UPDATE ON TABLE public.booking_private_otps TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.bookings FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.bookings TO postgres;
GRANT INSERT ON TABLE public.bookings TO postgres;
GRANT MAINTAIN ON TABLE public.bookings TO postgres;
GRANT REFERENCES ON TABLE public.bookings TO postgres;
GRANT SELECT ON TABLE public.bookings TO postgres;
GRANT TRIGGER ON TABLE public.bookings TO postgres;
GRANT TRUNCATE ON TABLE public.bookings TO postgres;
GRANT UPDATE ON TABLE public.bookings TO postgres;
GRANT MAINTAIN ON TABLE public.bookings TO anon;
GRANT MAINTAIN ON TABLE public.bookings TO authenticated;
GRANT SELECT ON TABLE public.bookings TO authenticated;
GRANT UPDATE ON TABLE public.bookings TO authenticated;
GRANT DELETE ON TABLE public.bookings TO service_role;
GRANT INSERT ON TABLE public.bookings TO service_role;
GRANT MAINTAIN ON TABLE public.bookings TO service_role;
GRANT REFERENCES ON TABLE public.bookings TO service_role;
GRANT SELECT ON TABLE public.bookings TO service_role;
GRANT TRIGGER ON TABLE public.bookings TO service_role;
GRANT TRUNCATE ON TABLE public.bookings TO service_role;
GRANT UPDATE ON TABLE public.bookings TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.campaigns FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.campaigns TO postgres;
GRANT INSERT ON TABLE public.campaigns TO postgres;
GRANT MAINTAIN ON TABLE public.campaigns TO postgres;
GRANT REFERENCES ON TABLE public.campaigns TO postgres;
GRANT SELECT ON TABLE public.campaigns TO postgres;
GRANT TRIGGER ON TABLE public.campaigns TO postgres;
GRANT TRUNCATE ON TABLE public.campaigns TO postgres;
GRANT UPDATE ON TABLE public.campaigns TO postgres;
GRANT MAINTAIN ON TABLE public.campaigns TO anon;
GRANT SELECT ON TABLE public.campaigns TO anon;
GRANT DELETE ON TABLE public.campaigns TO authenticated;
GRANT INSERT ON TABLE public.campaigns TO authenticated;
GRANT MAINTAIN ON TABLE public.campaigns TO authenticated;
GRANT SELECT ON TABLE public.campaigns TO authenticated;
GRANT UPDATE ON TABLE public.campaigns TO authenticated;
GRANT DELETE ON TABLE public.campaigns TO service_role;
GRANT INSERT ON TABLE public.campaigns TO service_role;
GRANT MAINTAIN ON TABLE public.campaigns TO service_role;
GRANT REFERENCES ON TABLE public.campaigns TO service_role;
GRANT SELECT ON TABLE public.campaigns TO service_role;
GRANT TRIGGER ON TABLE public.campaigns TO service_role;
GRANT TRUNCATE ON TABLE public.campaigns TO service_role;
GRANT UPDATE ON TABLE public.campaigns TO service_role;

REVOKE ALL PRIVILEGES ON SEQUENCE public.campaigns_id_seq FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON SEQUENCE public.campaigns_id_seq TO postgres;
GRANT UPDATE ON SEQUENCE public.campaigns_id_seq TO postgres;
GRANT USAGE ON SEQUENCE public.campaigns_id_seq TO postgres;
GRANT SELECT ON SEQUENCE public.campaigns_id_seq TO anon;
GRANT UPDATE ON SEQUENCE public.campaigns_id_seq TO anon;
GRANT USAGE ON SEQUENCE public.campaigns_id_seq TO anon;
GRANT SELECT ON SEQUENCE public.campaigns_id_seq TO authenticated;
GRANT UPDATE ON SEQUENCE public.campaigns_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE public.campaigns_id_seq TO authenticated;
GRANT SELECT ON SEQUENCE public.campaigns_id_seq TO service_role;
GRANT UPDATE ON SEQUENCE public.campaigns_id_seq TO service_role;
GRANT USAGE ON SEQUENCE public.campaigns_id_seq TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.disputes FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.disputes TO postgres;
GRANT INSERT ON TABLE public.disputes TO postgres;
GRANT MAINTAIN ON TABLE public.disputes TO postgres;
GRANT REFERENCES ON TABLE public.disputes TO postgres;
GRANT SELECT ON TABLE public.disputes TO postgres;
GRANT TRIGGER ON TABLE public.disputes TO postgres;
GRANT TRUNCATE ON TABLE public.disputes TO postgres;
GRANT UPDATE ON TABLE public.disputes TO postgres;
GRANT MAINTAIN ON TABLE public.disputes TO anon;
GRANT DELETE ON TABLE public.disputes TO authenticated;
GRANT MAINTAIN ON TABLE public.disputes TO authenticated;
GRANT SELECT ON TABLE public.disputes TO authenticated;
GRANT UPDATE ON TABLE public.disputes TO authenticated;
GRANT DELETE ON TABLE public.disputes TO service_role;
GRANT INSERT ON TABLE public.disputes TO service_role;
GRANT MAINTAIN ON TABLE public.disputes TO service_role;
GRANT REFERENCES ON TABLE public.disputes TO service_role;
GRANT SELECT ON TABLE public.disputes TO service_role;
GRANT TRIGGER ON TABLE public.disputes TO service_role;
GRANT TRUNCATE ON TABLE public.disputes TO service_role;
GRANT UPDATE ON TABLE public.disputes TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.emergency_activity_logs FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.emergency_activity_logs TO postgres;
GRANT INSERT ON TABLE public.emergency_activity_logs TO postgres;
GRANT MAINTAIN ON TABLE public.emergency_activity_logs TO postgres;
GRANT REFERENCES ON TABLE public.emergency_activity_logs TO postgres;
GRANT SELECT ON TABLE public.emergency_activity_logs TO postgres;
GRANT TRIGGER ON TABLE public.emergency_activity_logs TO postgres;
GRANT TRUNCATE ON TABLE public.emergency_activity_logs TO postgres;
GRANT UPDATE ON TABLE public.emergency_activity_logs TO postgres;
GRANT SELECT ON TABLE public.emergency_activity_logs TO authenticated;
GRANT DELETE ON TABLE public.emergency_activity_logs TO service_role;
GRANT INSERT ON TABLE public.emergency_activity_logs TO service_role;
GRANT MAINTAIN ON TABLE public.emergency_activity_logs TO service_role;
GRANT REFERENCES ON TABLE public.emergency_activity_logs TO service_role;
GRANT SELECT ON TABLE public.emergency_activity_logs TO service_role;
GRANT TRIGGER ON TABLE public.emergency_activity_logs TO service_role;
GRANT TRUNCATE ON TABLE public.emergency_activity_logs TO service_role;
GRANT UPDATE ON TABLE public.emergency_activity_logs TO service_role;

REVOKE ALL PRIVILEGES ON SEQUENCE public.emergency_activity_logs_id_seq FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON SEQUENCE public.emergency_activity_logs_id_seq TO postgres;
GRANT UPDATE ON SEQUENCE public.emergency_activity_logs_id_seq TO postgres;
GRANT USAGE ON SEQUENCE public.emergency_activity_logs_id_seq TO postgres;
GRANT SELECT ON SEQUENCE public.emergency_activity_logs_id_seq TO anon;
GRANT UPDATE ON SEQUENCE public.emergency_activity_logs_id_seq TO anon;
GRANT USAGE ON SEQUENCE public.emergency_activity_logs_id_seq TO anon;
GRANT SELECT ON SEQUENCE public.emergency_activity_logs_id_seq TO authenticated;
GRANT UPDATE ON SEQUENCE public.emergency_activity_logs_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE public.emergency_activity_logs_id_seq TO authenticated;
GRANT SELECT ON SEQUENCE public.emergency_activity_logs_id_seq TO service_role;
GRANT UPDATE ON SEQUENCE public.emergency_activity_logs_id_seq TO service_role;
GRANT USAGE ON SEQUENCE public.emergency_activity_logs_id_seq TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.emergency_disciplinary_records FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.emergency_disciplinary_records TO postgres;
GRANT INSERT ON TABLE public.emergency_disciplinary_records TO postgres;
GRANT MAINTAIN ON TABLE public.emergency_disciplinary_records TO postgres;
GRANT REFERENCES ON TABLE public.emergency_disciplinary_records TO postgres;
GRANT SELECT ON TABLE public.emergency_disciplinary_records TO postgres;
GRANT TRIGGER ON TABLE public.emergency_disciplinary_records TO postgres;
GRANT TRUNCATE ON TABLE public.emergency_disciplinary_records TO postgres;
GRANT UPDATE ON TABLE public.emergency_disciplinary_records TO postgres;
GRANT SELECT ON TABLE public.emergency_disciplinary_records TO authenticated;
GRANT DELETE ON TABLE public.emergency_disciplinary_records TO service_role;
GRANT INSERT ON TABLE public.emergency_disciplinary_records TO service_role;
GRANT MAINTAIN ON TABLE public.emergency_disciplinary_records TO service_role;
GRANT REFERENCES ON TABLE public.emergency_disciplinary_records TO service_role;
GRANT SELECT ON TABLE public.emergency_disciplinary_records TO service_role;
GRANT TRIGGER ON TABLE public.emergency_disciplinary_records TO service_role;
GRANT TRUNCATE ON TABLE public.emergency_disciplinary_records TO service_role;
GRANT UPDATE ON TABLE public.emergency_disciplinary_records TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.emergency_reinstatement_history FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.emergency_reinstatement_history TO postgres;
GRANT INSERT ON TABLE public.emergency_reinstatement_history TO postgres;
GRANT MAINTAIN ON TABLE public.emergency_reinstatement_history TO postgres;
GRANT REFERENCES ON TABLE public.emergency_reinstatement_history TO postgres;
GRANT SELECT ON TABLE public.emergency_reinstatement_history TO postgres;
GRANT TRIGGER ON TABLE public.emergency_reinstatement_history TO postgres;
GRANT TRUNCATE ON TABLE public.emergency_reinstatement_history TO postgres;
GRANT UPDATE ON TABLE public.emergency_reinstatement_history TO postgres;
GRANT SELECT ON TABLE public.emergency_reinstatement_history TO authenticated;
GRANT DELETE ON TABLE public.emergency_reinstatement_history TO service_role;
GRANT INSERT ON TABLE public.emergency_reinstatement_history TO service_role;
GRANT MAINTAIN ON TABLE public.emergency_reinstatement_history TO service_role;
GRANT REFERENCES ON TABLE public.emergency_reinstatement_history TO service_role;
GRANT SELECT ON TABLE public.emergency_reinstatement_history TO service_role;
GRANT TRIGGER ON TABLE public.emergency_reinstatement_history TO service_role;
GRANT TRUNCATE ON TABLE public.emergency_reinstatement_history TO service_role;
GRANT UPDATE ON TABLE public.emergency_reinstatement_history TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.emergency_shift_history FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.emergency_shift_history TO postgres;
GRANT INSERT ON TABLE public.emergency_shift_history TO postgres;
GRANT MAINTAIN ON TABLE public.emergency_shift_history TO postgres;
GRANT REFERENCES ON TABLE public.emergency_shift_history TO postgres;
GRANT SELECT ON TABLE public.emergency_shift_history TO postgres;
GRANT TRIGGER ON TABLE public.emergency_shift_history TO postgres;
GRANT TRUNCATE ON TABLE public.emergency_shift_history TO postgres;
GRANT UPDATE ON TABLE public.emergency_shift_history TO postgres;
GRANT SELECT ON TABLE public.emergency_shift_history TO authenticated;
GRANT DELETE ON TABLE public.emergency_shift_history TO service_role;
GRANT INSERT ON TABLE public.emergency_shift_history TO service_role;
GRANT MAINTAIN ON TABLE public.emergency_shift_history TO service_role;
GRANT REFERENCES ON TABLE public.emergency_shift_history TO service_role;
GRANT SELECT ON TABLE public.emergency_shift_history TO service_role;
GRANT TRIGGER ON TABLE public.emergency_shift_history TO service_role;
GRANT TRUNCATE ON TABLE public.emergency_shift_history TO service_role;
GRANT UPDATE ON TABLE public.emergency_shift_history TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.quote_negotiation_history FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.quote_negotiation_history TO postgres;
GRANT INSERT ON TABLE public.quote_negotiation_history TO postgres;
GRANT MAINTAIN ON TABLE public.quote_negotiation_history TO postgres;
GRANT REFERENCES ON TABLE public.quote_negotiation_history TO postgres;
GRANT SELECT ON TABLE public.quote_negotiation_history TO postgres;
GRANT TRIGGER ON TABLE public.quote_negotiation_history TO postgres;
GRANT TRUNCATE ON TABLE public.quote_negotiation_history TO postgres;
GRANT UPDATE ON TABLE public.quote_negotiation_history TO postgres;
GRANT SELECT ON TABLE public.quote_negotiation_history TO authenticated;
GRANT DELETE ON TABLE public.quote_negotiation_history TO service_role;
GRANT INSERT ON TABLE public.quote_negotiation_history TO service_role;
GRANT MAINTAIN ON TABLE public.quote_negotiation_history TO service_role;
GRANT REFERENCES ON TABLE public.quote_negotiation_history TO service_role;
GRANT SELECT ON TABLE public.quote_negotiation_history TO service_role;
GRANT TRIGGER ON TABLE public.quote_negotiation_history TO service_role;
GRANT TRUNCATE ON TABLE public.quote_negotiation_history TO service_role;
GRANT UPDATE ON TABLE public.quote_negotiation_history TO service_role;

REVOKE ALL PRIVILEGES ON SEQUENCE public.quote_negotiation_history_id_seq FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON SEQUENCE public.quote_negotiation_history_id_seq TO postgres;
GRANT UPDATE ON SEQUENCE public.quote_negotiation_history_id_seq TO postgres;
GRANT USAGE ON SEQUENCE public.quote_negotiation_history_id_seq TO postgres;
GRANT SELECT ON SEQUENCE public.quote_negotiation_history_id_seq TO anon;
GRANT UPDATE ON SEQUENCE public.quote_negotiation_history_id_seq TO anon;
GRANT USAGE ON SEQUENCE public.quote_negotiation_history_id_seq TO anon;
GRANT SELECT ON SEQUENCE public.quote_negotiation_history_id_seq TO authenticated;
GRANT UPDATE ON SEQUENCE public.quote_negotiation_history_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE public.quote_negotiation_history_id_seq TO authenticated;
GRANT SELECT ON SEQUENCE public.quote_negotiation_history_id_seq TO service_role;
GRANT UPDATE ON SEQUENCE public.quote_negotiation_history_id_seq TO service_role;
GRANT USAGE ON SEQUENCE public.quote_negotiation_history_id_seq TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.quotes FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.quotes TO postgres;
GRANT INSERT ON TABLE public.quotes TO postgres;
GRANT MAINTAIN ON TABLE public.quotes TO postgres;
GRANT REFERENCES ON TABLE public.quotes TO postgres;
GRANT SELECT ON TABLE public.quotes TO postgres;
GRANT TRIGGER ON TABLE public.quotes TO postgres;
GRANT TRUNCATE ON TABLE public.quotes TO postgres;
GRANT UPDATE ON TABLE public.quotes TO postgres;
GRANT MAINTAIN ON TABLE public.quotes TO anon;
GRANT MAINTAIN ON TABLE public.quotes TO authenticated;
GRANT SELECT ON TABLE public.quotes TO authenticated;
GRANT DELETE ON TABLE public.quotes TO service_role;
GRANT INSERT ON TABLE public.quotes TO service_role;
GRANT MAINTAIN ON TABLE public.quotes TO service_role;
GRANT REFERENCES ON TABLE public.quotes TO service_role;
GRANT SELECT ON TABLE public.quotes TO service_role;
GRANT TRIGGER ON TABLE public.quotes TO service_role;
GRANT TRUNCATE ON TABLE public.quotes TO service_role;
GRANT UPDATE ON TABLE public.quotes TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.request_translations FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.request_translations TO postgres;
GRANT INSERT ON TABLE public.request_translations TO postgres;
GRANT MAINTAIN ON TABLE public.request_translations TO postgres;
GRANT REFERENCES ON TABLE public.request_translations TO postgres;
GRANT SELECT ON TABLE public.request_translations TO postgres;
GRANT TRIGGER ON TABLE public.request_translations TO postgres;
GRANT TRUNCATE ON TABLE public.request_translations TO postgres;
GRANT UPDATE ON TABLE public.request_translations TO postgres;
GRANT MAINTAIN ON TABLE public.request_translations TO anon;
GRANT MAINTAIN ON TABLE public.request_translations TO authenticated;
GRANT SELECT ON TABLE public.request_translations TO authenticated;
GRANT DELETE ON TABLE public.request_translations TO service_role;
GRANT INSERT ON TABLE public.request_translations TO service_role;
GRANT MAINTAIN ON TABLE public.request_translations TO service_role;
GRANT REFERENCES ON TABLE public.request_translations TO service_role;
GRANT SELECT ON TABLE public.request_translations TO service_role;
GRANT TRIGGER ON TABLE public.request_translations TO service_role;
GRANT TRUNCATE ON TABLE public.request_translations TO service_role;
GRANT UPDATE ON TABLE public.request_translations TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.reviews FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.reviews TO postgres;
GRANT INSERT ON TABLE public.reviews TO postgres;
GRANT MAINTAIN ON TABLE public.reviews TO postgres;
GRANT REFERENCES ON TABLE public.reviews TO postgres;
GRANT SELECT ON TABLE public.reviews TO postgres;
GRANT TRIGGER ON TABLE public.reviews TO postgres;
GRANT TRUNCATE ON TABLE public.reviews TO postgres;
GRANT UPDATE ON TABLE public.reviews TO postgres;
GRANT MAINTAIN ON TABLE public.reviews TO anon;
GRANT MAINTAIN ON TABLE public.reviews TO authenticated;
GRANT SELECT ON TABLE public.reviews TO authenticated;
GRANT DELETE ON TABLE public.reviews TO service_role;
GRANT INSERT ON TABLE public.reviews TO service_role;
GRANT MAINTAIN ON TABLE public.reviews TO service_role;
GRANT REFERENCES ON TABLE public.reviews TO service_role;
GRANT SELECT ON TABLE public.reviews TO service_role;
GRANT TRIGGER ON TABLE public.reviews TO service_role;
GRANT TRUNCATE ON TABLE public.reviews TO service_role;
GRANT UPDATE ON TABLE public.reviews TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.service_catalog FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.service_catalog TO postgres;
GRANT INSERT ON TABLE public.service_catalog TO postgres;
GRANT MAINTAIN ON TABLE public.service_catalog TO postgres;
GRANT REFERENCES ON TABLE public.service_catalog TO postgres;
GRANT SELECT ON TABLE public.service_catalog TO postgres;
GRANT TRIGGER ON TABLE public.service_catalog TO postgres;
GRANT TRUNCATE ON TABLE public.service_catalog TO postgres;
GRANT UPDATE ON TABLE public.service_catalog TO postgres;
GRANT MAINTAIN ON TABLE public.service_catalog TO anon;
GRANT DELETE ON TABLE public.service_catalog TO authenticated;
GRANT INSERT ON TABLE public.service_catalog TO authenticated;
GRANT MAINTAIN ON TABLE public.service_catalog TO authenticated;
GRANT SELECT ON TABLE public.service_catalog TO authenticated;
GRANT UPDATE ON TABLE public.service_catalog TO authenticated;
GRANT DELETE ON TABLE public.service_catalog TO service_role;
GRANT INSERT ON TABLE public.service_catalog TO service_role;
GRANT MAINTAIN ON TABLE public.service_catalog TO service_role;
GRANT REFERENCES ON TABLE public.service_catalog TO service_role;
GRANT SELECT ON TABLE public.service_catalog TO service_role;
GRANT TRIGGER ON TABLE public.service_catalog TO service_role;
GRANT TRUNCATE ON TABLE public.service_catalog TO service_role;
GRANT UPDATE ON TABLE public.service_catalog TO service_role;

REVOKE ALL PRIVILEGES ON SEQUENCE public.service_catalog_id_seq FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON SEQUENCE public.service_catalog_id_seq TO postgres;
GRANT UPDATE ON SEQUENCE public.service_catalog_id_seq TO postgres;
GRANT USAGE ON SEQUENCE public.service_catalog_id_seq TO postgres;
GRANT SELECT ON SEQUENCE public.service_catalog_id_seq TO anon;
GRANT UPDATE ON SEQUENCE public.service_catalog_id_seq TO anon;
GRANT USAGE ON SEQUENCE public.service_catalog_id_seq TO anon;
GRANT SELECT ON SEQUENCE public.service_catalog_id_seq TO authenticated;
GRANT UPDATE ON SEQUENCE public.service_catalog_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE public.service_catalog_id_seq TO authenticated;
GRANT SELECT ON SEQUENCE public.service_catalog_id_seq TO service_role;
GRANT UPDATE ON SEQUENCE public.service_catalog_id_seq TO service_role;
GRANT USAGE ON SEQUENCE public.service_catalog_id_seq TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.service_catalog_old_backup FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.service_catalog_old_backup TO postgres;
GRANT INSERT ON TABLE public.service_catalog_old_backup TO postgres;
GRANT MAINTAIN ON TABLE public.service_catalog_old_backup TO postgres;
GRANT REFERENCES ON TABLE public.service_catalog_old_backup TO postgres;
GRANT SELECT ON TABLE public.service_catalog_old_backup TO postgres;
GRANT TRIGGER ON TABLE public.service_catalog_old_backup TO postgres;
GRANT TRUNCATE ON TABLE public.service_catalog_old_backup TO postgres;
GRANT UPDATE ON TABLE public.service_catalog_old_backup TO postgres;
GRANT DELETE ON TABLE public.service_catalog_old_backup TO service_role;
GRANT INSERT ON TABLE public.service_catalog_old_backup TO service_role;
GRANT MAINTAIN ON TABLE public.service_catalog_old_backup TO service_role;
GRANT REFERENCES ON TABLE public.service_catalog_old_backup TO service_role;
GRANT SELECT ON TABLE public.service_catalog_old_backup TO service_role;
GRANT TRIGGER ON TABLE public.service_catalog_old_backup TO service_role;
GRANT TRUNCATE ON TABLE public.service_catalog_old_backup TO service_role;
GRANT UPDATE ON TABLE public.service_catalog_old_backup TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.service_requests FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.service_requests TO postgres;
GRANT INSERT ON TABLE public.service_requests TO postgres;
GRANT MAINTAIN ON TABLE public.service_requests TO postgres;
GRANT REFERENCES ON TABLE public.service_requests TO postgres;
GRANT SELECT ON TABLE public.service_requests TO postgres;
GRANT TRIGGER ON TABLE public.service_requests TO postgres;
GRANT TRUNCATE ON TABLE public.service_requests TO postgres;
GRANT UPDATE ON TABLE public.service_requests TO postgres;
GRANT MAINTAIN ON TABLE public.service_requests TO anon;
GRANT MAINTAIN ON TABLE public.service_requests TO authenticated;
GRANT SELECT ON TABLE public.service_requests TO authenticated;
GRANT DELETE ON TABLE public.service_requests TO service_role;
GRANT INSERT ON TABLE public.service_requests TO service_role;
GRANT MAINTAIN ON TABLE public.service_requests TO service_role;
GRANT REFERENCES ON TABLE public.service_requests TO service_role;
GRANT SELECT ON TABLE public.service_requests TO service_role;
GRANT TRIGGER ON TABLE public.service_requests TO service_role;
GRANT TRUNCATE ON TABLE public.service_requests TO service_role;
GRANT UPDATE ON TABLE public.service_requests TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.user_passes FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.user_passes TO postgres;
GRANT INSERT ON TABLE public.user_passes TO postgres;
GRANT MAINTAIN ON TABLE public.user_passes TO postgres;
GRANT REFERENCES ON TABLE public.user_passes TO postgres;
GRANT SELECT ON TABLE public.user_passes TO postgres;
GRANT TRIGGER ON TABLE public.user_passes TO postgres;
GRANT TRUNCATE ON TABLE public.user_passes TO postgres;
GRANT UPDATE ON TABLE public.user_passes TO postgres;
GRANT MAINTAIN ON TABLE public.user_passes TO anon;
GRANT DELETE ON TABLE public.user_passes TO authenticated;
GRANT INSERT ON TABLE public.user_passes TO authenticated;
GRANT MAINTAIN ON TABLE public.user_passes TO authenticated;
GRANT SELECT ON TABLE public.user_passes TO authenticated;
GRANT UPDATE ON TABLE public.user_passes TO authenticated;
GRANT DELETE ON TABLE public.user_passes TO service_role;
GRANT INSERT ON TABLE public.user_passes TO service_role;
GRANT MAINTAIN ON TABLE public.user_passes TO service_role;
GRANT REFERENCES ON TABLE public.user_passes TO service_role;
GRANT SELECT ON TABLE public.user_passes TO service_role;
GRANT TRIGGER ON TABLE public.user_passes TO service_role;
GRANT TRUNCATE ON TABLE public.user_passes TO service_role;
GRANT UPDATE ON TABLE public.user_passes TO service_role;

REVOKE ALL PRIVILEGES ON SEQUENCE public.user_passes_id_seq FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON SEQUENCE public.user_passes_id_seq TO postgres;
GRANT UPDATE ON SEQUENCE public.user_passes_id_seq TO postgres;
GRANT USAGE ON SEQUENCE public.user_passes_id_seq TO postgres;
GRANT SELECT ON SEQUENCE public.user_passes_id_seq TO anon;
GRANT UPDATE ON SEQUENCE public.user_passes_id_seq TO anon;
GRANT USAGE ON SEQUENCE public.user_passes_id_seq TO anon;
GRANT SELECT ON SEQUENCE public.user_passes_id_seq TO authenticated;
GRANT UPDATE ON SEQUENCE public.user_passes_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE public.user_passes_id_seq TO authenticated;
GRANT SELECT ON SEQUENCE public.user_passes_id_seq TO service_role;
GRANT UPDATE ON SEQUENCE public.user_passes_id_seq TO service_role;
GRANT USAGE ON SEQUENCE public.user_passes_id_seq TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.users FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.users TO postgres;
GRANT INSERT ON TABLE public.users TO postgres;
GRANT MAINTAIN ON TABLE public.users TO postgres;
GRANT REFERENCES ON TABLE public.users TO postgres;
GRANT SELECT ON TABLE public.users TO postgres;
GRANT TRIGGER ON TABLE public.users TO postgres;
GRANT TRUNCATE ON TABLE public.users TO postgres;
GRANT UPDATE ON TABLE public.users TO postgres;
GRANT MAINTAIN ON TABLE public.users TO anon;
GRANT DELETE ON TABLE public.users TO authenticated;
GRANT INSERT ON TABLE public.users TO authenticated;
GRANT MAINTAIN ON TABLE public.users TO authenticated;
GRANT SELECT ON TABLE public.users TO authenticated;
GRANT UPDATE ON TABLE public.users TO authenticated;
GRANT DELETE ON TABLE public.users TO service_role;
GRANT INSERT ON TABLE public.users TO service_role;
GRANT MAINTAIN ON TABLE public.users TO service_role;
GRANT REFERENCES ON TABLE public.users TO service_role;
GRANT SELECT ON TABLE public.users TO service_role;
GRANT TRIGGER ON TABLE public.users TO service_role;
GRANT TRUNCATE ON TABLE public.users TO service_role;
GRANT UPDATE ON TABLE public.users TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.worker_achievements FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.worker_achievements TO postgres;
GRANT INSERT ON TABLE public.worker_achievements TO postgres;
GRANT MAINTAIN ON TABLE public.worker_achievements TO postgres;
GRANT REFERENCES ON TABLE public.worker_achievements TO postgres;
GRANT SELECT ON TABLE public.worker_achievements TO postgres;
GRANT TRIGGER ON TABLE public.worker_achievements TO postgres;
GRANT TRUNCATE ON TABLE public.worker_achievements TO postgres;
GRANT UPDATE ON TABLE public.worker_achievements TO postgres;
GRANT MAINTAIN ON TABLE public.worker_achievements TO anon;
GRANT SELECT ON TABLE public.worker_achievements TO anon;
GRANT DELETE ON TABLE public.worker_achievements TO authenticated;
GRANT INSERT ON TABLE public.worker_achievements TO authenticated;
GRANT MAINTAIN ON TABLE public.worker_achievements TO authenticated;
GRANT SELECT ON TABLE public.worker_achievements TO authenticated;
GRANT UPDATE ON TABLE public.worker_achievements TO authenticated;
GRANT DELETE ON TABLE public.worker_achievements TO service_role;
GRANT INSERT ON TABLE public.worker_achievements TO service_role;
GRANT MAINTAIN ON TABLE public.worker_achievements TO service_role;
GRANT REFERENCES ON TABLE public.worker_achievements TO service_role;
GRANT SELECT ON TABLE public.worker_achievements TO service_role;
GRANT TRIGGER ON TABLE public.worker_achievements TO service_role;
GRANT TRUNCATE ON TABLE public.worker_achievements TO service_role;
GRANT UPDATE ON TABLE public.worker_achievements TO service_role;

REVOKE ALL PRIVILEGES ON SEQUENCE public.worker_achievements_id_seq FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON SEQUENCE public.worker_achievements_id_seq TO postgres;
GRANT UPDATE ON SEQUENCE public.worker_achievements_id_seq TO postgres;
GRANT USAGE ON SEQUENCE public.worker_achievements_id_seq TO postgres;
GRANT SELECT ON SEQUENCE public.worker_achievements_id_seq TO anon;
GRANT UPDATE ON SEQUENCE public.worker_achievements_id_seq TO anon;
GRANT USAGE ON SEQUENCE public.worker_achievements_id_seq TO anon;
GRANT SELECT ON SEQUENCE public.worker_achievements_id_seq TO authenticated;
GRANT UPDATE ON SEQUENCE public.worker_achievements_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE public.worker_achievements_id_seq TO authenticated;
GRANT SELECT ON SEQUENCE public.worker_achievements_id_seq TO service_role;
GRANT UPDATE ON SEQUENCE public.worker_achievements_id_seq TO service_role;
GRANT USAGE ON SEQUENCE public.worker_achievements_id_seq TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.worker_bans FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.worker_bans TO postgres;
GRANT INSERT ON TABLE public.worker_bans TO postgres;
GRANT MAINTAIN ON TABLE public.worker_bans TO postgres;
GRANT REFERENCES ON TABLE public.worker_bans TO postgres;
GRANT SELECT ON TABLE public.worker_bans TO postgres;
GRANT TRIGGER ON TABLE public.worker_bans TO postgres;
GRANT TRUNCATE ON TABLE public.worker_bans TO postgres;
GRANT UPDATE ON TABLE public.worker_bans TO postgres;
GRANT MAINTAIN ON TABLE public.worker_bans TO anon;
GRANT DELETE ON TABLE public.worker_bans TO authenticated;
GRANT INSERT ON TABLE public.worker_bans TO authenticated;
GRANT MAINTAIN ON TABLE public.worker_bans TO authenticated;
GRANT SELECT ON TABLE public.worker_bans TO authenticated;
GRANT UPDATE ON TABLE public.worker_bans TO authenticated;
GRANT DELETE ON TABLE public.worker_bans TO service_role;
GRANT INSERT ON TABLE public.worker_bans TO service_role;
GRANT MAINTAIN ON TABLE public.worker_bans TO service_role;
GRANT REFERENCES ON TABLE public.worker_bans TO service_role;
GRANT SELECT ON TABLE public.worker_bans TO service_role;
GRANT TRIGGER ON TABLE public.worker_bans TO service_role;
GRANT TRUNCATE ON TABLE public.worker_bans TO service_role;
GRANT UPDATE ON TABLE public.worker_bans TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.worker_bonuses FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.worker_bonuses TO postgres;
GRANT INSERT ON TABLE public.worker_bonuses TO postgres;
GRANT MAINTAIN ON TABLE public.worker_bonuses TO postgres;
GRANT REFERENCES ON TABLE public.worker_bonuses TO postgres;
GRANT SELECT ON TABLE public.worker_bonuses TO postgres;
GRANT TRIGGER ON TABLE public.worker_bonuses TO postgres;
GRANT TRUNCATE ON TABLE public.worker_bonuses TO postgres;
GRANT UPDATE ON TABLE public.worker_bonuses TO postgres;
GRANT MAINTAIN ON TABLE public.worker_bonuses TO anon;
GRANT MAINTAIN ON TABLE public.worker_bonuses TO authenticated;
GRANT SELECT ON TABLE public.worker_bonuses TO authenticated;
GRANT DELETE ON TABLE public.worker_bonuses TO service_role;
GRANT INSERT ON TABLE public.worker_bonuses TO service_role;
GRANT MAINTAIN ON TABLE public.worker_bonuses TO service_role;
GRANT REFERENCES ON TABLE public.worker_bonuses TO service_role;
GRANT SELECT ON TABLE public.worker_bonuses TO service_role;
GRANT TRIGGER ON TABLE public.worker_bonuses TO service_role;
GRANT TRUNCATE ON TABLE public.worker_bonuses TO service_role;
GRANT UPDATE ON TABLE public.worker_bonuses TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.workers FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.workers TO postgres;
GRANT INSERT ON TABLE public.workers TO postgres;
GRANT MAINTAIN ON TABLE public.workers TO postgres;
GRANT REFERENCES ON TABLE public.workers TO postgres;
GRANT SELECT ON TABLE public.workers TO postgres;
GRANT TRIGGER ON TABLE public.workers TO postgres;
GRANT TRUNCATE ON TABLE public.workers TO postgres;
GRANT UPDATE ON TABLE public.workers TO postgres;
GRANT MAINTAIN ON TABLE public.workers TO anon;
GRANT DELETE ON TABLE public.workers TO authenticated;
GRANT INSERT ON TABLE public.workers TO authenticated;
GRANT MAINTAIN ON TABLE public.workers TO authenticated;
GRANT SELECT ON TABLE public.workers TO authenticated;
GRANT UPDATE ON TABLE public.workers TO authenticated;
GRANT DELETE ON TABLE public.workers TO service_role;
GRANT INSERT ON TABLE public.workers TO service_role;
GRANT MAINTAIN ON TABLE public.workers TO service_role;
GRANT REFERENCES ON TABLE public.workers TO service_role;
GRANT SELECT ON TABLE public.workers TO service_role;
GRANT TRIGGER ON TABLE public.workers TO service_role;
GRANT TRUNCATE ON TABLE public.workers TO service_role;
GRANT UPDATE ON TABLE public.workers TO service_role;

GRANT INSERT (booking_id) ON TABLE public.disputes TO authenticated;

GRANT INSERT (description) ON TABLE public.disputes TO authenticated;

GRANT INSERT (reason) ON TABLE public.disputes TO authenticated;

GRANT INSERT (user_id) ON TABLE public.disputes TO authenticated;

GRANT INSERT (worker_id) ON TABLE public.disputes TO authenticated;

GRANT SELECT (area) ON TABLE public.workers TO authenticated;

GRANT SELECT (bio) ON TABLE public.workers TO authenticated;

GRANT SELECT (emergency_available) ON TABLE public.workers TO authenticated;

GRANT SELECT (exp) ON TABLE public.workers TO authenticated;

GRANT SELECT (id) ON TABLE public.workers TO authenticated;

GRANT SELECT (is_available) ON TABLE public.workers TO authenticated;

GRANT SELECT (lat) ON TABLE public.workers TO authenticated;

GRANT SELECT (lng) ON TABLE public.workers TO authenticated;

GRANT SELECT (name) ON TABLE public.workers TO authenticated;

GRANT SELECT (price) ON TABLE public.workers TO authenticated;

GRANT SELECT (profile_photo_url) ON TABLE public.workers TO authenticated;

GRANT SELECT (radius) ON TABLE public.workers TO authenticated;

GRANT SELECT (rating) ON TABLE public.workers TO authenticated;

GRANT SELECT (skill) ON TABLE public.workers TO authenticated;

GRANT SELECT (total_jobs) ON TABLE public.workers TO authenticated;

GRANT SELECT (worker_score) ON TABLE public.workers TO authenticated;

ALTER TABLE public.bookings REPLICA IDENTITY DEFAULT;
ALTER PUBLICATION supabase_realtime ADD TABLE public.bookings;

ALTER TABLE public.disputes REPLICA IDENTITY DEFAULT;
ALTER PUBLICATION supabase_realtime ADD TABLE public.disputes;

ALTER TABLE public.quote_negotiation_history REPLICA IDENTITY DEFAULT;
ALTER PUBLICATION supabase_realtime ADD TABLE public.quote_negotiation_history;

ALTER TABLE public.quotes REPLICA IDENTITY DEFAULT;
ALTER PUBLICATION supabase_realtime ADD TABLE public.quotes;

ALTER TABLE public.reviews REPLICA IDENTITY DEFAULT;
ALTER PUBLICATION supabase_realtime ADD TABLE public.reviews;

ALTER TABLE public.service_requests REPLICA IDENTITY DEFAULT;
ALTER PUBLICATION supabase_realtime ADD TABLE public.service_requests;

ALTER TABLE public.workers REPLICA IDENTITY DEFAULT;
ALTER PUBLICATION supabase_realtime ADD TABLE public.workers;

COMMIT;
