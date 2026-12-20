# Database Documentation - QuickFix

## Logical Data Model

QuickFix uses PostgreSQL through Supabase.

| Domain | Tables in the checked-in snapshot |
| --- | --- |
| Accounts | users, workers, admins |
| Configuration | areas, app_settings, service_catalog |
| Marketplace | service_requests, quotes, quote_negotiation_history |
| Translation | request_translations |
| Bookings | bookings |
| Verification | booking_private_otps, booking_otp_attempts |
| Feedback | reviews, disputes |
| Moderation | worker_bans, emergency_disciplinary_records, emergency_reinstatement_history |
| Emergency monitoring | emergency_activity_logs, emergency_shift_history |
| Rewards | campaigns, user_passes |
| Achievements | worker_achievements, worker_bonuses |
| Historical catalog | service_catalog_old_backup |

## Relationships

- Account records correspond to authenticated identities.
- A customer can create multiple service requests.
- A request can receive multiple professional quotations.
- Negotiation history belongs to the corresponding quotation.
- Successful checkout links the agreed quotation and request to a booking.
- Booking records identify the relevant customer and assigned professional.
- Reviews and OTP verification relate to authorized bookings.
- Passes, campaigns and rewards are associated with the relevant account and service rules.

## Integrity Requirements

- Ownership and role authorization.
- Trusted booking creation.
- Valid quotation state and amount.
- Legal booking lifecycle transitions.
- Duplicate request and checkout prevention.
- Protected OTP and verification information.
- Validated payment methods and totals.
- Controlled pass activation and consumption.
- Controlled review submission and reward updates.
- Recurrence ownership and duplicate protection.

## Storage Buckets

| Bucket | Reported current access |
| --- | --- |
| booking-photos | Private |
| worker-documents | Private |
| worker-photos | Public |

These settings were reported during the later security-hardening phase. Confirm them independently against the deployed project.

## Snapshot Limitations

The B8 snapshot contains synchronized application definitions and subsequent security updates. It excludes production records and platform-managed internals. Do not execute installation scripts against production.

## Checked-in Table Inventory

Generated directly from sql/schema.sql.

