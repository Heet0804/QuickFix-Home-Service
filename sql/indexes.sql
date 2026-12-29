-- QuickFix live application schema reconciliation (2026-12-30 IST)
-- FRESH DISPOSABLE SUPABASE PROJECT ONLY. NEVER RUN ON PRODUCTION.
-- Generated from the user-provided read-only live metadata export.

BEGIN;
SET LOCAL search_path = public, extensions, pg_catalog;
CREATE INDEX idx_bookings_status ON public.bookings USING btree (status);

CREATE INDEX idx_bookings_user ON public.bookings USING btree (user_id);

CREATE INDEX idx_bookings_user_created ON public.bookings USING btree (user_id, created_at DESC);

CREATE INDEX idx_bookings_worker ON public.bookings USING btree (worker_id);

CREATE INDEX idx_campaigns_active_window ON public.campaigns USING btree (status, offer_start_date, offer_end_date);

CREATE INDEX idx_emergency_activity_shift_time ON public.emergency_activity_logs USING btree (shift_id, event_time, id);

CREATE INDEX idx_emergency_disciplinary_worker ON public.emergency_disciplinary_records USING btree (worker_id, reviewed_at DESC);

CREATE INDEX idx_emergency_reinstatement_worker ON public.emergency_reinstatement_history USING btree (worker_id, reinstated_at DESC);

CREATE INDEX idx_negotiation_history_quote ON public.quote_negotiation_history USING btree (quote_id, created_at, id);

CREATE INDEX idx_qf_warranty_customer ON public.qf_warranty_claims USING btree (customer_id, created_at DESC);

CREATE INDEX idx_qf_warranty_history_claim ON public.qf_warranty_history USING btree (claim_id, created_at DESC);

CREATE INDEX idx_qf_warranty_status ON public.qf_warranty_claims USING btree (status, created_at DESC);

CREATE INDEX idx_qf_warranty_worker ON public.qf_warranty_claims USING btree (worker_id, status);

CREATE INDEX idx_quotes_request ON public.quotes USING btree (request_id);

CREATE INDEX idx_quotes_worker ON public.quotes USING btree (worker_id);

CREATE INDEX idx_reviews_user ON public.reviews USING btree (user_id);

CREATE INDEX idx_reviews_worker ON public.reviews USING btree (worker_id);

CREATE INDEX idx_service_requests_cat_stat ON public.service_requests USING btree (category, status);

CREATE INDEX idx_service_requests_user ON public.service_requests USING btree (user_id);

CREATE INDEX idx_user_passes_campaign ON public.user_passes USING btree (campaign_id);

CREATE INDEX idx_user_passes_user ON public.user_passes USING btree (user_id);

CREATE INDEX idx_worker_achievements_worker ON public.worker_achievements USING btree (worker_id);

CREATE INDEX idx_workers_available ON public.workers USING btree (is_available);

CREATE INDEX idx_workers_skill_lower ON public.workers USING btree (lower(skill));

CREATE INDEX qf_job_watch_history_case_idx ON public.qf_job_watch_history USING btree (job_watch_id, created_at DESC);

CREATE INDEX qf_job_watch_investigation_idx ON public.qf_job_watch USING btree (investigation_status, created_at DESC);

CREATE INDEX qf_job_watch_status_idx ON public.qf_job_watch USING btree (compensation_status, created_at DESC);

CREATE INDEX qf_job_watch_worker_created_idx ON public.qf_job_watch USING btree (worker_id, created_at DESC);

CREATE INDEX qf_normal_offline_history_idx ON public.qf_normal_offline_periods USING btree (worker_id, shift_start);

CREATE UNIQUE INDEX qf_normal_offline_open_idx ON public.qf_normal_offline_periods USING btree (worker_id, shift_start) WHERE (offline_until IS NULL);

CREATE INDEX qf_preference_deadline_idx ON public.service_requests USING btree (preferred_response_deadline) WHERE ((status = 'open'::text) AND (preferred_worker_id IS NOT NULL));

CREATE INDEX qf_worker_job_watch_notices_idx ON public.qf_worker_job_watch_notices USING btree (worker_id, created_at DESC);

