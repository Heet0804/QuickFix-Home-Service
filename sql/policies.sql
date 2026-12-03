-- QuickFix live definition snapshot, 2026-12-03. Fresh Supabase only; NOT a production migration.
BEGIN;
SET LOCAL search_path = public, extensions, pg_catalog;
-- QuickFix live definition snapshot, 2026-12-03. Fresh Supabase only; NOT a production migration.
CREATE POLICY "Admins can read their own row" ON public."admins" AS PERMISSIVE FOR SELECT TO authenticated USING ((email = auth.email()));
CREATE POLICY "app_settings_admin_write" ON public."app_settings" AS PERMISSIVE FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "app_settings_read" ON public."app_settings" AS PERMISSIVE FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow public read areas" ON public."areas" AS PERMISSIVE FOR SELECT TO public USING (true);
CREATE POLICY "Customers can update their own bookings" ON public."bookings" AS PERMISSIVE FOR UPDATE TO authenticated USING ((auth.uid() = user_id)) WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Workers can update assigned bookings" ON public."bookings" AS PERMISSIVE FOR UPDATE TO authenticated USING ((auth.uid() = worker_id)) WITH CHECK ((auth.uid() = worker_id));
CREATE POLICY "admins_can_select_all_bookings" ON public."bookings" AS PERMISSIVE FOR SELECT TO public USING ((EXISTS ( SELECT 1
   FROM admins
  WHERE ((admins.email = auth.email()) AND (admins.is_active = true)))));
CREATE POLICY "bookings_update" ON public."bookings" AS PERMISSIVE FOR UPDATE TO public USING (((auth.uid() = user_id) OR (auth.uid() = worker_id)));
CREATE POLICY "bookings_user_insert" ON public."bookings" AS PERMISSIVE FOR INSERT TO public WITH CHECK (((auth.uid() = user_id) AND (status = 'Pending'::text) AND (current_setting('quickfix.trusted_write'::text, true) = 'true'::text)));
CREATE POLICY "bookings_user_read" ON public."bookings" AS PERMISSIVE FOR SELECT TO public USING ((auth.uid() = user_id));
CREATE POLICY "bookings_worker_read" ON public."bookings" AS PERMISSIVE FOR SELECT TO public USING ((auth.uid() = worker_id));
CREATE POLICY "worker update own booking location" ON public."bookings" AS PERMISSIVE FOR UPDATE TO public USING (((auth.uid())::text = (worker_id)::text));
CREATE POLICY "Active admins can delete campaigns" ON public."campaigns" AS PERMISSIVE FOR DELETE TO authenticated USING ((EXISTS ( SELECT 1
   FROM admins
  WHERE ((admins.email = (auth.jwt() ->> 'email'::text)) AND (admins.is_active = true)))));
CREATE POLICY "Active admins can insert campaigns" ON public."campaigns" AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((EXISTS ( SELECT 1
   FROM admins
  WHERE ((admins.email = (auth.jwt() ->> 'email'::text)) AND (admins.is_active = true)))));
CREATE POLICY "Active admins can update campaigns" ON public."campaigns" AS PERMISSIVE FOR UPDATE TO authenticated USING ((EXISTS ( SELECT 1
   FROM admins
  WHERE ((admins.email = (auth.jwt() ->> 'email'::text)) AND (admins.is_active = true))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM admins
  WHERE ((admins.email = (auth.jwt() ->> 'email'::text)) AND (admins.is_active = true)))));
CREATE POLICY "Active admins can view campaigns" ON public."campaigns" AS PERMISSIVE FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM admins
  WHERE ((admins.email = (auth.jwt() ->> 'email'::text)) AND (admins.is_active = true)))));
CREATE POLICY "Admins can delete campaigns" ON public."campaigns" AS PERMISSIVE FOR DELETE TO authenticated USING ((EXISTS ( SELECT 1
   FROM admins a
  WHERE ((a.email = auth.email()) AND (a.is_active = true)))));
CREATE POLICY "Admins can insert campaigns" ON public."campaigns" AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((EXISTS ( SELECT 1
   FROM admins a
  WHERE ((a.email = auth.email()) AND (a.is_active = true)))));
CREATE POLICY "Admins can update campaigns" ON public."campaigns" AS PERMISSIVE FOR UPDATE TO authenticated USING ((EXISTS ( SELECT 1
   FROM admins a
  WHERE ((a.email = auth.email()) AND (a.is_active = true))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM admins a
  WHERE ((a.email = auth.email()) AND (a.is_active = true)))));
