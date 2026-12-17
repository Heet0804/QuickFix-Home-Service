# API Reference - QuickFix

## API Architecture

The application communicates with Supabase using Auth, PostgREST queries, PostgreSQL RPCs, Storage, Realtime and Edge Functions.

## Core Operations

| Workflow | Integration |
| --- | --- |
| Registration | Supabase Auth signUp |
| Login | Supabase Auth signInWithPassword |
| Account recovery | resetPasswordForEmail and updateUser |
| Administrator authorization | is_admin |
| Request creation | post_request |
| Customer requests | get_customer_requests |
| Professional requests | get_worker_requests |
| Quote submission | submit_quote |
| Counter-offer | counter_quote |
| Worker negotiation | worker_respond_quote |
| Quote acceptance | accept_quote |
| Quote decline | customer_decline_quote |
| Booking confirmation | confirm_quote_booking |
| Booking cancellation | Authorized cancellation RPCs |
| Arrival verification | verify_arrival_otp |
| Completion verification | verify_completion_otp |
| Review submission | submit_booking_review |
| Pass activation | activate_pass |
| Professional statistics | get_worker_stats and get_worker_stats_bulk |

## Quotation Checkout

The confirm_quote_booking operation receives:

- p_quote_id
- p_expected_amount
- p_payment_method
- p_expected_total
- p_pass_id
- p_coins_redeemed

The backend must independently validate the authenticated actor, quote state, availability and applicable totals.

## Request Creation

The current frontend includes recurrence-related input when calling post_request.

The checked-in historical function signature may not match the latest deployed definition.

## Edge Functions

### geoapify-proxy

Handles supported reverse-geocoding and routing operations.

Provider credentials remain in the Edge Function environment.

### translate-request

Handles authorized request translation and cached translation results.

Consult the implementation for supported input parameters and access checks.

## Error Handling

- Inspect SDK errors and operation results.
- Distinguish empty results from failed requests.
- Reject stale prices and unauthorized operations.
- Prevent duplicate write submissions.
- Present meaningful feedback without revealing sensitive internal details.
- Do not present a failed operation as successful.

## Current Frontend RPC Inventory

Generated from literal RPC calls in the current JavaScript source. Snapshot presence does not guarantee current signature or permission parity.

| RPC | Calling modules | SQL snapshot |
| --- | --- | --- |
| `accept_booking` | `js/worker/dashboard.js` | Present; verify current signature |
| `accept_quote` | `js/customer/index.js` | Present; verify current signature |
| `acknowledge_quickcoins_reward` | `js/customer/index.js` | Not present in snapshot |
| `activate_pass` | `js/customer/index.js` | Present; verify current signature |
| `cancel_accepted_booking` | `js/worker/dashboard.js` | Present; verify current signature |
| `cancel_booking_by_customer` | `js/customer/index.js` | Present; verify current signature |
| `confirm_quote_booking` | `js/customer/index.js` | Present; verify current signature |
| `consume_pass_visit` | `js/customer/index.js` | Present; verify current signature |
| `counter_quote` | `js/customer/index.js` | Present; verify current signature |
| `create_booking` | `js/customer/index.js` | Present; verify current signature |
| `customer_decline_quote` | `js/customer/index.js` | Present; verify current signature |
| `get_available_jobs` | `js/worker/dashboard.js` | Present; verify current signature |
| `get_customer_area_worker_distances` | `js/customer/index.js` | Present; verify current signature |
| `get_customer_quote_distances` | `js/customer/index.js` | Present; verify current signature |
| `get_customer_requests` | `js/customer/index.js` | Present; verify current signature |
| `get_customer_worker_profiles` | `js/customer/index.js` | Present; verify current signature |
| `get_emergency_disciplinary_state` | `js/admin/admin.js`, `js/worker/dashboard.js` | Not present in snapshot |
| `get_my_booking_otps` | `js/customer/index.js` | Present; verify current signature |
| `get_worker_positive_tags` | `js/worker/profile.js` | Present; verify current signature |
| `get_worker_requests` | `js/worker/dashboard.js` | Present; verify current signature |
| `get_worker_stats` | `js/worker/dashboard.js`, `js/worker/profile.js` | Present; verify current signature |
| `get_worker_stats_bulk` | `js/customer/index.js` | Present; verify current signature |
| `is_admin` | `js/auth/auth.js`, `js/common/supabase.js` | Present; verify current signature |
| `post_request` | `js/customer/index.js` | Present; verify current signature |
| `record_worker_session_activity` | `js/auth/auth.js`, `js/worker/dashboard.js`, `js/worker/profile.js` | Not present in snapshot |
| `reinstate_emergency_eligibility` | `js/admin/admin.js` | Not present in snapshot |
| `review_emergency_violation` | `js/admin/admin.js` | Not present in snapshot |
| `set_worker_availability` | `js/worker/dashboard.js` | Not present in snapshot |
| `submit_booking_review` | `js/customer/index.js` | Not present in snapshot |
| `submit_quote` | `js/worker/dashboard.js` | Present; verify current signature |
| `update_worker_location` | `js/worker/dashboard.js` | Not present in snapshot |
| `verify_arrival_otp` | `js/worker/dashboard.js` | Present; verify current signature |
| `verify_arrival_otp_customer` | `js/customer/index.js` | Present; verify current signature |
| `verify_completion_otp` | `js/worker/dashboard.js` | Present; verify current signature |
| `verify_completion_otp_customer` | `js/customer/index.js` | Present; verify current signature |
| `withdraw_quote` | `js/worker/dashboard.js` | Present; verify current signature |
| `worker_respond_quote` | `js/worker/dashboard.js` | Present; verify current signature |

