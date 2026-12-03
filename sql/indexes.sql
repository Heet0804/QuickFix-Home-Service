-- =====================================================
-- QuickFix Database — Secondary Indexes
-- Phase 17 — SQL synchronization (2026-12-03)
-- Target: PostgreSQL / Supabase
-- PRIMARY KEY and UNIQUE constraint indexes are created
-- automatically by schema.sql.
-- =====================================================

-- =====================================================
-- BOOKINGS
-- =====================================================

CREATE INDEX idx_bookings_worker
    ON public.bookings (worker_id);

CREATE INDEX idx_bookings_status
    ON public.bookings (status);

CREATE INDEX idx_bookings_user
    ON public.bookings (user_id);

CREATE INDEX idx_bookings_user_created
    ON public.bookings (user_id, created_at DESC);

-- =====================================================
-- CAMPAIGNS
-- =====================================================

CREATE INDEX idx_campaigns_active_window
    ON public.campaigns (status, offer_start_date, offer_end_date);

-- =====================================================
-- QUOTE NEGOTIATION HISTORY
-- =====================================================

CREATE INDEX idx_negotiation_history_quote
    ON public.quote_negotiation_history (quote_id, created_at, id);

-- =====================================================
-- QUOTES
-- =====================================================

CREATE INDEX idx_quotes_request
    ON public.quotes (request_id);

CREATE INDEX idx_quotes_worker
    ON public.quotes (worker_id);

-- =====================================================
-- REVIEWS
-- =====================================================

CREATE INDEX idx_reviews_user
    ON public.reviews (user_id);

CREATE INDEX idx_reviews_worker
    ON public.reviews (worker_id);

-- =====================================================
-- SERVICE REQUESTS
-- =====================================================

CREATE INDEX idx_service_requests_cat_stat
    ON public.service_requests (category, status);

CREATE INDEX idx_service_requests_user
    ON public.service_requests (user_id);

-- =====================================================
-- USER PASSES
-- =====================================================

CREATE INDEX idx_user_passes_campaign
    ON public.user_passes (campaign_id);

CREATE INDEX idx_user_passes_user
    ON public.user_passes (user_id);

-- =====================================================
-- WORKER ACHIEVEMENTS
-- =====================================================

CREATE INDEX idx_worker_achievements_worker
    ON public.worker_achievements (worker_id);

-- =====================================================
-- WORKERS
-- =====================================================

CREATE INDEX idx_workers_available
    ON public.workers (is_available);

CREATE INDEX idx_workers_skill_lower
    ON public.workers (lower(skill));

-- =====================================================
-- END OF SECONDARY INDEXES
-- Fresh-install execution validation pending.
-- =====================================================