| Table | Total columns | Columns |
| --- | ---: | --- |
| `admins` | 7 | `id`, `auth_user_id`, `email`, `full_name`, `role`, `is_active`, `created_at` |
| `app_settings` | 3 | `key`, `value`, `description` |
| `areas` | 4 | `id`, `name`, `lat`, `lng` |
| `booking_otp_attempts` | 4 | `booking_id`, `otp_type`, `attempts`, `window_started_at` |
| `booking_private_otps` | 3 | `booking_id`, `arrival_otp`, `completion_otp` |
| `bookings` | 65 | `id`, `user_id`, `worker_id`, `worker_role`, `worker_emoji`, `service`, `date`, `time`, `address`, `notes`, `price`, `base_price`, `payment_method`, `status`, `w_status`, `arrival_otp`, `completion_otp`, `is_emergency`, `is_advance`, `worker_name`, `worker_phone`, `worker_dist`, `worker_earning`, `rated`, `review_rating`, `review_comment`, `created_at`, `completed_at`, `hidden_by_user`, `accepted_at`, `on_way_at`, `arrived_at`, `started_at`, `reviewed_at`, `worker_live_lat`, `worker_live_lng`, `worker_last_seen`, `area_id`, `customer_lat`, `customer_lng`, `is_no_show`, `scheduled_date`, `scheduled_time`, `pass_used`, `priority_booking`, `pass_id`, `route_distance_km`, `eta_minutes`, `address_verified`, `quickcoins_awarded`, `pass_visit_consumed`, `pass_consumed`, `coins_redeemed`, `discount_amount`, `milestone_discount`, `arrival_photo_url`, `completion_photo_url`, `recurrence`, `recurrence_parent_id`, `quantity`, `job_size`, `quickcoins_reward_amount`, `quickcoins_notified_at`, `preference_fee`, `worker_share_snapshot` |
| `campaigns` | 16 | `id`, `title`, `service`, `description`, `price`, `number_of_visits`, `validity_days`, `emergency_included`, `priority_booking`, `offer_start_date`, `offer_end_date`, `priority`, `status`, `created_at`, `purchase_method`, `coin_price` |
| `disputes` | 10 | `id`, `booking_id`, `user_id`, `worker_id`, `reason`, `description`, `status`, `admin_note`, `resolved_at`, `created_at` |
| `emergency_activity_logs` | 6 | `id`, `shift_id`, `event_type`, `event_source`, `event_time`, `created_at` |
| `emergency_disciplinary_records` | 11 | `id`, `shift_id`, `worker_id`, `reviewed_by`, `decision`, `review_reason`, `unavailable_seconds`, `violation_number`, `action_taken`, `ban_id`, `reviewed_at` |
| `emergency_reinstatement_history` | 5 | `id`, `worker_id`, `reinstated_by`, `reason`, `reinstated_at` |
| `emergency_shift_history` | 16 | `id`, `worker_id`, `shift_start`, `shift_end`, `available_seconds`, `unavailable_seconds`, `availability_percentage`, `potential_violation`, `status`, `created_at`, `finalized_at`, `tracking_started_at`, `tracking_complete`, `exclusion_reason`, `last_reachability_status`, `last_reachability_checked_at` |
| `quote_negotiation_history` | 8 | `id`, `quote_id`, `sender_role`, `sender_id`, `action`, `amount`, `round`, `created_at` |
| `quotes` | 10 | `id`, `request_id`, `worker_id`, `amount`, `customer_offer`, `agreed_amount`, `status`, `round`, `created_at`, `updated_at` |
| `request_translations` | 5 | `request_id`, `lang`, `translated_text`, `created_at`, `translation_version` |
| `reviews` | 8 | `id`, `booking_id`, `user_id`, `worker_id`, `rating`, `comment`, `created_at`, `tags` |
| `service_catalog` | 12 | `id`, `skill`, `service_name`, `base_price`, `extra_unit_price`, `max_qty`, `active`, `updated_at`, `allow_sizes`, `std_desc`, `small_desc`, `large_desc` |
| `service_catalog_old_backup` | 3 | `skill`, `service_name`, `base_price` |
| `service_requests` | 22 | `id`, `user_id`, `category`, `description_original`, `description_lang`, `address`, `area_id`, `customer_lat`, `customer_lng`, `scheduled_date`, `scheduled_time`, `is_emergency`, `status`, `accepted_quote_id`, `booking_id`, `created_at`, `expires_at`, `payment_method`, `recurrence`, `recurrence_parent_id`, `preferred_worker_id`, `preference_fee` |
| `user_passes` | 10 | `id`, `user_id`, `campaign_id`, `purchase_date`, `expiry_date`, `visits_remaining`, `total_visits`, `emergency_included`, `priority_booking`, `status` |
| `users` | 15 | `id`, `email`, `name`, `phone`, `role`, `created_at`, `saved_address`, `quickcoins_balance`, `quickcoins_earned`, `quickcoins_redeemed`, `total_completed_bookings`, `saved_area_id`, `saved_lat`, `saved_lng`, `preferred_language` |
| `worker_achievements` | 8 | `id`, `worker_id`, `achievement_id`, `unlocked_at`, `created_at`, `category`, `name`, `description` |
| `worker_bans` | 6 | `id`, `worker_id`, `duration_label`, `banned_at`, `banned_until`, `created_at` |
| `worker_bonuses` | 5 | `id`, `worker_id`, `amount`, `streak_at_award`, `created_at` |
| `workers` | 41 | `id`, `name`, `phone`, `skill`, `radius`, `exp`, `price`, `bio`, `lat`, `lng`, `is_available`, `rating`, `total_jobs`, `emergency_available`, `area`, `accepted_jobs`, `completed_jobs`, `cancelled_jobs`, `no_show_count`, `reliability_score`, `completion_rate`, `activity_score`, `worker_score`, `document_url`, `document_name`, `unlocked_achievements`, `profile_photo_url`, `banned_until`, `ban_count`, `last_ban_duration_label`, `positive_streak`, `bonus_balance`, `verification_status`, `preferred_language`, `current_lat`, `current_lng`, `location_updated_at`, `emergency_online`, `availability_shift_start`, `emergency_revoked`, `emergency_disciplinary_banned_until` |

Total: 25 tables and 305 columns.


The following inventory is generated directly from sql/schema.sql. It describes the repository snapshot, not a live database query.