CREATE POLICY "Admins manage campaigns" ON public."campaigns" AS PERMISSIVE FOR ALL TO authenticated USING ((EXISTS ( SELECT 1
   FROM users
  WHERE ((users.id = auth.uid()) AND (users.role = 'admin'::text))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM users
  WHERE ((users.id = auth.uid()) AND (users.role = 'admin'::text)))));
CREATE POLICY "Anyone can read active campaigns" ON public."campaigns" AS PERMISSIVE FOR SELECT TO public USING (true);
CREATE POLICY "admins_can_select_all_disputes" ON public."disputes" AS PERMISSIVE FOR SELECT TO public USING ((EXISTS ( SELECT 1
   FROM admins
  WHERE ((admins.email = auth.email()) AND (admins.is_active = true)))));
CREATE POLICY "admins_can_update_disputes" ON public."disputes" AS PERMISSIVE FOR UPDATE TO public USING ((EXISTS ( SELECT 1
   FROM admins
  WHERE ((admins.email = auth.email()) AND (admins.is_active = true))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM admins
  WHERE ((admins.email = auth.email()) AND (admins.is_active = true)))));
CREATE POLICY "users_can_insert_own_disputes" ON public."disputes" AS PERMISSIVE FOR INSERT TO public WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "users_can_select_own_disputes" ON public."disputes" AS PERMISSIVE FOR SELECT TO public USING ((auth.uid() = user_id));
CREATE POLICY "negotiation_history_read" ON public."quote_negotiation_history" AS PERMISSIVE FOR SELECT TO authenticated USING (can_read_quote_history(quote_id));
CREATE POLICY "quotes_read" ON public."quotes" AS PERMISSIVE FOR SELECT TO authenticated USING (((worker_id = auth.uid()) OR is_request_owner(request_id) OR is_admin()));
CREATE POLICY "rt_read" ON public."request_translations" AS PERMISSIVE FOR SELECT TO authenticated USING (can_read_request_translation(request_id, lang));
CREATE POLICY "reviews_insert" ON public."reviews" AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((auth.uid() = user_id) AND (EXISTS ( SELECT 1
   FROM bookings b
  WHERE ((b.id = reviews.booking_id) AND (b.user_id = auth.uid()) AND (b.worker_id = reviews.worker_id) AND (b.status = 'Completed'::text))))));
CREATE POLICY "reviews_read" ON public."reviews" AS PERMISSIVE FOR SELECT TO authenticated USING (((auth.uid() = user_id) OR (auth.uid() = worker_id) OR is_admin()));
CREATE POLICY "reviews_select_own_or_admin" ON public."reviews" AS PERMISSIVE FOR SELECT TO authenticated USING (((user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM admins a
  WHERE ((a.email = auth.email()) AND (a.is_active = true))))));
CREATE POLICY "service_catalog_admin_write" ON public."service_catalog" AS PERMISSIVE FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "service_catalog_read" ON public."service_catalog" AS PERMISSIVE FOR SELECT TO authenticated USING (true);
CREATE POLICY "sr_read" ON public."service_requests" AS PERMISSIVE FOR SELECT TO authenticated USING (((user_id = auth.uid()) OR is_admin()));
CREATE POLICY "Active admins can view all user passes" ON public."user_passes" AS PERMISSIVE FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM admins
  WHERE ((admins.email = (auth.jwt() ->> 'email'::text)) AND (admins.is_active = true)))));
CREATE POLICY "Admins read all passes" ON public."user_passes" AS PERMISSIVE FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM users
  WHERE ((users.id = auth.uid()) AND (users.role = 'admin'::text)))));
CREATE POLICY "Prevent direct inserts - use activate_pass RPC" ON public."user_passes" AS PERMISSIVE FOR INSERT TO public WITH CHECK (false);
CREATE POLICY "Users can update their own passes" ON public."user_passes" AS PERMISSIVE FOR UPDATE TO public USING ((auth.uid() = user_id)) WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Users can view own passes" ON public."user_passes" AS PERMISSIVE FOR SELECT TO public USING ((auth.uid() = user_id));
CREATE POLICY "Users can view their own passes" ON public."user_passes" AS PERMISSIVE FOR SELECT TO authenticated USING ((auth.uid() = user_id));
CREATE POLICY "Active admins can view all users" ON public."users" AS PERMISSIVE FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM admins
  WHERE ((admins.email = (auth.jwt() ->> 'email'::text)) AND (admins.is_active = true)))));
