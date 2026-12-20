# API Reference - QuickFix

## API Architecture

The application communicates with Supabase using Auth, PostgREST queries, PostgreSQL RPCs, Storage, Realtime and Edge Functions.

## Core Operations

| Workflow | Integration |
| --- | --- |
| Registration | Supabase Auth signUp |
| Login | Supabase Auth signInWithPassword |
| Account recovery | resetPasswordForEmail and updateUser |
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
| `accept_booking` | `js/worker/dashboard.js` | Present in current SQL snapshot |
| `accept_quote` | `js/customer/index.js` | Present in current SQL snapshot |
| `acknowledge_quickcoins_reward` | `js/customer/index.js` | Present in current SQL snapshot |
| `activate_pass` | `js/customer/index.js` | Present in current SQL snapshot |
| `cancel_accepted_booking` | `js/worker/dashboard.js` | Present in current SQL snapshot |
| `cancel_booking_by_customer` | `js/customer/index.js` | Present in current SQL snapshot |
| `confirm_quote_booking` | `js/customer/index.js` | Present in current SQL snapshot |
| `consume_pass_visit` | `js/customer/index.js` | Present in current SQL snapshot |
| `counter_quote` | `js/customer/index.js` | Present in current SQL snapshot |
| `create_booking` | `js/customer/index.js` | Present in current SQL snapshot |
| `customer_decline_quote` | `js/customer/index.js` | Present in current SQL snapshot |
| `get_available_jobs` | `js/worker/dashboard.js` | Present in current SQL snapshot |
| `get_customer_area_worker_distances` | `js/customer/index.js` | Present in current SQL snapshot |
| `get_customer_quote_distances` | `js/customer/index.js` | Present in current SQL snapshot |
| `get_customer_requests` | `js/customer/index.js` | Present in current SQL snapshot |
| `get_customer_worker_profiles` | `js/customer/index.js` | Present in current SQL snapshot |
| `get_emergency_disciplinary_state` | `js/worker/dashboard.js` | Present in current SQL snapshot |
| `get_my_booking_otps` | `js/customer/index.js` | Present in current SQL snapshot |
| `get_worker_positive_tags` | `js/worker/profile.js` | Present in current SQL snapshot |
| `get_worker_requests` | `js/worker/dashboard.js` | Present in current SQL snapshot |
| `get_worker_stats` | `js/worker/dashboard.js`, `js/worker/profile.js` | Present in current SQL snapshot |
| `get_worker_stats_bulk` | `js/customer/index.js` | Present in current SQL snapshot |
| `post_request` | `js/customer/index.js` | Present in current SQL snapshot |
| `record_worker_session_activity` | `js/auth/auth.js`, `js/worker/dashboard.js`, `js/worker/profile.js` | Present in current SQL snapshot |
| `set_worker_availability` | `js/worker/dashboard.js` | Present in current SQL snapshot |
| `submit_booking_review` | `js/customer/index.js` | Present in current SQL snapshot |
| `submit_quote` | `js/worker/dashboard.js` | Present in current SQL snapshot |
| `update_worker_location` | `js/worker/dashboard.js` | Present in current SQL snapshot |
| `verify_arrival_otp` | `js/worker/dashboard.js` | Present in current SQL snapshot |
| `verify_arrival_otp_customer` | `js/customer/index.js` | Present in current SQL snapshot |
| `verify_completion_otp` | `js/worker/dashboard.js` | Present in current SQL snapshot |
| `verify_completion_otp_customer` | `js/customer/index.js` | Present in current SQL snapshot |
| `withdraw_quote` | `js/worker/dashboard.js` | Present in current SQL snapshot |
| `worker_respond_quote` | `js/worker/dashboard.js` | Present in current SQL snapshot |

## Current SQL Function Signatures

