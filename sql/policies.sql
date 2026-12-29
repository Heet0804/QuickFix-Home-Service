-- QuickFix live application schema reconciliation (2026-12-30 IST)
-- FRESH DISPOSABLE SUPABASE PROJECT ONLY. NEVER RUN ON PRODUCTION.
-- Generated from the user-provided read-only live metadata export.

BEGIN;
SET LOCAL search_path = public, extensions, pg_catalog;
CREATE POLICY "Admins can read their own row" ON "public"."admins" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((auth_user_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "app_settings_admin_write" ON "public"."app_settings" AS PERMISSIVE FOR ALL TO "authenticated" USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY "app_settings_read" ON "public"."app_settings" AS PERMISSIVE FOR SELECT TO "authenticated" USING (true);

CREATE POLICY "Allow public read areas" ON "public"."areas" AS PERMISSIVE FOR SELECT TO PUBLIC USING (true);

CREATE POLICY "Customers can update their own bookings" ON "public"."bookings" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ((auth.uid() = user_id)) WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Workers can update assigned bookings" ON "public"."bookings" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ((auth.uid() = worker_id)) WITH CHECK ((auth.uid() = worker_id));

CREATE POLICY "admins_can_select_all_bookings" ON "public"."bookings" AS PERMISSIVE FOR SELECT TO "authenticated" USING (( SELECT is_admin() AS is_admin));

CREATE POLICY "bookings_update" ON "public"."bookings" AS PERMISSIVE FOR UPDATE TO PUBLIC USING (((auth.uid() = user_id) OR (auth.uid() = worker_id)));

CREATE POLICY "bookings_user_insert" ON "public"."bookings" AS PERMISSIVE FOR INSERT TO PUBLIC WITH CHECK (((auth.uid() = user_id) AND (status = 'Pending'::text) AND (current_setting('quickfix.trusted_write'::text, true) = 'true'::text)));

CREATE POLICY "bookings_user_read" ON "public"."bookings" AS PERMISSIVE FOR SELECT TO PUBLIC USING ((auth.uid() = user_id));

CREATE POLICY "bookings_worker_read" ON "public"."bookings" AS PERMISSIVE FOR SELECT TO PUBLIC USING ((auth.uid() = worker_id));

CREATE POLICY "worker update own booking location" ON "public"."bookings" AS PERMISSIVE FOR UPDATE TO PUBLIC USING (((auth.uid())::text = (worker_id)::text));

CREATE POLICY "Active admins can delete campaigns" ON "public"."campaigns" AS PERMISSIVE FOR DELETE TO "authenticated" USING (( SELECT is_admin() AS is_admin));

CREATE POLICY "Active admins can insert campaigns" ON "public"."campaigns" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (( SELECT is_admin() AS is_admin));

CREATE POLICY "Active admins can update campaigns" ON "public"."campaigns" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (( SELECT is_admin() AS is_admin)) WITH CHECK (( SELECT is_admin() AS is_admin));

CREATE POLICY "Active admins can view campaigns" ON "public"."campaigns" AS PERMISSIVE FOR SELECT TO "authenticated" USING (( SELECT is_admin() AS is_admin));

CREATE POLICY "Admins can delete campaigns" ON "public"."campaigns" AS PERMISSIVE FOR DELETE TO "authenticated" USING (( SELECT is_admin() AS is_admin));

CREATE POLICY "Admins can insert campaigns" ON "public"."campaigns" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (( SELECT is_admin() AS is_admin));

CREATE POLICY "Admins can update campaigns" ON "public"."campaigns" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (( SELECT is_admin() AS is_admin)) WITH CHECK (( SELECT is_admin() AS is_admin));

CREATE POLICY "Admins manage campaigns" ON "public"."campaigns" AS PERMISSIVE FOR ALL TO "authenticated" USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY "Anyone can read active campaigns" ON "public"."campaigns" AS PERMISSIVE FOR SELECT TO PUBLIC USING ((status = 'active'::text));

CREATE POLICY "qf_customers_read_owned_pass_campaigns" ON "public"."campaigns" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM user_passes up
  WHERE ((up.campaign_id = campaigns.id) AND (up.user_id = auth.uid())))));

CREATE POLICY "admins_can_select_all_disputes" ON "public"."disputes" AS PERMISSIVE FOR SELECT TO "authenticated" USING (( SELECT is_admin() AS is_admin));

CREATE POLICY "admins_can_update_disputes" ON "public"."disputes" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (( SELECT is_admin() AS is_admin)) WITH CHECK (( SELECT is_admin() AS is_admin));

CREATE POLICY "users_can_insert_own_disputes" ON "public"."disputes" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (((auth.uid() = user_id) AND (status = 'open'::text) AND (admin_note IS NULL) AND (resolved_at IS NULL) AND (EXISTS ( SELECT 1
   FROM bookings b
  WHERE ((b.id = disputes.booking_id) AND (b.user_id = auth.uid()) AND (NOT (b.worker_id IS DISTINCT FROM disputes.worker_id)))))));

CREATE POLICY "users_can_select_own_disputes" ON "public"."disputes" AS PERMISSIVE FOR SELECT TO PUBLIC USING ((auth.uid() = user_id));

CREATE POLICY "emergency_activity_admin_read" ON "public"."emergency_activity_logs" AS PERMISSIVE FOR SELECT TO "authenticated" USING (is_admin());

CREATE POLICY "emergency_disciplinary_admin_read" ON "public"."emergency_disciplinary_records" AS PERMISSIVE FOR SELECT TO "authenticated" USING (is_admin());

CREATE POLICY "emergency_disciplinary_worker_read" ON "public"."emergency_disciplinary_records" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((worker_id = auth.uid()));

CREATE POLICY "emergency_reinstatement_admin_read" ON "public"."emergency_reinstatement_history" AS PERMISSIVE FOR SELECT TO "authenticated" USING (is_admin());

CREATE POLICY "emergency_shift_admin_read" ON "public"."emergency_shift_history" AS PERMISSIVE FOR SELECT TO "authenticated" USING (is_admin());

CREATE POLICY "qf_job_watch_admin_read" ON "public"."qf_job_watch" AS PERMISSIVE FOR SELECT TO "authenticated" USING (is_admin());

CREATE POLICY "qf_job_watch_history_admin_read" ON "public"."qf_job_watch_history" AS PERMISSIVE FOR SELECT TO "authenticated" USING (is_admin());

CREATE POLICY "qf_warranty_claim_read" ON "public"."qf_warranty_claims" AS PERMISSIVE FOR SELECT TO "authenticated" USING (((customer_id = auth.uid()) OR (worker_id = auth.uid()) OR ( SELECT is_admin() AS is_admin)));

CREATE POLICY "qf_warranty_history_read" ON "public"."qf_warranty_history" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM qf_warranty_claims c
  WHERE ((c.id = qf_warranty_history.claim_id) AND ((c.customer_id = auth.uid()) OR (c.worker_id = auth.uid()) OR ( SELECT is_admin() AS is_admin))))));

CREATE POLICY "qf_worker_job_watch_notice_read" ON "public"."qf_worker_job_watch_notices" AS PERMISSIVE FOR SELECT TO "authenticated" USING (((worker_id = auth.uid()) OR is_admin()));

CREATE POLICY "negotiation_history_read" ON "public"."quote_negotiation_history" AS PERMISSIVE FOR SELECT TO "authenticated" USING (can_read_quote_history(quote_id));

CREATE POLICY "quotes_read" ON "public"."quotes" AS PERMISSIVE FOR SELECT TO "authenticated" USING (((worker_id = auth.uid()) OR is_request_owner(request_id) OR is_admin()));

CREATE POLICY "rt_read" ON "public"."request_translations" AS PERMISSIVE FOR SELECT TO "authenticated" USING (can_read_request_translation(request_id, lang));

CREATE POLICY "reviews_insert" ON "public"."reviews" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (false);

CREATE POLICY "reviews_read" ON "public"."reviews" AS PERMISSIVE FOR SELECT TO "authenticated" USING (((auth.uid() = user_id) OR (auth.uid() = worker_id) OR is_admin()));

CREATE POLICY "reviews_select_own_or_admin" ON "public"."reviews" AS PERMISSIVE FOR SELECT TO "authenticated" USING (((user_id = ( SELECT auth.uid() AS uid)) OR ( SELECT is_admin() AS is_admin)));

CREATE POLICY "service_catalog_admin_write" ON "public"."service_catalog" AS PERMISSIVE FOR ALL TO "authenticated" USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY "service_catalog_read" ON "public"."service_catalog" AS PERMISSIVE FOR SELECT TO "authenticated" USING (true);

