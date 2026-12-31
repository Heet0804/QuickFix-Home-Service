# Database Documentation - QuickFix

## Current Data Model

| Domain | Main records |
|---|---|
| Accounts | users, workers, admins |
| Settings | app_settings, areas, service_catalog |
| Requests and quotes | service_requests, quotes, quote_negotiation_history |
| Booking lifecycle | bookings, booking_private_otps, booking_otp_attempts |
| Benefits | users QuickCoins fields, campaigns, user_passes |
| Feedback | reviews, disputes |
| Disciplinary records | worker_bans and emergency disciplinary data |
| Job Watch | qf_job_watch |
| Investigation audit | qf_job_watch_history |
| Professional notices | qf_worker_job_watch_notices |
| Warranty | qf_warranty_claims, qf_warranty_history |

## Current Pricing Fields

Booking amounts use recorded values, including:

- base_price and price
- worker_earning
- preference_fee
- worker_share_snapshot
- workload_multiplier_snapshot
- workload_revision
- qf_pricing_version
- qf_visit_fee_snapshot
- discount_amount
- milestone_discount
- qf_paid_at

New standard checkout records use qf_pricing_version = 2, a zero visiting fee snapshot and full agreed quotation earnings. Historical records retain their recorded pricing versions and amounts.

The dynamic fee model, full quotation earnings and optional revision rules are documented in [Current Release Status](RELEASE_STATUS.md).

## Job Watch

Risk records associate a booking with its customer and professional. They preserve quotation changes, reasons, supporting evidence path, compensation state, independent follow-up responses and investigation decisions.

Investigation history records administrator actions. Professional notices track warnings, suspensions and acknowledgments.

## Warranty Lifecycle

qf_warranty_claims has a unique booking reference.

Statuses:

    submitted
    approved
    rework_reported
    needs_review
    resolved
    rejected

qf_warranty_history records authorized changes and notes. Claim submission validates the completed booking and 168-hour eligibility window.

## Loyalty Ledger

No separate loyalty wallet table is required.

The backend derives accumulated rewards from qualifying completed bookings. Existing milestone_discount values represent redemption or reservations.

Cancelled/rejected bookings release their reservations. Approved reductions can lower the reserved discount.

Existing QuickCoins and QuickPass mechanisms remain separate.

## Storage

Relevant buckets include booking-photos, booking-videos, request-photos, request-videos, worker-documents, worker-photos and qf-price-evidence.

Booking and investigation evidence must be accessed through authorized storage policies and signed URLs where applicable.

The price evidence bucket was reported private. Verify current policies for every bucket before deployment approval.

## Snapshot Limitations

The repository contains the reconciled 30 December live definition export and incremental Pricing V2 reconciliation.

The original export describes 36 public tables, 420 columns, 177 functions and 2,245 metadata objects. These are baseline counts, not newly measured totals after the incremental migration.

See sql/LIVE_SNAPSHOT_README.md and sql/pricing-v2-reconciliation.sql. V2 checkout permissions and historical compensation compatibility were reported verified.

Fresh disposable database installation, managed-platform configuration and final runtime verification remain pending. Never run the complete installation against production.

## Historical Table Inventory

The inventory below documents an earlier checked-in snapshot and is not the complete current live schema.

### Earlier Checked-in Table Inventory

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