CREATE INDEX qf_worker_leave_lookup_idx ON public.qf_worker_leave_requests USING btree (worker_id, status, from_date, to_date);

CREATE INDEX qf_worker_rejection_history_idx ON public.qf_worker_rejection_events USING btree (worker_id, rejected_at);

CREATE UNIQUE INDEX uq_service_requests_recurrence_parent ON public.service_requests USING btree (recurrence_parent_id) WHERE (recurrence_parent_id IS NOT NULL);

ALTER TABLE public."admins" ADD CONSTRAINT "admins_auth_user_id_fkey" FOREIGN KEY (auth_user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public."booking_otp_attempts" ADD CONSTRAINT "booking_otp_attempts_booking_id_fkey" FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE;

ALTER TABLE public."booking_private_otps" ADD CONSTRAINT "booking_private_otps_booking_id_fkey" FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED;

ALTER TABLE public."bookings" ADD CONSTRAINT "bookings_user_id_fkey" FOREIGN KEY (user_id) REFERENCES users(id);

ALTER TABLE public."bookings" ADD CONSTRAINT "bookings_worker_id_fkey" FOREIGN KEY (worker_id) REFERENCES workers(id);

ALTER TABLE public."customer_favourites" ADD CONSTRAINT "customer_favourites_booking_id_fkey" FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE;

ALTER TABLE public."customer_favourites" ADD CONSTRAINT "customer_favourites_user_id_fkey" FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE public."customer_favourites" ADD CONSTRAINT "customer_favourites_worker_id_fkey" FOREIGN KEY (worker_id) REFERENCES workers(id) ON DELETE CASCADE;

ALTER TABLE public."disputes" ADD CONSTRAINT "disputes_booking_id_fkey" FOREIGN KEY (booking_id) REFERENCES bookings(id);

ALTER TABLE public."disputes" ADD CONSTRAINT "disputes_user_id_fkey" FOREIGN KEY (user_id) REFERENCES users(id);

ALTER TABLE public."disputes" ADD CONSTRAINT "disputes_worker_id_fkey" FOREIGN KEY (worker_id) REFERENCES workers(id);

ALTER TABLE public."emergency_activity_logs" ADD CONSTRAINT "emergency_activity_logs_shift_id_fkey" FOREIGN KEY (shift_id) REFERENCES emergency_shift_history(id);

ALTER TABLE public."emergency_disciplinary_records" ADD CONSTRAINT "emergency_disciplinary_records_ban_id_fkey" FOREIGN KEY (ban_id) REFERENCES worker_bans(id);

ALTER TABLE public."emergency_disciplinary_records" ADD CONSTRAINT "emergency_disciplinary_records_shift_id_fkey" FOREIGN KEY (shift_id) REFERENCES emergency_shift_history(id);

ALTER TABLE public."emergency_disciplinary_records" ADD CONSTRAINT "emergency_disciplinary_records_worker_id_fkey" FOREIGN KEY (worker_id) REFERENCES workers(id);

ALTER TABLE public."emergency_reinstatement_history" ADD CONSTRAINT "emergency_reinstatement_history_worker_id_fkey" FOREIGN KEY (worker_id) REFERENCES workers(id);

ALTER TABLE public."emergency_shift_history" ADD CONSTRAINT "emergency_shift_history_worker_id_fkey" FOREIGN KEY (worker_id) REFERENCES workers(id);

ALTER TABLE public."qf_job_watch" ADD CONSTRAINT "qf_job_watch_booking_id_fkey" FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE;

ALTER TABLE public."qf_job_watch_history" ADD CONSTRAINT "qf_job_watch_history_job_watch_id_fkey" FOREIGN KEY (job_watch_id) REFERENCES qf_job_watch(id) ON DELETE CASCADE;

ALTER TABLE public."qf_normal_offline_periods" ADD CONSTRAINT "qf_normal_offline_periods_worker_id_fkey" FOREIGN KEY (worker_id) REFERENCES workers(id) ON DELETE CASCADE;

ALTER TABLE public."qf_rate_limits" ADD CONSTRAINT "qf_rate_limits_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public."qf_warranty_claims" ADD CONSTRAINT "qf_warranty_claims_booking_id_fkey" FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE RESTRICT;

ALTER TABLE public."qf_warranty_claims" ADD CONSTRAINT "qf_warranty_claims_customer_id_fkey" FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE RESTRICT;

ALTER TABLE public."qf_warranty_claims" ADD CONSTRAINT "qf_warranty_claims_worker_id_fkey" FOREIGN KEY (worker_id) REFERENCES workers(id) ON DELETE RESTRICT;

ALTER TABLE public."qf_warranty_history" ADD CONSTRAINT "qf_warranty_history_claim_id_fkey" FOREIGN KEY (claim_id) REFERENCES qf_warranty_claims(id) ON DELETE RESTRICT;

ALTER TABLE public."qf_worker_job_watch_notices" ADD CONSTRAINT "qf_worker_job_watch_notices_job_watch_id_fkey" FOREIGN KEY (job_watch_id) REFERENCES qf_job_watch(id) ON DELETE CASCADE;

ALTER TABLE public."qf_worker_job_watch_notices" ADD CONSTRAINT "qf_worker_job_watch_notices_worker_id_fkey" FOREIGN KEY (worker_id) REFERENCES workers(id) ON DELETE CASCADE;

ALTER TABLE public."qf_worker_leave_requests" ADD CONSTRAINT "qf_worker_leave_requests_worker_id_fkey" FOREIGN KEY (worker_id) REFERENCES workers(id) ON DELETE CASCADE;

ALTER TABLE public."qf_worker_rejection_events" ADD CONSTRAINT "qf_worker_rejection_events_worker_id_fkey" FOREIGN KEY (worker_id) REFERENCES workers(id) ON DELETE CASCADE;

ALTER TABLE public."quote_negotiation_history" ADD CONSTRAINT "quote_negotiation_history_quote_id_fkey" FOREIGN KEY (quote_id) REFERENCES quotes(id) ON DELETE CASCADE;

ALTER TABLE public."quotes" ADD CONSTRAINT "quotes_request_fkey" FOREIGN KEY (request_id) REFERENCES service_requests(id) ON DELETE CASCADE;

ALTER TABLE public."quotes" ADD CONSTRAINT "quotes_worker_fkey" FOREIGN KEY (worker_id) REFERENCES workers(id);

ALTER TABLE public."request_translations" ADD CONSTRAINT "request_translations_req_fkey" FOREIGN KEY (request_id) REFERENCES service_requests(id) ON DELETE CASCADE;

ALTER TABLE public."reviews" ADD CONSTRAINT "reviews_booking_id_fkey" FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE;

ALTER TABLE public."reviews" ADD CONSTRAINT "reviews_user_id_fkey" FOREIGN KEY (user_id) REFERENCES users(id);

ALTER TABLE public."reviews" ADD CONSTRAINT "reviews_worker_id_fkey" FOREIGN KEY (worker_id) REFERENCES workers(id);

ALTER TABLE public."service_requests" ADD CONSTRAINT "service_requests_user_fkey" FOREIGN KEY (user_id) REFERENCES users(id);

ALTER TABLE public."user_passes" ADD CONSTRAINT "user_passes_campaign_id_fkey" FOREIGN KEY (campaign_id) REFERENCES campaigns(id);

ALTER TABLE public."user_passes" ADD CONSTRAINT "user_passes_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id);

ALTER TABLE public."users" ADD CONSTRAINT "users_id_fkey" FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public."users" ADD CONSTRAINT "users_saved_area_id_fkey" FOREIGN KEY (saved_area_id) REFERENCES areas(id);

ALTER TABLE public."worker_achievements" ADD CONSTRAINT "worker_achievements_worker_id_fkey" FOREIGN KEY (worker_id) REFERENCES workers(id) ON DELETE CASCADE;

ALTER TABLE public."worker_bans" ADD CONSTRAINT "worker_bans_worker_id_fkey" FOREIGN KEY (worker_id) REFERENCES workers(id);

ALTER TABLE public."worker_bonuses" ADD CONSTRAINT "worker_bonuses_worker_id_fkey" FOREIGN KEY (worker_id) REFERENCES workers(id);

ALTER TABLE public."workers" ADD CONSTRAINT "workers_id_fkey" FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
COMMIT;