CREATE POLICY "Admins read all users" ON public."users" AS PERMISSIVE FOR SELECT TO authenticated USING (is_admin());
CREATE POLICY "Users can insert own row" ON public."users" AS PERMISSIVE FOR INSERT TO public WITH CHECK (((auth.uid() = id) AND (role = 'user'::text)));
CREATE POLICY "Users can read own row" ON public."users" AS PERMISSIVE FOR SELECT TO public USING ((auth.uid() = id));
CREATE POLICY "Users can update own row" ON public."users" AS PERMISSIVE FOR UPDATE TO public USING ((auth.uid() = id)) WITH CHECK ((auth.uid() = id));
CREATE POLICY "admins_can_select_all_users" ON public."users" AS PERMISSIVE FOR SELECT TO public USING ((EXISTS ( SELECT 1
   FROM admins
  WHERE ((admins.email = auth.email()) AND (admins.is_active = true)))));
CREATE POLICY "workers_can_view_customer_phone_for_active_bookings" ON public."users" AS PERMISSIVE FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM bookings b
  WHERE ((b.user_id = users.id) AND (b.worker_id = auth.uid()) AND (b.status = ANY (ARRAY['Accepted'::text, 'Scheduled'::text, 'Confirmed'::text, 'Worker on Way'::text, 'Arrived'::text]))))));
CREATE POLICY "worker_achievements_insert" ON public."worker_achievements" AS PERMISSIVE FOR INSERT TO public WITH CHECK ((auth.uid() = worker_id));
CREATE POLICY "worker_achievements_select" ON public."worker_achievements" AS PERMISSIVE FOR SELECT TO public USING (true);
CREATE POLICY "admins_can_insert_worker_bans" ON public."worker_bans" AS PERMISSIVE FOR INSERT TO public WITH CHECK ((EXISTS ( SELECT 1
   FROM admins
  WHERE ((admins.email = auth.email()) AND (admins.is_active = true)))));
CREATE POLICY "admins_can_select_worker_bans" ON public."worker_bans" AS PERMISSIVE FOR SELECT TO public USING ((EXISTS ( SELECT 1
   FROM admins
  WHERE ((admins.email = auth.email()) AND (admins.is_active = true)))));
CREATE POLICY "admins_can_select_worker_bonuses" ON public."worker_bonuses" AS PERMISSIVE FOR SELECT TO public USING ((EXISTS ( SELECT 1
   FROM admins
  WHERE ((admins.email = auth.email()) AND (admins.is_active = true)))));
CREATE POLICY "workers_can_select_own_bonuses" ON public."worker_bonuses" AS PERMISSIVE FOR SELECT TO public USING ((auth.uid() = worker_id));
CREATE POLICY "admins_can_update_any_worker" ON public."workers" AS PERMISSIVE FOR UPDATE TO public USING ((EXISTS ( SELECT 1
   FROM admins
  WHERE ((admins.email = auth.email()) AND (admins.is_active = true))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM admins
  WHERE ((admins.email = auth.email()) AND (admins.is_active = true)))));
CREATE POLICY "admins_can_update_worker_verification" ON public."workers" AS PERMISSIVE FOR UPDATE TO public USING ((EXISTS ( SELECT 1
   FROM admins
  WHERE ((admins.email = auth.email()) AND (admins.is_active = true))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM admins
  WHERE ((admins.email = auth.email()) AND (admins.is_active = true)))));
CREATE POLICY "workers_own_insert" ON public."workers" AS PERMISSIVE FOR INSERT TO public WITH CHECK ((auth.uid() = id));
CREATE POLICY "workers_read_own_or_admin" ON public."workers" AS PERMISSIVE FOR SELECT TO authenticated USING (((auth.uid() = id) OR is_admin()));
CREATE POLICY "workers_update" ON public."workers" AS PERMISSIVE FOR UPDATE TO public USING ((auth.uid() = id)) WITH CHECK ((auth.uid() = id));