CREATE POLICY "sr_read" ON "public"."service_requests" AS PERMISSIVE FOR SELECT TO "authenticated" USING (((user_id = auth.uid()) OR is_admin()));

CREATE POLICY "Active admins can view all user passes" ON "public"."user_passes" AS PERMISSIVE FOR SELECT TO "authenticated" USING (( SELECT is_admin() AS is_admin));

CREATE POLICY "Admins read all passes" ON "public"."user_passes" AS PERMISSIVE FOR SELECT TO "authenticated" USING (is_admin());

CREATE POLICY "Prevent direct inserts - use activate_pass RPC" ON "public"."user_passes" AS PERMISSIVE FOR INSERT TO PUBLIC WITH CHECK (false);

CREATE POLICY "Users can update their own passes" ON "public"."user_passes" AS PERMISSIVE FOR UPDATE TO PUBLIC USING ((auth.uid() = user_id)) WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Users can view own passes" ON "public"."user_passes" AS PERMISSIVE FOR SELECT TO PUBLIC USING ((auth.uid() = user_id));

CREATE POLICY "Users can view their own passes" ON "public"."user_passes" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((auth.uid() = user_id));

CREATE POLICY "Active admins can view all users" ON "public"."users" AS PERMISSIVE FOR SELECT TO "authenticated" USING (( SELECT is_admin() AS is_admin));

CREATE POLICY "Admins read all users" ON "public"."users" AS PERMISSIVE FOR SELECT TO "authenticated" USING (is_admin());

CREATE POLICY "Users can insert own row" ON "public"."users" AS PERMISSIVE FOR INSERT TO PUBLIC WITH CHECK (((auth.uid() = id) AND (role = 'user'::text)));

CREATE POLICY "Users can read own row" ON "public"."users" AS PERMISSIVE FOR SELECT TO PUBLIC USING ((auth.uid() = id));

CREATE POLICY "Users can update own row" ON "public"."users" AS PERMISSIVE FOR UPDATE TO PUBLIC USING ((auth.uid() = id)) WITH CHECK ((auth.uid() = id));

CREATE POLICY "admins_can_select_all_users" ON "public"."users" AS PERMISSIVE FOR SELECT TO "authenticated" USING (( SELECT is_admin() AS is_admin));

CREATE POLICY "worker_achievements_insert" ON "public"."worker_achievements" AS PERMISSIVE FOR INSERT TO PUBLIC WITH CHECK ((auth.uid() = worker_id));

CREATE POLICY "worker_achievements_select" ON "public"."worker_achievements" AS PERMISSIVE FOR SELECT TO "authenticated" USING (true);

CREATE POLICY "admins_can_insert_worker_bans" ON "public"."worker_bans" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (( SELECT is_admin() AS is_admin));

CREATE POLICY "admins_can_select_worker_bans" ON "public"."worker_bans" AS PERMISSIVE FOR SELECT TO "authenticated" USING (( SELECT is_admin() AS is_admin));

CREATE POLICY "admins_can_select_worker_bonuses" ON "public"."worker_bonuses" AS PERMISSIVE FOR SELECT TO "authenticated" USING (( SELECT is_admin() AS is_admin));

CREATE POLICY "workers_can_select_own_bonuses" ON "public"."worker_bonuses" AS PERMISSIVE FOR SELECT TO PUBLIC USING ((auth.uid() = worker_id));

CREATE POLICY "admins_can_update_any_worker" ON "public"."workers" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (( SELECT is_admin() AS is_admin)) WITH CHECK (( SELECT is_admin() AS is_admin));

CREATE POLICY "admins_can_update_worker_verification" ON "public"."workers" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (( SELECT is_admin() AS is_admin)) WITH CHECK (( SELECT is_admin() AS is_admin));

CREATE POLICY "workers_own_insert" ON "public"."workers" AS PERMISSIVE FOR INSERT TO PUBLIC WITH CHECK ((auth.uid() = id));

CREATE POLICY "workers_read_own_or_admin" ON "public"."workers" AS PERMISSIVE FOR SELECT TO "authenticated" USING (((auth.uid() = id) OR is_admin()));

CREATE POLICY "workers_update" ON "public"."workers" AS PERMISSIVE FOR UPDATE TO PUBLIC USING ((auth.uid() = id)) WITH CHECK ((auth.uid() = id));

REVOKE ALL PRIVILEGES ON TABLE public."admins" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."app_settings" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."areas" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."booking_otp_attempts" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."booking_private_otps" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."bookings" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."campaigns" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."customer_favourites" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."disputes" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."emergency_activity_logs" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."emergency_disciplinary_records" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."emergency_reinstatement_history" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."emergency_shift_history" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."qf_emergency_observation_config" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."qf_job_watch" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."qf_job_watch_history" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."qf_normal_offline_periods" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."qf_rate_limits" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."qf_warranty_claims" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."qf_warranty_history" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."qf_worker_job_watch_notices" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."qf_worker_leave_requests" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."qf_worker_rejection_events" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."quote_negotiation_history" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."quotes" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."request_translations" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."reviews" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."service_catalog" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."service_catalog_old_backup" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."service_requests" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."user_passes" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."users" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."worker_achievements" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."worker_bans" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."worker_bonuses" FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON TABLE public."workers" FROM PUBLIC, anon, authenticated, service_role;

GRANT MAINTAIN ON TABLE public."admins" TO "anon";

GRANT MAINTAIN, SELECT ON TABLE public."admins" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."admins" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."admins" TO "service_role";

GRANT MAINTAIN ON TABLE public."app_settings" TO "anon";

GRANT DELETE, INSERT, MAINTAIN, SELECT, UPDATE ON TABLE public."app_settings" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."app_settings" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."app_settings" TO "service_role";

GRANT MAINTAIN, SELECT ON TABLE public."areas" TO "anon";

GRANT MAINTAIN, SELECT ON TABLE public."areas" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."areas" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."areas" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."booking_otp_attempts" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."booking_otp_attempts" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."booking_private_otps" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."booking_private_otps" TO "service_role";

GRANT MAINTAIN ON TABLE public."bookings" TO "anon";

GRANT MAINTAIN, SELECT, UPDATE ON TABLE public."bookings" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."bookings" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."bookings" TO "service_role";

GRANT MAINTAIN, SELECT ON TABLE public."campaigns" TO "anon";

GRANT DELETE, INSERT, MAINTAIN, SELECT, UPDATE ON TABLE public."campaigns" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."campaigns" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."campaigns" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."customer_favourites" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."customer_favourites" TO "service_role";

GRANT MAINTAIN ON TABLE public."disputes" TO "anon";

GRANT DELETE, MAINTAIN, SELECT, UPDATE ON TABLE public."disputes" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."disputes" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."disputes" TO "service_role";

GRANT SELECT ON TABLE public."emergency_activity_logs" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."emergency_activity_logs" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."emergency_activity_logs" TO "service_role";

GRANT SELECT ON TABLE public."emergency_disciplinary_records" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."emergency_disciplinary_records" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."emergency_disciplinary_records" TO "service_role";

GRANT SELECT ON TABLE public."emergency_reinstatement_history" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."emergency_reinstatement_history" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."emergency_reinstatement_history" TO "service_role";

GRANT SELECT ON TABLE public."emergency_shift_history" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."emergency_shift_history" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."emergency_shift_history" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."qf_emergency_observation_config" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."qf_emergency_observation_config" TO "service_role";

GRANT SELECT ON TABLE public."qf_job_watch" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."qf_job_watch" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."qf_job_watch" TO "service_role";

GRANT SELECT ON TABLE public."qf_job_watch_history" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."qf_job_watch_history" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."qf_job_watch_history" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."qf_normal_offline_periods" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."qf_normal_offline_periods" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."qf_rate_limits" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."qf_rate_limits" TO "service_role";

GRANT SELECT ON TABLE public."qf_warranty_claims" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."qf_warranty_claims" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."qf_warranty_claims" TO "service_role";

GRANT SELECT ON TABLE public."qf_warranty_history" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."qf_warranty_history" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."qf_warranty_history" TO "service_role";

GRANT SELECT ON TABLE public."qf_worker_job_watch_notices" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."qf_worker_job_watch_notices" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."qf_worker_job_watch_notices" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."qf_worker_leave_requests" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."qf_worker_leave_requests" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."qf_worker_rejection_events" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."qf_worker_rejection_events" TO "service_role";

GRANT SELECT ON TABLE public."quote_negotiation_history" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."quote_negotiation_history" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."quote_negotiation_history" TO "service_role";

GRANT MAINTAIN ON TABLE public."quotes" TO "anon";

GRANT MAINTAIN, SELECT ON TABLE public."quotes" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."quotes" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."quotes" TO "service_role";