- `_haversine_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision)`
- `accept_booking(p_booking_id text)`
- `accept_quote(p_quote_id uuid, p_expected_amount integer)`
- `acknowledge_quickcoins_reward(p_booking_id text)`
- `activate_pass(p_campaign_id bigint)`
- `award_quickcoins(p_booking_id text)`
- `can_read_quote_history(p_quote_id uuid)`
- `can_read_request_translation(p_request_id uuid, p_lang text)`
- `cancel_accepted_booking(p_booking_id text)`
- `cancel_booking_by_customer(p_booking_id text)`
- `cancel_request(p_request_id uuid)`
- `check_booking_otp_attempt(p_booking_id text, p_otp_type text, p_correct boolean)`
- `confirm_quote_booking(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint DEFAULT NULL::bigint, p_coins_redeemed integer DEFAULT 0)`
- `consume_pass_on_completion()`
- `consume_pass_visit(p_booking_id text)`
- `counter_quote(p_quote_id uuid, p_offer integer, p_expected_amount integer)`
- `create_booking(p_id text, p_worker_id uuid, p_worker_role text, p_worker_emoji text, p_item_name text, p_is_emergency boolean, p_is_advance boolean, p_date text, p_time text, p_address text, p_notes text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_payment_method text, p_pass_id bigint, p_price integer, p_base_price integer, p_coins_redeemed integer DEFAULT 0, p_quantity integer DEFAULT 1, p_job_size text DEFAULT 'standard'::text)`
- `create_next_recurring_request()`
- `credit_quickcoins_on_completion()`
- `current_availability_shift()`
- `customer_decline_quote(p_quote_id uuid)`
- `enforce_achievement_catalog()`
- `enforce_booking_insert_integrity()`
- `enforce_booking_insert_via_rpc()`
- `enforce_booking_update_boundaries()`
- `enforce_quote_price_limits()`
- `exclude_ineligible_emergency_shifts()`
- `expected_base_price(p_skill text, p_service text, p_qty integer, p_emergency boolean, p_size text DEFAULT 'standard'::text)`
- `finalize_emergency_shift_history()`
- `get_available_jobs()`
- `get_customer_area_worker_distances(p_area_id bigint, p_role text, p_emergency_only boolean DEFAULT false)`
- `get_customer_quote_distances()`
- `get_customer_quote_route_points(p_quote_id uuid)`
- `get_customer_requests()`
- `get_customer_worker_profiles(p_worker_ids uuid[] DEFAULT NULL::uuid[], p_role text DEFAULT NULL::text, p_available_only boolean DEFAULT false)`
- `get_customer_worker_stats(p_worker_ids uuid[])`
- `get_emergency_disciplinary_state(p_worker_id uuid)`
- `get_my_booking_otps()`
- `get_private_quote_route_points(p_quote_id uuid, p_customer_id uuid)`
- `get_setting_num(p_key text, p_default numeric)`
- `get_worker_booking_customer_contacts(p_customer_ids uuid[])`
- `get_worker_positive_tags()`
- `get_worker_requests()`
- `get_worker_stats(p_worker_id uuid)`
- `get_worker_stats_bulk(p_worker_ids uuid[])`
- `guard_booking_lifecycle_update()`
- `guard_booking_recurrence()`
- `guard_booking_review_update()`
- `handle_new_user()`
- `handle_review_streak()`
- `initialize_emergency_shift_history()`
- `is_admin()`
- `is_emergency_hours()`
- `is_request_owner(p_request_id uuid)`
- `is_worker_location_fresh(p_lat double precision, p_lng double precision, p_updated_at timestamp with time zone)`
- `log_emergency_toggle_change()`
- `monitor_emergency_worker_reachability()`
- `normalize_phone(p text)`
- `post_request(p_category text, p_description text, p_date text, p_time text, p_address text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_is_emergency boolean DEFAULT false, p_payment_method text DEFAULT NULL::text, p_recurrence text DEFAULT NULL::text)`
- `preserve_active_worker_ban()`
- `prevent_admin_role_on_insert()`
- `prevent_cross_role_phone_reuse()`
- `prevent_direct_pass_tampering()`
- `prevent_past_scheduled_date()`
- `prevent_quickcoins_tampering()`
- `prevent_role_self_escalation()`
- `prevent_worker_stat_tampering()`
- `protect_booking_immutable_fields()`
- `protect_initial_disciplinary_ban()`
- `protect_quickcoins_reward_fields()`
- `protect_worker_current_location()`
- `protect_worker_emergency_revocation()`
- `protect_worker_initial_stats()`
- `protect_worker_sensitive_columns()`
- `protect_worker_shift_fields()`
- `qf_guard_booking_history_hide()`
- `quickcoins_redemption_value(p_coins integer)`
- `record_emergency_activity(p_worker_id uuid, p_event_type text, p_event_source text)`
- `record_quote_negotiation()`
- `record_worker_session_activity(p_event_type text)`
- `reinstate_emergency_eligibility(p_worker_id uuid, p_reason text)`
- `reject_booking(p_booking_id text)`
- `review_emergency_violation(p_shift_id uuid, p_decision text, p_reason text)`
- `set_worker_availability(p_emergency boolean, p_online boolean)`
- `store_booking_private_otps()`
- `submit_booking_review(p_booking_id text, p_rating integer, p_comment text DEFAULT ''::text, p_tags text[] DEFAULT ARRAY[]::text[])`
- `submit_quote(p_request_id uuid, p_amount integer)`
- `sync_emergency_availability_tracking()`
- `sync_emergency_disciplinary_ban()`
- `sync_worker_availability_shifts()`
- `update_worker_location(p_lat double precision, p_lng double precision)`
- `verify_arrival_otp(p_booking_id text, p_entered_otp text)`
- `verify_arrival_otp_customer(p_booking_id text, p_entered_otp text)`
- `verify_completion_otp(p_booking_id text, p_entered_otp text)`
- `verify_completion_otp_customer(p_booking_id text, p_entered_otp text)`
- `withdraw_quote(p_quote_id uuid)`
- `worker_can_see_request(p_category text, p_lat double precision, p_lng double precision)`
- `worker_currently_available(p_worker workers)`
- `worker_has_quoted(p_request_id uuid)`
- `worker_matches_category(p_category text)`
- `worker_respond_quote(p_quote_id uuid, p_action text, p_expected_offer integer, p_new_amount integer DEFAULT NULL::integer)`
- `worker_shift_eligible(p_worker workers, p_is_emergency boolean)`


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
- `is_request_owner(p_request_id uuid)`
- `normalize_phone(p text)`
- `post_request(p_category text, p_description text, p_date text, p_time text, p_address text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_is_emergency boolean DEFAULT false, p_payment_method text DEFAULT NULL::text)`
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