| Table | Total columns | Publicly documented columns |
| --- | --- | --- |
| `app_settings` | 3 | `key`, `value`, `description` |
| `areas` | 4 | `id`, `name`, `lat`, `lng` |
| `booking_otp_attempts` | 4 | `booking_id`, `otp_type`, `attempts`, `window_started_at` |
| `booking_private_otps` | 3 | `booking_id`, `arrival_otp`, `completion_otp` |
| `bookings` | 61 | `id`, `user_id`, `worker_id`, `worker_role`, `worker_emoji`, `service`, `date`, `time`, `address`, `notes`, `price`, `base_price`, `payment_method`, `status`, `w_status`, `arrival_otp`, `completion_otp`, `is_emergency`, `is_advance`, `worker_name`, `worker_phone`, `worker_dist`, `worker_earning`, `rated`, `review_rating`, `review_comment`, `created_at`, `completed_at`, `hidden_by_user`, `accepted_at`, `on_way_at`, `arrived_at`, `started_at`, `reviewed_at`, `worker_live_lat`, `worker_live_lng`, `worker_last_seen`, `area_id`, `customer_lat`, `customer_lng`, `is_no_show`, `scheduled_date`, `scheduled_time`, `pass_used`, `priority_booking`, `pass_id`, `route_distance_km`, `eta_minutes`, `address_verified`, `quickcoins_awarded`, `pass_visit_consumed`, `pass_consumed`, `coins_redeemed`, `discount_amount`, `milestone_discount`, `arrival_photo_url`, `completion_photo_url`, `recurrence`, `recurrence_parent_id`, `quantity`, `job_size` |
| `campaigns` | 16 | `id`, `title`, `service`, `description`, `price`, `number_of_visits`, `validity_days`, `emergency_included`, `priority_booking`, `offer_start_date`, `offer_end_date`, `priority`, `status`, `created_at`, `purchase_method`, `coin_price` |
| `disputes` | 10 | `id`, `booking_id`, `user_id`, `worker_id`, `reason`, `description`, `status`, `resolved_at`, `created_at` |
| `quote_negotiation_history` | 8 | `id`, `quote_id`, `sender_role`, `sender_id`, `action`, `amount`, `round`, `created_at` |
| `quotes` | 10 | `id`, `request_id`, `worker_id`, `amount`, `customer_offer`, `agreed_amount`, `status`, `round`, `created_at`, `updated_at` |
| `request_translations` | 5 | `request_id`, `lang`, `translated_text`, `created_at`, `translation_version` |
| `reviews` | 8 | `id`, `booking_id`, `user_id`, `worker_id`, `rating`, `comment`, `created_at`, `tags` |
| `service_catalog` | 12 | `id`, `skill`, `service_name`, `base_price`, `extra_unit_price`, `max_qty`, `active`, `updated_at`, `allow_sizes`, `std_desc`, `small_desc`, `large_desc` |
| `service_catalog_old_backup` | 3 | `skill`, `service_name`, `base_price` |
| `service_requests` | 18 | `id`, `user_id`, `category`, `description_original`, `description_lang`, `address`, `area_id`, `customer_lat`, `customer_lng`, `scheduled_date`, `scheduled_time`, `is_emergency`, `status`, `accepted_quote_id`, `booking_id`, `created_at`, `expires_at`, `payment_method` |
| `user_passes` | 10 | `id`, `user_id`, `campaign_id`, `purchase_date`, `expiry_date`, `visits_remaining`, `total_visits`, `emergency_included`, `priority_booking`, `status` |
| `users` | 15 | `id`, `email`, `name`, `phone`, `role`, `created_at`, `saved_address`, `quickcoins_balance`, `quickcoins_earned`, `quickcoins_redeemed`, `total_completed_bookings`, `saved_area_id`, `saved_lat`, `saved_lng`, `preferred_language` |
| `worker_achievements` | 8 | `id`, `worker_id`, `achievement_id`, `unlocked_at`, `created_at`, `category`, `name`, `description` |
| `worker_bans` | 6 | `id`, `worker_id`, `duration_label`, `banned_at`, `banned_until`, `created_at` |
| `worker_bonuses` | 5 | `id`, `worker_id`, `amount`, `streak_at_award`, `created_at` |
| `workers` | 34 | `id`, `name`, `phone`, `skill`, `radius`, `exp`, `price`, `bio`, `lat`, `lng`, `is_available`, `rating`, `total_jobs`, `emergency_available`, `area`, `accepted_jobs`, `completed_jobs`, `cancelled_jobs`, `no_show_count`, `reliability_score`, `completion_rate`, `activity_score`, `worker_score`, `document_url`, `document_name`, `unlocked_achievements`, `profile_photo_url`, `banned_until`, `ban_count`, `last_ban_duration_label`, `positive_streak`, `bonus_balance`, `verification_status`, `preferred_language` |

Documentation refreshed on 19 December 2026 against the current repository snapshot.

**Database boundary:** The repository contains the B8 synchronized application-definition snapshot and subsequent security updates. It is not a production migration or a complete disaster-recovery backup. Fresh installation and live verification remain separate requirements.


## Exclusive account role profiles

- public.users: customer profiles only.
- public.workers: professional profiles only.
- public.admins: administrator profiles only.
- auth.users: shared Supabase authentication identities.

An authentication identity cannot simultaneously belong to
multiple application role tables.

Database triggers enforce role isolation during profile insertion
and relevant identity updates. The users role constraint permits
only the customer role.

The role-isolation update adds one function and three triggers,
without adding tables or columns.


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

New columns: service_requests.preferred_worker_id, service_requests.preference_fee, bookings.preference_fee.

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

### Workload details and revision

Cleaner requests record workload (light, regular, deep) and 1–1000 rooms/areas in the original description; Househelp utensil fields are unchanged.
For new cash or simulated GPay Househelp/Cleaner bookings after arrival, the assigned professional may propose one extra base service charge with a reason. The booked multiplier and worker share remain fixed. The customer alone can approve or decline; the worker can withdraw. Pending requests block completion. Declined/withdrawn requests leave amounts unchanged. QuickPass and pre-migration bookings cannot be revised. Approval preserves existing preference fee and discounts, with incremental simulated GPay or cash; no actual payment service is called. Original request notes and recurring workload remain unchanged. The pricing display is unchanged.