## Historical SQL Function Signatures

- `_haversine_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision)`
- `accept_booking(p_booking_id text)`
- `accept_quote(p_quote_id uuid, p_expected_amount integer)`
- `activate_pass(p_campaign_id bigint)`
- `award_quickcoins(p_booking_id text)`
- `can_read_quote_history(p_quote_id uuid)`
- `can_read_request_translation(p_request_id uuid, p_lang text)`
- `cancel_accepted_booking(p_booking_id text)`
- `cancel_booking_by_customer(p_booking_id text)`
- `cancel_request(p_request_id uuid)`
- `check_booking_otp_attempt(p_booking_id text, p_otp_type text, p_correct boolean)`
- `confirm_quote_booking(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint DEFAULT NULL::bigint, p_coins_redeemed integer DEFAULT 0)`
- `consume_pass_visit(p_booking_id text)`
- `counter_quote(p_quote_id uuid, p_offer integer, p_expected_amount integer)`
- `create_booking(p_id text, p_worker_id uuid, p_worker_role text, p_worker_emoji text, p_item_name text, p_is_emergency boolean, p_is_advance boolean, p_date text, p_time text, p_address text, p_notes text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_payment_method text, p_pass_id bigint, p_price integer, p_base_price integer, p_coins_redeemed integer DEFAULT 0, p_quantity integer DEFAULT 1, p_job_size text DEFAULT 'standard'::text)`
- `customer_decline_quote(p_quote_id uuid)`
- `enforce_achievement_catalog()`
- `enforce_booking_insert_integrity()`
- `enforce_booking_insert_via_rpc()`
- `enforce_booking_update_boundaries()`
- `enforce_quote_price_limits()`
- `expected_base_price(p_skill text, p_service text, p_qty integer, p_emergency boolean, p_size text DEFAULT 'standard'::text)`
- `get_available_jobs()`
- `get_customer_area_worker_distances(p_area_id bigint, p_role text, p_emergency_only boolean DEFAULT false)`
- `get_customer_quote_distances()`
- `get_customer_quote_route_points(p_quote_id uuid)`
- `get_customer_requests()`
- `get_customer_worker_profiles(p_worker_ids uuid[] DEFAULT NULL::uuid[], p_role text DEFAULT NULL::text, p_available_only boolean DEFAULT false)`
- `get_my_booking_otps()`
- `get_private_quote_route_points(p_quote_id uuid, p_customer_id uuid)`
- `get_setting_num(p_key text, p_default numeric)`
- `get_worker_positive_tags()`
- `get_worker_requests()`
- `get_worker_stats(p_worker_id uuid)`
- `get_worker_stats_bulk(p_worker_ids uuid[])`
- `handle_new_user()`
- `handle_review_streak()`
- `is_admin()`
- `is_request_owner(p_request_id uuid)`
- `normalize_phone(p text)`
- `post_request(p_category text, p_description text, p_date text, p_time text, p_address text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_is_emergency boolean DEFAULT false, p_payment_method text DEFAULT NULL::text)`
- `prevent_admin_role_on_insert()`
- `prevent_cross_role_phone_reuse()`
- `prevent_direct_pass_tampering()`
- `prevent_past_scheduled_date()`
- `prevent_quickcoins_tampering()`
- `prevent_role_self_escalation()`
- `prevent_worker_stat_tampering()`
- `protect_booking_immutable_fields()`
- `protect_worker_initial_stats()`
- `protect_worker_sensitive_columns()`
- `quickcoins_redemption_value(p_coins integer)`
- `record_quote_negotiation()`
- `reject_booking(p_booking_id text)`
- `store_booking_private_otps()`
- `submit_quote(p_request_id uuid, p_amount integer)`
- `verify_arrival_otp(p_booking_id text, p_entered_otp text)`
- `verify_arrival_otp_customer(p_booking_id text, p_entered_otp text)`
- `verify_completion_otp(p_booking_id text, p_entered_otp text)`
- `verify_completion_otp_customer(p_booking_id text, p_entered_otp text)`
- `withdraw_quote(p_quote_id uuid)`
- `worker_can_see_request(p_category text, p_lat double precision, p_lng double precision)`
- `worker_has_quoted(p_request_id uuid)`
- `worker_matches_category(p_category text)`
- `worker_respond_quote(p_quote_id uuid, p_action text, p_expected_offer integer, p_new_amount integer DEFAULT NULL::integer)`

Documentation baseline: source commit `bb49549`. Updated in Phase 18.31, Part 1.

**Database boundary:** The checked-in SQL is a 2026-12-03 snapshot, not a verified export of the current live database. Later frontend and database changes require reconciliation before a fresh deployment.