GRANT MAINTAIN ON TABLE public."request_translations" TO "anon";

GRANT MAINTAIN, SELECT ON TABLE public."request_translations" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."request_translations" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."request_translations" TO "service_role";

GRANT MAINTAIN ON TABLE public."reviews" TO "anon";

GRANT MAINTAIN, SELECT ON TABLE public."reviews" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."reviews" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."reviews" TO "service_role";

GRANT MAINTAIN ON TABLE public."service_catalog" TO "anon";

GRANT DELETE, INSERT, MAINTAIN, SELECT, UPDATE ON TABLE public."service_catalog" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."service_catalog" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."service_catalog" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."service_catalog_old_backup" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."service_catalog_old_backup" TO "service_role";

GRANT MAINTAIN ON TABLE public."service_requests" TO "anon";

GRANT MAINTAIN, SELECT ON TABLE public."service_requests" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."service_requests" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."service_requests" TO "service_role";

GRANT MAINTAIN ON TABLE public."user_passes" TO "anon";

GRANT DELETE, INSERT, MAINTAIN, SELECT, UPDATE ON TABLE public."user_passes" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."user_passes" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."user_passes" TO "service_role";

GRANT MAINTAIN ON TABLE public."users" TO "anon";

GRANT DELETE, INSERT, MAINTAIN, SELECT, UPDATE ON TABLE public."users" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."users" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."users" TO "service_role";

GRANT MAINTAIN ON TABLE public."worker_achievements" TO "anon";

GRANT DELETE, INSERT, MAINTAIN, SELECT, UPDATE ON TABLE public."worker_achievements" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."worker_achievements" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."worker_achievements" TO "service_role";

GRANT MAINTAIN ON TABLE public."worker_bans" TO "anon";

GRANT DELETE, INSERT, MAINTAIN, SELECT, UPDATE ON TABLE public."worker_bans" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."worker_bans" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."worker_bans" TO "service_role";

GRANT MAINTAIN ON TABLE public."worker_bonuses" TO "anon";

GRANT MAINTAIN, SELECT ON TABLE public."worker_bonuses" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."worker_bonuses" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."worker_bonuses" TO "service_role";

GRANT MAINTAIN ON TABLE public."workers" TO "anon";

GRANT DELETE, INSERT, MAINTAIN, SELECT, UPDATE ON TABLE public."workers" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."workers" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."workers" TO "service_role";

GRANT SELECT ("qf_paid_at") ON TABLE public."bookings" TO "authenticated";

GRANT INSERT ("booking_id") ON TABLE public."disputes" TO "authenticated";

GRANT INSERT ("description") ON TABLE public."disputes" TO "authenticated";

GRANT INSERT ("reason") ON TABLE public."disputes" TO "authenticated";

GRANT INSERT ("user_id") ON TABLE public."disputes" TO "authenticated";

GRANT INSERT ("worker_id") ON TABLE public."disputes" TO "authenticated";

GRANT SELECT ("area") ON TABLE public."workers" TO "authenticated";

GRANT SELECT ("bio") ON TABLE public."workers" TO "authenticated";

GRANT SELECT ("emergency_available") ON TABLE public."workers" TO "authenticated";

GRANT SELECT ("exp") ON TABLE public."workers" TO "authenticated";

GRANT SELECT ("id") ON TABLE public."workers" TO "authenticated";

GRANT SELECT ("is_available") ON TABLE public."workers" TO "authenticated";

GRANT SELECT ("lat") ON TABLE public."workers" TO "authenticated";

GRANT SELECT ("lng") ON TABLE public."workers" TO "authenticated";

GRANT SELECT ("name") ON TABLE public."workers" TO "authenticated";

GRANT SELECT ("price") ON TABLE public."workers" TO "authenticated";

GRANT SELECT ("profile_photo_url") ON TABLE public."workers" TO "authenticated";

GRANT SELECT ("radius") ON TABLE public."workers" TO "authenticated";

GRANT SELECT ("rating") ON TABLE public."workers" TO "authenticated";

GRANT SELECT ("skill") ON TABLE public."workers" TO "authenticated";

GRANT SELECT ("total_jobs") ON TABLE public."workers" TO "authenticated";

GRANT SELECT ("worker_score") ON TABLE public."workers" TO "authenticated";

REVOKE ALL PRIVILEGES ON SEQUENCE public."admins_id_seq" FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT, UPDATE, USAGE ON SEQUENCE public."admins_id_seq" TO "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE public."admins_id_seq" TO "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE public."admins_id_seq" TO "service_role";

REVOKE ALL PRIVILEGES ON SEQUENCE public."areas_id_seq" FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT, UPDATE, USAGE ON SEQUENCE public."areas_id_seq" TO "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE public."areas_id_seq" TO "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE public."areas_id_seq" TO "service_role";

REVOKE ALL PRIVILEGES ON SEQUENCE public."campaigns_id_seq" FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT, UPDATE, USAGE ON SEQUENCE public."campaigns_id_seq" TO "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE public."campaigns_id_seq" TO "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE public."campaigns_id_seq" TO "service_role";

REVOKE ALL PRIVILEGES ON SEQUENCE public."emergency_activity_logs_id_seq" FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT, UPDATE, USAGE ON SEQUENCE public."emergency_activity_logs_id_seq" TO "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE public."emergency_activity_logs_id_seq" TO "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE public."emergency_activity_logs_id_seq" TO "service_role";

REVOKE ALL PRIVILEGES ON SEQUENCE public."qf_normal_offline_periods_id_seq" FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT, UPDATE, USAGE ON SEQUENCE public."qf_normal_offline_periods_id_seq" TO "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE public."qf_normal_offline_periods_id_seq" TO "anon";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE public."qf_normal_offline_periods_id_seq" TO "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE public."qf_normal_offline_periods_id_seq" TO "service_role";

REVOKE ALL PRIVILEGES ON SEQUENCE public."quote_negotiation_history_id_seq" FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT, UPDATE, USAGE ON SEQUENCE public."quote_negotiation_history_id_seq" TO "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE public."quote_negotiation_history_id_seq" TO "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE public."quote_negotiation_history_id_seq" TO "service_role";

REVOKE ALL PRIVILEGES ON SEQUENCE public."service_catalog_id_seq" FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT, UPDATE, USAGE ON SEQUENCE public."service_catalog_id_seq" TO "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE public."service_catalog_id_seq" TO "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE public."service_catalog_id_seq" TO "service_role";

REVOKE ALL PRIVILEGES ON SEQUENCE public."user_passes_id_seq" FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT, UPDATE, USAGE ON SEQUENCE public."user_passes_id_seq" TO "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE public."user_passes_id_seq" TO "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE public."user_passes_id_seq" TO "service_role";

REVOKE ALL PRIVILEGES ON SEQUENCE public."worker_achievements_id_seq" FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT, UPDATE, USAGE ON SEQUENCE public."worker_achievements_id_seq" TO "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE public."worker_achievements_id_seq" TO "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE public."worker_achievements_id_seq" TO "service_role";