ALTER TABLE public."admins" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."admins" FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public."admins" TO anon;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public."admins" TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."admins" TO service_role;
ALTER TABLE public."app_settings" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."app_settings" FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public."app_settings" TO anon;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public."app_settings" TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."app_settings" TO service_role;
ALTER TABLE public."areas" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."areas" FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public."areas" TO anon;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public."areas" TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."areas" TO service_role;
ALTER TABLE public."booking_otp_attempts" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."booking_otp_attempts" FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."booking_otp_attempts" TO service_role;
ALTER TABLE public."booking_private_otps" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."booking_private_otps" FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."booking_private_otps" TO service_role;
ALTER TABLE public."bookings" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."bookings" FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE, SELECT, UPDATE ON TABLE public."bookings" TO anon;
GRANT DELETE, SELECT, UPDATE ON TABLE public."bookings" TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."bookings" TO service_role;
ALTER TABLE public."campaigns" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."campaigns" FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public."campaigns" TO anon;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public."campaigns" TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."campaigns" TO service_role;
ALTER TABLE public."disputes" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."disputes" FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public."disputes" TO anon;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public."disputes" TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."disputes" TO service_role;
ALTER TABLE public."quote_negotiation_history" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."quote_negotiation_history" FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON TABLE public."quote_negotiation_history" TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."quote_negotiation_history" TO service_role;
ALTER TABLE public."quotes" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."quotes" FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON TABLE public."quotes" TO anon;
GRANT SELECT ON TABLE public."quotes" TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."quotes" TO service_role;
ALTER TABLE public."request_translations" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."request_translations" FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON TABLE public."request_translations" TO anon;
GRANT SELECT ON TABLE public."request_translations" TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."request_translations" TO service_role;
ALTER TABLE public."reviews" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."reviews" FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public."reviews" TO anon;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public."reviews" TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."reviews" TO service_role;
ALTER TABLE public."service_catalog" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."service_catalog" FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public."service_catalog" TO anon;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public."service_catalog" TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."service_catalog" TO service_role;
ALTER TABLE public."service_catalog_old_backup" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."service_catalog_old_backup" FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public."service_catalog_old_backup" TO anon;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public."service_catalog_old_backup" TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."service_catalog_old_backup" TO service_role;
ALTER TABLE public."service_requests" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."service_requests" FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON TABLE public."service_requests" TO anon;
GRANT SELECT ON TABLE public."service_requests" TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."service_requests" TO service_role;
ALTER TABLE public."user_passes" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."user_passes" FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public."user_passes" TO anon;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public."user_passes" TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."user_passes" TO service_role;
ALTER TABLE public."users" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."users" FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public."users" TO anon;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public."users" TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."users" TO service_role;
ALTER TABLE public."worker_achievements" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."worker_achievements" FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public."worker_achievements" TO anon;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public."worker_achievements" TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."worker_achievements" TO service_role;
ALTER TABLE public."worker_bans" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."worker_bans" FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public."worker_bans" TO anon;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public."worker_bans" TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."worker_bans" TO service_role;
ALTER TABLE public."worker_bonuses" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."worker_bonuses" FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public."worker_bonuses" TO anon;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public."worker_bonuses" TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."worker_bonuses" TO service_role;
ALTER TABLE public."workers" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."workers" FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE, INSERT, UPDATE ON TABLE public."workers" TO anon;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public."workers" TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."workers" TO service_role;
REVOKE ALL ON SEQUENCE public.admins_id_seq FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, UPDATE, USAGE ON SEQUENCE public.admins_id_seq TO anon, authenticated, service_role;
REVOKE ALL ON SEQUENCE public.areas_id_seq FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, UPDATE, USAGE ON SEQUENCE public.areas_id_seq TO anon, authenticated, service_role;
REVOKE ALL ON SEQUENCE public.campaigns_id_seq FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, UPDATE, USAGE ON SEQUENCE public.campaigns_id_seq TO anon, authenticated, service_role;
REVOKE ALL ON SEQUENCE public.quote_negotiation_history_id_seq FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, UPDATE, USAGE ON SEQUENCE public.quote_negotiation_history_id_seq TO anon, authenticated, service_role;
REVOKE ALL ON SEQUENCE public.service_catalog_id_seq FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, UPDATE, USAGE ON SEQUENCE public.service_catalog_id_seq TO anon, authenticated, service_role;
REVOKE ALL ON SEQUENCE public.user_passes_id_seq FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, UPDATE, USAGE ON SEQUENCE public.user_passes_id_seq TO anon, authenticated, service_role;
REVOKE ALL ON SEQUENCE public.worker_achievements_id_seq FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, UPDATE, USAGE ON SEQUENCE public.worker_achievements_id_seq TO anon, authenticated, service_role;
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
