-- QuickFix B8 synchronized database snapshot
-- FRESH DISPOSABLE SUPABASE PROJECT ONLY
-- NEVER EXECUTE ON THE PRODUCTION DATABASE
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

CREATE UNIQUE INDEX uq_service_requests_recurrence_parent ON public.service_requests USING btree (recurrence_parent_id) WHERE (recurrence_parent_id IS NOT NULL);

COMMIT;