REVOKE ALL PRIVILEGES ON FUNCTION public."_haversine_km"(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."accept_booking"(p_booking_id text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."accept_quote"(p_quote_id uuid, p_expected_amount integer) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."acknowledge_quickcoins_reward"(p_booking_id text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."activate_pass"(p_campaign_id bigint) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."award_quickcoins"(p_booking_id text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."can_read_quote_history"(p_quote_id uuid) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."can_read_request_translation"(p_request_id uuid, p_lang text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."cancel_accepted_booking"(p_booking_id text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."cancel_booking_by_customer"(p_booking_id text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."cancel_request"(p_request_id uuid) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."check_booking_otp_attempt"(p_booking_id text, p_otp_type text, p_correct boolean) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."confirm_quote_booking"(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."consume_pass_on_completion"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."consume_pass_visit"(p_booking_id text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."counter_quote"(p_quote_id uuid, p_offer integer, p_expected_amount integer) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."create_booking"(p_id text, p_worker_id uuid, p_worker_role text, p_worker_emoji text, p_item_name text, p_is_emergency boolean, p_is_advance boolean, p_date text, p_time text, p_address text, p_notes text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_payment_method text, p_pass_id bigint, p_price integer, p_base_price integer, p_coins_redeemed integer, p_quantity integer, p_job_size text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."create_next_recurring_request"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."credit_quickcoins_on_completion"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."current_availability_shift"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."customer_decline_quote"(p_quote_id uuid) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."enforce_achievement_catalog"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."enforce_booking_insert_integrity"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."enforce_booking_insert_via_rpc"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."enforce_booking_update_boundaries"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."enforce_exclusive_account_role"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."enforce_quote_price_limits"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."exclude_ineligible_emergency_shifts"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."expected_base_price"(p_skill text, p_service text, p_qty integer, p_emergency boolean, p_size text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."finalize_emergency_shift_history"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."get_available_jobs"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."get_customer_area_worker_distances"(p_area_id bigint, p_role text, p_emergency_only boolean) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."get_customer_quote_distances"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."get_customer_quote_route_points"(p_quote_id uuid) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."get_customer_requests"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."get_customer_worker_profiles"(p_worker_ids uuid[], p_role text, p_available_only boolean) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."get_customer_worker_stats"(p_worker_ids uuid[]) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."get_emergency_disciplinary_state"(p_worker_id uuid) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."get_my_booking_otps"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."get_preferred_booking_offer"(p_booking_id text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."get_private_quote_route_points"(p_quote_id uuid, p_customer_id uuid) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."get_setting_num"(p_key text, p_default numeric) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."get_worker_booking_customer_contacts"(p_customer_ids uuid[]) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."get_worker_positive_tags"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."get_worker_requests"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."get_worker_requests_with_preference"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."get_worker_stats"(p_worker_id uuid) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."get_worker_stats_bulk"(p_worker_ids uuid[]) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."guard_booking_lifecycle_update"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."guard_booking_recurrence"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."guard_booking_review_update"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."handle_new_user"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."handle_review_streak"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."initialize_emergency_shift_history"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."is_admin"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."is_emergency_hours"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."is_request_owner"(p_request_id uuid) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."is_worker_location_fresh"(p_lat double precision, p_lng double precision, p_updated_at timestamp with time zone) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."log_emergency_toggle_change"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."monitor_emergency_worker_reachability"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."normalize_phone"(p text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."post_preferred_request"(p_booking_id text, p_expected_fee integer, p_category text, p_description text, p_date text, p_time text, p_address text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_is_emergency boolean) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."post_request"(p_category text, p_description text, p_date text, p_time text, p_address text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_is_emergency boolean, p_payment_method text, p_recurrence text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."preserve_active_worker_ban"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."prevent_admin_role_on_insert"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."prevent_cross_role_phone_reuse"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."prevent_direct_pass_tampering"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."prevent_past_scheduled_date"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."prevent_quickcoins_tampering"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."prevent_role_self_escalation"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."prevent_worker_stat_tampering"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."protect_booking_immutable_fields"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."protect_initial_disciplinary_ban"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."protect_quickcoins_reward_fields"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."protect_worker_current_location"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."protect_worker_emergency_revocation"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."protect_worker_initial_stats"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."protect_worker_sensitive_columns"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."protect_worker_shift_fields"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_acknowledge_job_watch_notice"(p_notice_id uuid) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_admin_emergency_review_queue"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_admin_job_watch"(p_filter text, p_limit integer, p_offset integer) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_apply_loyalty_revision"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_booking_earning"(p_booking bookings, p_new_base integer) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_booking_revision_amounts"(p_booking bookings, p_new_quote integer) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_can_view_request_photo"(p_request_id uuid) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_clean_breakdown"(p jsonb) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_close_emergency_observation_cycle"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_confirm_quote_booking_loyalty"(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer, p_expected_loyalty integer) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_confirm_visit_charge"(p_booking_id text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_decline_preferred_request"(p_request_id uuid) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_decline_price_adjustment"(p_booking_id text, p_revision_id uuid, p_reason text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_effective_priority_delay"(p_worker_id uuid, p_score numeric, p_completed_jobs integer) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_emergency_cycle_start"(p_worker_id uuid) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_emergency_leave_overlap"(p_worker_id uuid, p_start timestamp with time zone, p_end timestamp with time zone, p_status text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_emergency_observation_count"(p_worker_id uuid, p_shift_end timestamp with time zone) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_emergency_review_eligible"(p_shift_id uuid) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_enforce_worker_leave"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_final_price_ready"(b bookings) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_followup_risk_flags"(p_customer_completed boolean, p_worker_completed boolean) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_get_emergency_observation"(p_worker_id uuid) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_guard_booking_history_hide"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_guard_emergency_discipline"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_guard_paid_at"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_guard_pricing_snapshot"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_guard_workload_revision"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_is_suspicious_increase"(p_old_service integer, p_new_service integer) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_list_favourites"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_list_worker_leaves"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_loyalty_cap"(p_base_price integer, p_is_emergency boolean, p_quickcoins_discount integer) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_loyalty_countable"(p_booking bookings) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_loyalty_preview"(p_quote_id uuid, p_pass_id bigint, p_coins_redeemed integer) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_loyalty_reserved_amount"(p_status text, p_discount integer) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_loyalty_state"(p_user_id uuid) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_loyalty_status"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_loyalty_total_reward"(p_completed integer) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_my_job_watch_followup"(p_booking_id text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_normal_offline_penalty"(p_worker_id uuid) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_pay_booking"(p_booking_id text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_preference_fee"(p_category text, p_emergency boolean) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_preferred_quote_fallback"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_priority_delay"(p_score numeric) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_progressive_earning"(p_service_amount numeric, p_is_emergency boolean, p_visit_fee numeric, p_normal_share numeric, p_emergency_share numeric, p_preference_fee numeric) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_propose_final_itemized"(p_booking_id text, p_breakdown jsonb, p_reason text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_propose_price_adjustment"(p_booking_id text, p_breakdown jsonb, p_reason text, p_evidence_path text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_rate_limit_hit"(p_user uuid, p_bucket text, p_max integer, p_window_secs integer) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_release_preferred_request"(p_request_id uuid, p_reason text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_request_priority_allowed"(p_request_id uuid) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_request_warranty"(p_booking_id text, p_description text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_resolve_job_watch"(p_booking_id text, p_decision text, p_admin_note text, p_action text, p_suspend_hours integer, p_worker_notice text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_review_job_watch"(p_booking_id text, p_decision text, p_admin_note text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_review_worker_leave"(p_leave_id uuid, p_decision text, p_remarks text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_seed_booking_worker_location"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_set_favourite"(p_booking_id text, p_saved boolean) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_set_job_watch_investigation"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_set_preference_deadline"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_submit_job_watch_followup"(p_booking_id text, p_service_completed boolean, p_reason text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_submit_worker_leave"(p_from_date date, p_to_date date, p_reason text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_sync_preferred_fallback"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_sync_worker_leaves"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_track_normal_offline"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_update_warranty"(p_claim_id uuid, p_action text, p_note text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_warranty_eligible"(p_booking bookings, p_now timestamp with time zone) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_warranty_info"(p_booking_id text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_warranty_next_status"(p_role text, p_current_status text, p_action text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_worker_on_approved_leave"(p_worker_id uuid, p_at timestamp with time zone) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_worker_rejection_penalty"(p_worker_id uuid) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_workload_amounts"(p_base integer, p_price integer, p_preference integer, p_discount integer, p_milestone integer, p_share numeric, p_multiplier numeric, p_extra integer) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."qf_workload_revision"(p_booking_id text, p_action text, p_revision_id uuid, p_extra integer, p_reason text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."quickcoins_redemption_value"(p_coins integer) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."record_emergency_activity"(p_worker_id uuid, p_event_type text, p_event_source text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."record_quote_negotiation"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."record_worker_session_activity"(p_event_type text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."reinstate_emergency_eligibility"(p_worker_id uuid, p_reason text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."reject_booking"(p_booking_id text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."requote_itemized"(p_quote_id uuid, p_expected_offer integer, p_breakdown jsonb) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."review_emergency_violation"(p_shift_id uuid, p_decision text, p_reason text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."set_worker_availability"(p_emergency boolean, p_online boolean) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."store_booking_private_otps"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."submit_booking_review"(p_booking_id text, p_rating integer, p_comment text, p_tags text[]) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."submit_quote"(p_request_id uuid, p_amount integer) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."submit_quote_itemized"(p_request_id uuid, p_breakdown jsonb) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."sync_emergency_availability_tracking"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."sync_emergency_disciplinary_ban"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."sync_worker_availability_shifts"() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."update_worker_location"(p_lat double precision, p_lng double precision) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."verify_arrival_otp"(p_booking_id text, p_entered_otp text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."verify_arrival_otp_customer"(p_booking_id text, p_entered_otp text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."verify_completion_otp"(p_booking_id text, p_entered_otp text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."verify_completion_otp_customer"(p_booking_id text, p_entered_otp text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."withdraw_quote"(p_quote_id uuid) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."worker_can_see_request"(p_category text, p_lat double precision, p_lng double precision) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."worker_currently_available"(p_worker workers) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."worker_has_quoted"(p_request_id uuid) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."worker_matches_category"(p_category text) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."worker_respond_quote"(p_quote_id uuid, p_action text, p_expected_offer integer, p_new_amount integer) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public."worker_shift_eligible"(p_worker workers, p_is_emergency boolean) FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public."_haversine_km"(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision) TO PUBLIC;

GRANT EXECUTE ON FUNCTION public."_haversine_km"(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision) TO "anon";

GRANT EXECUTE ON FUNCTION public."_haversine_km"(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."_haversine_km"(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision) TO "postgres";

GRANT EXECUTE ON FUNCTION public."_haversine_km"(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision) TO "service_role";

GRANT EXECUTE ON FUNCTION public."accept_booking"(p_booking_id text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."accept_booking"(p_booking_id text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."accept_booking"(p_booking_id text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."accept_quote"(p_quote_id uuid, p_expected_amount integer) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."accept_quote"(p_quote_id uuid, p_expected_amount integer) TO "postgres";

GRANT EXECUTE ON FUNCTION public."accept_quote"(p_quote_id uuid, p_expected_amount integer) TO "service_role";

GRANT EXECUTE ON FUNCTION public."acknowledge_quickcoins_reward"(p_booking_id text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."acknowledge_quickcoins_reward"(p_booking_id text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."acknowledge_quickcoins_reward"(p_booking_id text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."activate_pass"(p_campaign_id bigint) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."activate_pass"(p_campaign_id bigint) TO "postgres";

GRANT EXECUTE ON FUNCTION public."activate_pass"(p_campaign_id bigint) TO "service_role";

GRANT EXECUTE ON FUNCTION public."award_quickcoins"(p_booking_id text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."award_quickcoins"(p_booking_id text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."can_read_quote_history"(p_quote_id uuid) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."can_read_quote_history"(p_quote_id uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION public."can_read_quote_history"(p_quote_id uuid) TO "service_role";

GRANT EXECUTE ON FUNCTION public."can_read_request_translation"(p_request_id uuid, p_lang text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."can_read_request_translation"(p_request_id uuid, p_lang text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."can_read_request_translation"(p_request_id uuid, p_lang text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."cancel_accepted_booking"(p_booking_id text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."cancel_accepted_booking"(p_booking_id text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."cancel_accepted_booking"(p_booking_id text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."cancel_booking_by_customer"(p_booking_id text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."cancel_booking_by_customer"(p_booking_id text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."cancel_booking_by_customer"(p_booking_id text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."cancel_request"(p_request_id uuid) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."cancel_request"(p_request_id uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION public."cancel_request"(p_request_id uuid) TO "service_role";

GRANT EXECUTE ON FUNCTION public."check_booking_otp_attempt"(p_booking_id text, p_otp_type text, p_correct boolean) TO "postgres";

GRANT EXECUTE ON FUNCTION public."check_booking_otp_attempt"(p_booking_id text, p_otp_type text, p_correct boolean) TO "service_role";

GRANT EXECUTE ON FUNCTION public."confirm_quote_booking"(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."confirm_quote_booking"(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer) TO "postgres";

GRANT EXECUTE ON FUNCTION public."confirm_quote_booking"(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer) TO "service_role";

GRANT EXECUTE ON FUNCTION public."consume_pass_on_completion"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."consume_pass_on_completion"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."consume_pass_visit"(p_booking_id text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."consume_pass_visit"(p_booking_id text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."consume_pass_visit"(p_booking_id text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."counter_quote"(p_quote_id uuid, p_offer integer, p_expected_amount integer) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."counter_quote"(p_quote_id uuid, p_offer integer, p_expected_amount integer) TO "postgres";

GRANT EXECUTE ON FUNCTION public."counter_quote"(p_quote_id uuid, p_offer integer, p_expected_amount integer) TO "service_role";

GRANT EXECUTE ON FUNCTION public."create_booking"(p_id text, p_worker_id uuid, p_worker_role text, p_worker_emoji text, p_item_name text, p_is_emergency boolean, p_is_advance boolean, p_date text, p_time text, p_address text, p_notes text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_payment_method text, p_pass_id bigint, p_price integer, p_base_price integer, p_coins_redeemed integer, p_quantity integer, p_job_size text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."create_booking"(p_id text, p_worker_id uuid, p_worker_role text, p_worker_emoji text, p_item_name text, p_is_emergency boolean, p_is_advance boolean, p_date text, p_time text, p_address text, p_notes text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_payment_method text, p_pass_id bigint, p_price integer, p_base_price integer, p_coins_redeemed integer, p_quantity integer, p_job_size text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."create_booking"(p_id text, p_worker_id uuid, p_worker_role text, p_worker_emoji text, p_item_name text, p_is_emergency boolean, p_is_advance boolean, p_date text, p_time text, p_address text, p_notes text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_payment_method text, p_pass_id bigint, p_price integer, p_base_price integer, p_coins_redeemed integer, p_quantity integer, p_job_size text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."create_next_recurring_request"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."create_next_recurring_request"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."credit_quickcoins_on_completion"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."credit_quickcoins_on_completion"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."current_availability_shift"() TO PUBLIC;

GRANT EXECUTE ON FUNCTION public."current_availability_shift"() TO "anon";

GRANT EXECUTE ON FUNCTION public."current_availability_shift"() TO "authenticated";

GRANT EXECUTE ON FUNCTION public."current_availability_shift"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."current_availability_shift"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."customer_decline_quote"(p_quote_id uuid) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."customer_decline_quote"(p_quote_id uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION public."customer_decline_quote"(p_quote_id uuid) TO "service_role";

GRANT EXECUTE ON FUNCTION public."enforce_achievement_catalog"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."enforce_achievement_catalog"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."enforce_booking_insert_integrity"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."enforce_booking_insert_integrity"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."enforce_booking_insert_via_rpc"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."enforce_booking_insert_via_rpc"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."enforce_booking_update_boundaries"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."enforce_booking_update_boundaries"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."enforce_exclusive_account_role"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."enforce_quote_price_limits"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."enforce_quote_price_limits"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."exclude_ineligible_emergency_shifts"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."exclude_ineligible_emergency_shifts"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."expected_base_price"(p_skill text, p_service text, p_qty integer, p_emergency boolean, p_size text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."expected_base_price"(p_skill text, p_service text, p_qty integer, p_emergency boolean, p_size text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."expected_base_price"(p_skill text, p_service text, p_qty integer, p_emergency boolean, p_size text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."finalize_emergency_shift_history"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."finalize_emergency_shift_history"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."get_available_jobs"() TO "authenticated";

GRANT EXECUTE ON FUNCTION public."get_available_jobs"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."get_available_jobs"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."get_customer_area_worker_distances"(p_area_id bigint, p_role text, p_emergency_only boolean) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."get_customer_area_worker_distances"(p_area_id bigint, p_role text, p_emergency_only boolean) TO "postgres";

GRANT EXECUTE ON FUNCTION public."get_customer_area_worker_distances"(p_area_id bigint, p_role text, p_emergency_only boolean) TO "service_role";

GRANT EXECUTE ON FUNCTION public."get_customer_quote_distances"() TO "authenticated";

GRANT EXECUTE ON FUNCTION public."get_customer_quote_distances"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."get_customer_quote_distances"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."get_customer_quote_route_points"(p_quote_id uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION public."get_customer_quote_route_points"(p_quote_id uuid) TO "service_role";

GRANT EXECUTE ON FUNCTION public."get_customer_requests"() TO "authenticated";

GRANT EXECUTE ON FUNCTION public."get_customer_requests"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."get_customer_requests"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."get_customer_worker_profiles"(p_worker_ids uuid[], p_role text, p_available_only boolean) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."get_customer_worker_profiles"(p_worker_ids uuid[], p_role text, p_available_only boolean) TO "postgres";

GRANT EXECUTE ON FUNCTION public."get_customer_worker_profiles"(p_worker_ids uuid[], p_role text, p_available_only boolean) TO "service_role";

GRANT EXECUTE ON FUNCTION public."get_customer_worker_stats"(p_worker_ids uuid[]) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."get_customer_worker_stats"(p_worker_ids uuid[]) TO "postgres";

GRANT EXECUTE ON FUNCTION public."get_customer_worker_stats"(p_worker_ids uuid[]) TO "service_role";

GRANT EXECUTE ON FUNCTION public."get_emergency_disciplinary_state"(p_worker_id uuid) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."get_emergency_disciplinary_state"(p_worker_id uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION public."get_emergency_disciplinary_state"(p_worker_id uuid) TO "service_role";

GRANT EXECUTE ON FUNCTION public."get_my_booking_otps"() TO "authenticated";

GRANT EXECUTE ON FUNCTION public."get_my_booking_otps"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."get_my_booking_otps"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."get_preferred_booking_offer"(p_booking_id text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."get_preferred_booking_offer"(p_booking_id text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."get_preferred_booking_offer"(p_booking_id text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."get_private_quote_route_points"(p_quote_id uuid, p_customer_id uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION public."get_private_quote_route_points"(p_quote_id uuid, p_customer_id uuid) TO "service_role";

GRANT EXECUTE ON FUNCTION public."get_setting_num"(p_key text, p_default numeric) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."get_setting_num"(p_key text, p_default numeric) TO "postgres";

GRANT EXECUTE ON FUNCTION public."get_setting_num"(p_key text, p_default numeric) TO "service_role";

GRANT EXECUTE ON FUNCTION public."get_worker_booking_customer_contacts"(p_customer_ids uuid[]) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."get_worker_booking_customer_contacts"(p_customer_ids uuid[]) TO "postgres";

GRANT EXECUTE ON FUNCTION public."get_worker_booking_customer_contacts"(p_customer_ids uuid[]) TO "service_role";

GRANT EXECUTE ON FUNCTION public."get_worker_positive_tags"() TO "authenticated";

GRANT EXECUTE ON FUNCTION public."get_worker_positive_tags"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."get_worker_positive_tags"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."get_worker_requests"() TO "authenticated";

GRANT EXECUTE ON FUNCTION public."get_worker_requests"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."get_worker_requests"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."get_worker_requests_with_preference"() TO "authenticated";

GRANT EXECUTE ON FUNCTION public."get_worker_requests_with_preference"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."get_worker_requests_with_preference"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."get_worker_stats"(p_worker_id uuid) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."get_worker_stats"(p_worker_id uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION public."get_worker_stats"(p_worker_id uuid) TO "service_role";

GRANT EXECUTE ON FUNCTION public."get_worker_stats_bulk"(p_worker_ids uuid[]) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."get_worker_stats_bulk"(p_worker_ids uuid[]) TO "postgres";

GRANT EXECUTE ON FUNCTION public."get_worker_stats_bulk"(p_worker_ids uuid[]) TO "service_role";

GRANT EXECUTE ON FUNCTION public."guard_booking_lifecycle_update"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."guard_booking_lifecycle_update"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."guard_booking_recurrence"() TO PUBLIC;

GRANT EXECUTE ON FUNCTION public."guard_booking_recurrence"() TO "anon";

GRANT EXECUTE ON FUNCTION public."guard_booking_recurrence"() TO "authenticated";

GRANT EXECUTE ON FUNCTION public."guard_booking_recurrence"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."guard_booking_recurrence"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."guard_booking_review_update"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."guard_booking_review_update"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."handle_new_user"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."handle_new_user"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."handle_review_streak"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."handle_review_streak"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."initialize_emergency_shift_history"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."initialize_emergency_shift_history"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."is_admin"() TO "authenticated";

GRANT EXECUTE ON FUNCTION public."is_admin"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."is_admin"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."is_emergency_hours"() TO PUBLIC;

GRANT EXECUTE ON FUNCTION public."is_emergency_hours"() TO "anon";

GRANT EXECUTE ON FUNCTION public."is_emergency_hours"() TO "authenticated";

GRANT EXECUTE ON FUNCTION public."is_emergency_hours"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."is_emergency_hours"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."is_request_owner"(p_request_id uuid) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."is_request_owner"(p_request_id uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION public."is_request_owner"(p_request_id uuid) TO "service_role";

GRANT EXECUTE ON FUNCTION public."is_worker_location_fresh"(p_lat double precision, p_lng double precision, p_updated_at timestamp with time zone) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."is_worker_location_fresh"(p_lat double precision, p_lng double precision, p_updated_at timestamp with time zone) TO "postgres";

GRANT EXECUTE ON FUNCTION public."is_worker_location_fresh"(p_lat double precision, p_lng double precision, p_updated_at timestamp with time zone) TO "service_role";

GRANT EXECUTE ON FUNCTION public."log_emergency_toggle_change"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."log_emergency_toggle_change"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."monitor_emergency_worker_reachability"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."monitor_emergency_worker_reachability"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."normalize_phone"(p text) TO PUBLIC;

GRANT EXECUTE ON FUNCTION public."normalize_phone"(p text) TO "anon";

GRANT EXECUTE ON FUNCTION public."normalize_phone"(p text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."normalize_phone"(p text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."normalize_phone"(p text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."post_preferred_request"(p_booking_id text, p_expected_fee integer, p_category text, p_description text, p_date text, p_time text, p_address text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_is_emergency boolean) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."post_preferred_request"(p_booking_id text, p_expected_fee integer, p_category text, p_description text, p_date text, p_time text, p_address text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_is_emergency boolean) TO "postgres";

GRANT EXECUTE ON FUNCTION public."post_preferred_request"(p_booking_id text, p_expected_fee integer, p_category text, p_description text, p_date text, p_time text, p_address text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_is_emergency boolean) TO "service_role";

GRANT EXECUTE ON FUNCTION public."post_request"(p_category text, p_description text, p_date text, p_time text, p_address text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_is_emergency boolean, p_payment_method text, p_recurrence text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."post_request"(p_category text, p_description text, p_date text, p_time text, p_address text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_is_emergency boolean, p_payment_method text, p_recurrence text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."post_request"(p_category text, p_description text, p_date text, p_time text, p_address text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_is_emergency boolean, p_payment_method text, p_recurrence text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."preserve_active_worker_ban"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."preserve_active_worker_ban"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."prevent_admin_role_on_insert"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."prevent_admin_role_on_insert"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."prevent_cross_role_phone_reuse"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."prevent_cross_role_phone_reuse"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."prevent_direct_pass_tampering"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."prevent_direct_pass_tampering"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."prevent_past_scheduled_date"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."prevent_past_scheduled_date"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."prevent_quickcoins_tampering"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."prevent_quickcoins_tampering"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."prevent_role_self_escalation"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."prevent_role_self_escalation"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."prevent_worker_stat_tampering"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."prevent_worker_stat_tampering"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."protect_booking_immutable_fields"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."protect_booking_immutable_fields"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."protect_initial_disciplinary_ban"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."protect_initial_disciplinary_ban"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."protect_quickcoins_reward_fields"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."protect_quickcoins_reward_fields"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."protect_worker_current_location"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."protect_worker_current_location"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."protect_worker_emergency_revocation"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."protect_worker_emergency_revocation"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."protect_worker_initial_stats"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."protect_worker_initial_stats"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."protect_worker_sensitive_columns"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."protect_worker_sensitive_columns"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."protect_worker_shift_fields"() TO PUBLIC;

GRANT EXECUTE ON FUNCTION public."protect_worker_shift_fields"() TO "anon";

GRANT EXECUTE ON FUNCTION public."protect_worker_shift_fields"() TO "authenticated";

GRANT EXECUTE ON FUNCTION public."protect_worker_shift_fields"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."protect_worker_shift_fields"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_acknowledge_job_watch_notice"(p_notice_id uuid) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_acknowledge_job_watch_notice"(p_notice_id uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_acknowledge_job_watch_notice"(p_notice_id uuid) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_admin_emergency_review_queue"() TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_admin_emergency_review_queue"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_admin_emergency_review_queue"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_admin_job_watch"(p_filter text, p_limit integer, p_offset integer) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_admin_job_watch"(p_filter text, p_limit integer, p_offset integer) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_admin_job_watch"(p_filter text, p_limit integer, p_offset integer) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_apply_loyalty_revision"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_apply_loyalty_revision"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_booking_earning"(p_booking bookings, p_new_base integer) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_booking_earning"(p_booking bookings, p_new_base integer) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_booking_revision_amounts"(p_booking bookings, p_new_quote integer) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_booking_revision_amounts"(p_booking bookings, p_new_quote integer) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_can_view_request_photo"(p_request_id uuid) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_can_view_request_photo"(p_request_id uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_can_view_request_photo"(p_request_id uuid) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_clean_breakdown"(p jsonb) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_clean_breakdown"(p jsonb) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_close_emergency_observation_cycle"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_close_emergency_observation_cycle"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_confirm_quote_booking_loyalty"(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer, p_expected_loyalty integer) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_confirm_quote_booking_loyalty"(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer, p_expected_loyalty integer) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_confirm_quote_booking_loyalty"(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer, p_expected_loyalty integer) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_confirm_visit_charge"(p_booking_id text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_confirm_visit_charge"(p_booking_id text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_confirm_visit_charge"(p_booking_id text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_decline_preferred_request"(p_request_id uuid) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_decline_preferred_request"(p_request_id uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_decline_preferred_request"(p_request_id uuid) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_decline_price_adjustment"(p_booking_id text, p_revision_id uuid, p_reason text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_decline_price_adjustment"(p_booking_id text, p_revision_id uuid, p_reason text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_effective_priority_delay"(p_worker_id uuid, p_score numeric, p_completed_jobs integer) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_effective_priority_delay"(p_worker_id uuid, p_score numeric, p_completed_jobs integer) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_emergency_cycle_start"(p_worker_id uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_emergency_cycle_start"(p_worker_id uuid) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_emergency_leave_overlap"(p_worker_id uuid, p_start timestamp with time zone, p_end timestamp with time zone, p_status text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_emergency_leave_overlap"(p_worker_id uuid, p_start timestamp with time zone, p_end timestamp with time zone, p_status text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_emergency_observation_count"(p_worker_id uuid, p_shift_end timestamp with time zone) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_emergency_observation_count"(p_worker_id uuid, p_shift_end timestamp with time zone) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_emergency_review_eligible"(p_shift_id uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_emergency_review_eligible"(p_shift_id uuid) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_enforce_worker_leave"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_enforce_worker_leave"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_final_price_ready"(b bookings) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_final_price_ready"(b bookings) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_followup_risk_flags"(p_customer_completed boolean, p_worker_completed boolean) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_followup_risk_flags"(p_customer_completed boolean, p_worker_completed boolean) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_get_emergency_observation"(p_worker_id uuid) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_get_emergency_observation"(p_worker_id uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_get_emergency_observation"(p_worker_id uuid) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_guard_booking_history_hide"() TO PUBLIC;

GRANT EXECUTE ON FUNCTION public."qf_guard_booking_history_hide"() TO "anon";

GRANT EXECUTE ON FUNCTION public."qf_guard_booking_history_hide"() TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_guard_booking_history_hide"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_guard_booking_history_hide"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_guard_emergency_discipline"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_guard_emergency_discipline"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_guard_paid_at"() TO PUBLIC;

GRANT EXECUTE ON FUNCTION public."qf_guard_paid_at"() TO "anon";

GRANT EXECUTE ON FUNCTION public."qf_guard_paid_at"() TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_guard_paid_at"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_guard_paid_at"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_guard_pricing_snapshot"() TO PUBLIC;

GRANT EXECUTE ON FUNCTION public."qf_guard_pricing_snapshot"() TO "anon";

GRANT EXECUTE ON FUNCTION public."qf_guard_pricing_snapshot"() TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_guard_pricing_snapshot"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_guard_pricing_snapshot"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_guard_workload_revision"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_is_suspicious_increase"(p_old_service integer, p_new_service integer) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_is_suspicious_increase"(p_old_service integer, p_new_service integer) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_is_suspicious_increase"(p_old_service integer, p_new_service integer) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_list_favourites"() TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_list_favourites"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_list_favourites"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_list_worker_leaves"() TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_list_worker_leaves"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_list_worker_leaves"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_loyalty_cap"(p_base_price integer, p_is_emergency boolean, p_quickcoins_discount integer) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_loyalty_cap"(p_base_price integer, p_is_emergency boolean, p_quickcoins_discount integer) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_loyalty_countable"(p_booking bookings) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_loyalty_countable"(p_booking bookings) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_loyalty_preview"(p_quote_id uuid, p_pass_id bigint, p_coins_redeemed integer) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_loyalty_preview"(p_quote_id uuid, p_pass_id bigint, p_coins_redeemed integer) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_loyalty_preview"(p_quote_id uuid, p_pass_id bigint, p_coins_redeemed integer) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_loyalty_reserved_amount"(p_status text, p_discount integer) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_loyalty_reserved_amount"(p_status text, p_discount integer) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_loyalty_state"(p_user_id uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_loyalty_state"(p_user_id uuid) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_loyalty_status"() TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_loyalty_status"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_loyalty_status"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_loyalty_total_reward"(p_completed integer) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_loyalty_total_reward"(p_completed integer) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_my_job_watch_followup"(p_booking_id text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_my_job_watch_followup"(p_booking_id text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_my_job_watch_followup"(p_booking_id text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_normal_offline_penalty"(p_worker_id uuid) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_normal_offline_penalty"(p_worker_id uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_normal_offline_penalty"(p_worker_id uuid) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_pay_booking"(p_booking_id text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_pay_booking"(p_booking_id text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_pay_booking"(p_booking_id text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_preference_fee"(p_category text, p_emergency boolean) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_preference_fee"(p_category text, p_emergency boolean) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_preferred_quote_fallback"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_preferred_quote_fallback"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_priority_delay"(p_score numeric) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_priority_delay"(p_score numeric) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_progressive_earning"(p_service_amount numeric, p_is_emergency boolean, p_visit_fee numeric, p_normal_share numeric, p_emergency_share numeric, p_preference_fee numeric) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_progressive_earning"(p_service_amount numeric, p_is_emergency boolean, p_visit_fee numeric, p_normal_share numeric, p_emergency_share numeric, p_preference_fee numeric) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_propose_final_itemized"(p_booking_id text, p_breakdown jsonb, p_reason text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_propose_final_itemized"(p_booking_id text, p_breakdown jsonb, p_reason text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_propose_final_itemized"(p_booking_id text, p_breakdown jsonb, p_reason text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_propose_price_adjustment"(p_booking_id text, p_breakdown jsonb, p_reason text, p_evidence_path text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_propose_price_adjustment"(p_booking_id text, p_breakdown jsonb, p_reason text, p_evidence_path text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_propose_price_adjustment"(p_booking_id text, p_breakdown jsonb, p_reason text, p_evidence_path text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_rate_limit_hit"(p_user uuid, p_bucket text, p_max integer, p_window_secs integer) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_rate_limit_hit"(p_user uuid, p_bucket text, p_max integer, p_window_secs integer) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_release_preferred_request"(p_request_id uuid, p_reason text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_release_preferred_request"(p_request_id uuid, p_reason text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_request_priority_allowed"(p_request_id uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_request_priority_allowed"(p_request_id uuid) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_request_warranty"(p_booking_id text, p_description text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_request_warranty"(p_booking_id text, p_description text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_request_warranty"(p_booking_id text, p_description text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_resolve_job_watch"(p_booking_id text, p_decision text, p_admin_note text, p_action text, p_suspend_hours integer, p_worker_notice text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_resolve_job_watch"(p_booking_id text, p_decision text, p_admin_note text, p_action text, p_suspend_hours integer, p_worker_notice text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_resolve_job_watch"(p_booking_id text, p_decision text, p_admin_note text, p_action text, p_suspend_hours integer, p_worker_notice text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_review_job_watch"(p_booking_id text, p_decision text, p_admin_note text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_review_job_watch"(p_booking_id text, p_decision text, p_admin_note text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_review_job_watch"(p_booking_id text, p_decision text, p_admin_note text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_review_worker_leave"(p_leave_id uuid, p_decision text, p_remarks text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_review_worker_leave"(p_leave_id uuid, p_decision text, p_remarks text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_review_worker_leave"(p_leave_id uuid, p_decision text, p_remarks text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_seed_booking_worker_location"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_seed_booking_worker_location"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_set_favourite"(p_booking_id text, p_saved boolean) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_set_favourite"(p_booking_id text, p_saved boolean) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_set_favourite"(p_booking_id text, p_saved boolean) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_set_job_watch_investigation"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_set_job_watch_investigation"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_set_preference_deadline"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_set_preference_deadline"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_submit_job_watch_followup"(p_booking_id text, p_service_completed boolean, p_reason text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_submit_job_watch_followup"(p_booking_id text, p_service_completed boolean, p_reason text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_submit_job_watch_followup"(p_booking_id text, p_service_completed boolean, p_reason text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_submit_worker_leave"(p_from_date date, p_to_date date, p_reason text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_submit_worker_leave"(p_from_date date, p_to_date date, p_reason text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_submit_worker_leave"(p_from_date date, p_to_date date, p_reason text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_sync_preferred_fallback"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_sync_preferred_fallback"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_sync_worker_leaves"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_sync_worker_leaves"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_track_normal_offline"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_track_normal_offline"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_update_warranty"(p_claim_id uuid, p_action text, p_note text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_update_warranty"(p_claim_id uuid, p_action text, p_note text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_update_warranty"(p_claim_id uuid, p_action text, p_note text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_warranty_eligible"(p_booking bookings, p_now timestamp with time zone) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_warranty_eligible"(p_booking bookings, p_now timestamp with time zone) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_warranty_info"(p_booking_id text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_warranty_info"(p_booking_id text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_warranty_info"(p_booking_id text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_warranty_next_status"(p_role text, p_current_status text, p_action text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_warranty_next_status"(p_role text, p_current_status text, p_action text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_worker_on_approved_leave"(p_worker_id uuid, p_at timestamp with time zone) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_worker_on_approved_leave"(p_worker_id uuid, p_at timestamp with time zone) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_worker_rejection_penalty"(p_worker_id uuid) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_worker_rejection_penalty"(p_worker_id uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_worker_rejection_penalty"(p_worker_id uuid) TO "service_role";

GRANT EXECUTE ON FUNCTION public."qf_workload_amounts"(p_base integer, p_price integer, p_preference integer, p_discount integer, p_milestone integer, p_share numeric, p_multiplier numeric, p_extra integer) TO "postgres";

GRANT EXECUTE ON FUNCTION public."qf_workload_revision"(p_booking_id text, p_action text, p_revision_id uuid, p_extra integer, p_reason text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."qf_workload_revision"(p_booking_id text, p_action text, p_revision_id uuid, p_extra integer, p_reason text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."quickcoins_redemption_value"(p_coins integer) TO PUBLIC;

GRANT EXECUTE ON FUNCTION public."quickcoins_redemption_value"(p_coins integer) TO "anon";

GRANT EXECUTE ON FUNCTION public."quickcoins_redemption_value"(p_coins integer) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."quickcoins_redemption_value"(p_coins integer) TO "postgres";

GRANT EXECUTE ON FUNCTION public."quickcoins_redemption_value"(p_coins integer) TO "service_role";

GRANT EXECUTE ON FUNCTION public."record_emergency_activity"(p_worker_id uuid, p_event_type text, p_event_source text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."record_emergency_activity"(p_worker_id uuid, p_event_type text, p_event_source text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."record_quote_negotiation"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."record_quote_negotiation"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."record_worker_session_activity"(p_event_type text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."record_worker_session_activity"(p_event_type text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."record_worker_session_activity"(p_event_type text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."reinstate_emergency_eligibility"(p_worker_id uuid, p_reason text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."reinstate_emergency_eligibility"(p_worker_id uuid, p_reason text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."reinstate_emergency_eligibility"(p_worker_id uuid, p_reason text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."reject_booking"(p_booking_id text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."reject_booking"(p_booking_id text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."reject_booking"(p_booking_id text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."requote_itemized"(p_quote_id uuid, p_expected_offer integer, p_breakdown jsonb) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."requote_itemized"(p_quote_id uuid, p_expected_offer integer, p_breakdown jsonb) TO "postgres";

GRANT EXECUTE ON FUNCTION public."requote_itemized"(p_quote_id uuid, p_expected_offer integer, p_breakdown jsonb) TO "service_role";

GRANT EXECUTE ON FUNCTION public."review_emergency_violation"(p_shift_id uuid, p_decision text, p_reason text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."review_emergency_violation"(p_shift_id uuid, p_decision text, p_reason text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."review_emergency_violation"(p_shift_id uuid, p_decision text, p_reason text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."set_worker_availability"(p_emergency boolean, p_online boolean) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."set_worker_availability"(p_emergency boolean, p_online boolean) TO "postgres";

GRANT EXECUTE ON FUNCTION public."set_worker_availability"(p_emergency boolean, p_online boolean) TO "service_role";

GRANT EXECUTE ON FUNCTION public."store_booking_private_otps"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."store_booking_private_otps"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."submit_booking_review"(p_booking_id text, p_rating integer, p_comment text, p_tags text[]) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."submit_booking_review"(p_booking_id text, p_rating integer, p_comment text, p_tags text[]) TO "postgres";

GRANT EXECUTE ON FUNCTION public."submit_booking_review"(p_booking_id text, p_rating integer, p_comment text, p_tags text[]) TO "service_role";

GRANT EXECUTE ON FUNCTION public."submit_quote"(p_request_id uuid, p_amount integer) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."submit_quote"(p_request_id uuid, p_amount integer) TO "postgres";

GRANT EXECUTE ON FUNCTION public."submit_quote"(p_request_id uuid, p_amount integer) TO "service_role";

GRANT EXECUTE ON FUNCTION public."submit_quote_itemized"(p_request_id uuid, p_breakdown jsonb) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."submit_quote_itemized"(p_request_id uuid, p_breakdown jsonb) TO "postgres";

GRANT EXECUTE ON FUNCTION public."submit_quote_itemized"(p_request_id uuid, p_breakdown jsonb) TO "service_role";

GRANT EXECUTE ON FUNCTION public."sync_emergency_availability_tracking"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."sync_emergency_availability_tracking"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."sync_emergency_disciplinary_ban"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."sync_emergency_disciplinary_ban"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."sync_worker_availability_shifts"() TO "postgres";

GRANT EXECUTE ON FUNCTION public."sync_worker_availability_shifts"() TO "service_role";

GRANT EXECUTE ON FUNCTION public."update_worker_location"(p_lat double precision, p_lng double precision) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."update_worker_location"(p_lat double precision, p_lng double precision) TO "postgres";

GRANT EXECUTE ON FUNCTION public."update_worker_location"(p_lat double precision, p_lng double precision) TO "service_role";

GRANT EXECUTE ON FUNCTION public."verify_arrival_otp"(p_booking_id text, p_entered_otp text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."verify_arrival_otp"(p_booking_id text, p_entered_otp text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."verify_arrival_otp"(p_booking_id text, p_entered_otp text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."verify_arrival_otp_customer"(p_booking_id text, p_entered_otp text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."verify_arrival_otp_customer"(p_booking_id text, p_entered_otp text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."verify_completion_otp"(p_booking_id text, p_entered_otp text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."verify_completion_otp"(p_booking_id text, p_entered_otp text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."verify_completion_otp"(p_booking_id text, p_entered_otp text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."verify_completion_otp_customer"(p_booking_id text, p_entered_otp text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."verify_completion_otp_customer"(p_booking_id text, p_entered_otp text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."withdraw_quote"(p_quote_id uuid) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."withdraw_quote"(p_quote_id uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION public."withdraw_quote"(p_quote_id uuid) TO "service_role";

GRANT EXECUTE ON FUNCTION public."worker_can_see_request"(p_category text, p_lat double precision, p_lng double precision) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."worker_can_see_request"(p_category text, p_lat double precision, p_lng double precision) TO "postgres";

GRANT EXECUTE ON FUNCTION public."worker_can_see_request"(p_category text, p_lat double precision, p_lng double precision) TO "service_role";

GRANT EXECUTE ON FUNCTION public."worker_currently_available"(p_worker workers) TO PUBLIC;

GRANT EXECUTE ON FUNCTION public."worker_currently_available"(p_worker workers) TO "anon";

GRANT EXECUTE ON FUNCTION public."worker_currently_available"(p_worker workers) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."worker_currently_available"(p_worker workers) TO "postgres";

GRANT EXECUTE ON FUNCTION public."worker_currently_available"(p_worker workers) TO "service_role";

GRANT EXECUTE ON FUNCTION public."worker_has_quoted"(p_request_id uuid) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."worker_has_quoted"(p_request_id uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION public."worker_has_quoted"(p_request_id uuid) TO "service_role";

GRANT EXECUTE ON FUNCTION public."worker_matches_category"(p_category text) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."worker_matches_category"(p_category text) TO "postgres";

GRANT EXECUTE ON FUNCTION public."worker_matches_category"(p_category text) TO "service_role";

GRANT EXECUTE ON FUNCTION public."worker_respond_quote"(p_quote_id uuid, p_action text, p_expected_offer integer, p_new_amount integer) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."worker_respond_quote"(p_quote_id uuid, p_action text, p_expected_offer integer, p_new_amount integer) TO "postgres";

GRANT EXECUTE ON FUNCTION public."worker_respond_quote"(p_quote_id uuid, p_action text, p_expected_offer integer, p_new_amount integer) TO "service_role";

GRANT EXECUTE ON FUNCTION public."worker_shift_eligible"(p_worker workers, p_is_emergency boolean) TO "authenticated";

GRANT EXECUTE ON FUNCTION public."worker_shift_eligible"(p_worker workers, p_is_emergency boolean) TO "postgres";

GRANT EXECUTE ON FUNCTION public."worker_shift_eligible"(p_worker workers, p_is_emergency boolean) TO "service_role";

ALTER PUBLICATION "supabase_realtime" ADD TABLE "public"."bookings";

ALTER PUBLICATION "supabase_realtime" ADD TABLE "public"."disputes";

ALTER PUBLICATION "supabase_realtime" ADD TABLE "public"."quote_negotiation_history";

ALTER PUBLICATION "supabase_realtime" ADD TABLE "public"."quotes";

ALTER PUBLICATION "supabase_realtime" ADD TABLE "public"."reviews";

ALTER PUBLICATION "supabase_realtime" ADD TABLE "public"."service_requests";

ALTER PUBLICATION "supabase_realtime" ADD TABLE "public"."workers";
COMMIT;