Documentation refreshed on 19 December 2026 against the current repository snapshot.

**Database boundary:** The repository contains the B8 synchronized application-definition snapshot and subsequent security updates. It is not a production migration or a complete disaster-recovery backup. Fresh installation and live verification remain separate requirements.

## Security-sensitive RPCs

- get_worker_booking_customer_contacts: restricted booking contact access.
- get_customer_worker_stats: customer-facing professional statistics.
- is_admin: administrator authorization requiring an aal2 session.
- Anonymous execution of unnecessary privileged RPCs is restricted.


## Internal account role protection

- Function: `enforce_exclusive_account_role()`
- Type: SECURITY DEFINER trigger function.
- Direct anonymous and authenticated execution: prohibited.
- Enforces mutually exclusive application role profiles.
- Not a frontend RPC.


## Preferred professional (Task 1)

A completed booking can initiate a one-time request restricted
to the same professional.

The backend verifies ownership, availability, category, service
radius and quotation worker.

Preference fees:
- Rs 50: Househelp, Cleaner.
- Rs 60: Electrician, Plumber, Carpenter, Painter, Massage & Wellness.
- Rs 70: Locksmith, Appliance Repair, Mason, Pest Control, Packers & Movers.

The emergency multiplier applies to the preference fee.

30% of the preference fee, rounded to whole rupees, is added
to worker earnings. Existing service pricing remains unchanged.

QuickPass is not used for preferred requests. Discounts cannot
reduce the preference fee.

Switching an existing preferred request to a normal request
requires explicit cancellation and customer action.

New authenticated RPCs: get_preferred_booking_offer, post_preferred_request, get_worker_requests_with_preference. qf_preference_fee is internal.

## Task 2 — commission

Normal and emergency worker shares are independent app_settings fractions,
initially 0.60 each.

The remainder of the emergency-adjusted service price belongs to QuickFix
before benefits. No additional platform fee applies to new bookings.

Preferred fee is unchanged: 30% worker (rounded), remainder QuickFix.

QuickCoins and QuickPass eligibility and discount rules are unchanged.

New bookings store worker_share_snapshot and worker_earning.
Existing bookings are not rewritten.

Legacy pending bookings without a snapshot retain the previous worker_share
acceptance rule. Retired fee settings remain zero for cached clients.

Admin booking analytics use recorded customer and worker amounts,
not current settings; non-pass balance is not profit.

## Task 3 - Emergency service expansion
Emergency categories: Electrician, Plumber, Locksmith, Appliance Repair, Househelp and Cleaner. Hours remain 8:30 PM to 8:30 AM IST. Approval, emergency opt-in, suspension, shift tracking, reachability and radius rules remain in force. Existing workers are not automatically enrolled. New registrations can opt in; existing workers must be enrolled with their consent through authorized administration. Negotiation, preferred fee, 1.5x default multiplier, independent worker shares, QuickCoins and QuickPass are unchanged.

## Tasks 5 and 6 - Househelp utensil washing

Househelp requests ask whether utensil washing is needed and,
if so, the workload (light, regular or heavy) and a whole-number
people count (1-1000).

No preset family-size bands are used.

These customer-provided details are included in the existing
request description and carried into booking notes and recurring
requests.

They inform professional quotations without changing any price
automatically.

Other categories and Househelp requests without utensil washing
use the existing description unchanged.

### Workload details and revision

Cleaner requests record workload (light, regular, deep) and 1–1000 rooms/areas in the original description; Househelp utensil fields are unchanged.
For new cash or simulated GPay Househelp/Cleaner bookings after arrival, the assigned professional may propose one extra base service charge with a reason. The booked multiplier and worker share remain fixed. The customer alone can approve or decline; the worker can withdraw. Pending requests block completion. Declined/withdrawn requests leave amounts unchanged. QuickPass and pre-migration bookings cannot be revised. Approval preserves existing preference fee and discounts, with incremental simulated GPay or cash; no actual payment service is called. Original request notes and recurring workload remain unchanged. The pricing display is unchanged.
