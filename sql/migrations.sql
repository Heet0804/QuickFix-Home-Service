-- QuickFix fresh installation snapshot. Never run against production.
-- Execute only on a disposable fresh Supabase project.


-- ===== schema.sql =====
-- QuickFix live schema snapshot (2026-12-03). Fresh Supabase only.

-- Numeric precision/scale and sequence ownership inferred where not exported.

BEGIN;

SET LOCAL search_path = public, extensions, pg_catalog;

CREATE SEQUENCE public.admins_id_seq AS bigint;

CREATE SEQUENCE public.areas_id_seq AS bigint;

CREATE SEQUENCE public.campaigns_id_seq AS bigint;

CREATE SEQUENCE public.worker_achievements_id_seq AS bigint;

CREATE TABLE public."admins" (
    "id" bigint DEFAULT nextval('admins_id_seq'::regclass) NOT NULL,
    "auth_user_id" uuid,
    "email" text NOT NULL,
    "full_name" text,
    "role" text DEFAULT 'admin'::text NOT NULL,
    "is_active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp without time zone DEFAULT now()
);

ALTER TABLE public."admins" ENABLE ROW LEVEL SECURITY;

CREATE TABLE public."app_settings" (
    "key" text NOT NULL,
    "value" numeric NOT NULL,
    "description" text
);

ALTER TABLE public."app_settings" ENABLE ROW LEVEL SECURITY;

CREATE TABLE public."areas" (
    "id" bigint DEFAULT nextval('areas_id_seq'::regclass) NOT NULL,
    "name" text NOT NULL,
    "lat" double precision NOT NULL,
    "lng" double precision NOT NULL
);

ALTER TABLE public."areas" ENABLE ROW LEVEL SECURITY;

CREATE TABLE public."booking_otp_attempts" (
    "booking_id" text NOT NULL,
    "otp_type" text NOT NULL,
    "attempts" integer DEFAULT 0 NOT NULL,
    "window_started_at" timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE public."booking_otp_attempts" ENABLE ROW LEVEL SECURITY;

CREATE TABLE public."booking_private_otps" (
    "booking_id" text NOT NULL,
    "arrival_otp" text,
    "completion_otp" text
);

ALTER TABLE public."booking_private_otps" ENABLE ROW LEVEL SECURITY;

CREATE TABLE public."bookings" (
    "id" text NOT NULL,
    "user_id" uuid,
    "worker_id" uuid,
    "worker_role" text,
    "worker_emoji" text,
    "service" text,
    "date" text,
    "time" text,
    "address" text,
    "notes" text,
    "price" integer,
    "base_price" integer,
    "payment_method" text,
    "status" text DEFAULT 'Confirmed'::text,
    "w_status" text DEFAULT 'available'::text,
    "arrival_otp" text,
    "completion_otp" text,
    "is_emergency" boolean DEFAULT false,
    "is_advance" boolean DEFAULT false,
    "worker_name" text,
    "worker_phone" text,
    "worker_dist" double precision,
    "worker_earning" integer,
    "rated" boolean DEFAULT false,
    "review_rating" integer,
    "review_comment" text,
    "created_at" timestamp with time zone DEFAULT now(),
    "completed_at" timestamp with time zone,
    "hidden_by_user" boolean DEFAULT false,
    "accepted_at" timestamp with time zone,
    "on_way_at" timestamp with time zone,
    "arrived_at" timestamp with time zone,
    "started_at" timestamp with time zone,
    "reviewed_at" timestamp with time zone,
    "worker_live_lat" double precision,
    "worker_live_lng" double precision,
    "worker_last_seen" timestamp with time zone,
    "area_id" bigint,
    "customer_lat" double precision,
    "customer_lng" double precision,
    "is_no_show" boolean DEFAULT false NOT NULL,
    "scheduled_date" date NOT NULL,
    "scheduled_time" time without time zone,
    "pass_used" boolean DEFAULT false,
    "priority_booking" boolean DEFAULT false,
    "pass_id" bigint,
    "route_distance_km" double precision,
    "eta_minutes" integer,
    "address_verified" boolean DEFAULT false,
    "quickcoins_awarded" boolean DEFAULT false NOT NULL,
    "pass_visit_consumed" boolean DEFAULT false NOT NULL,
    "pass_consumed" boolean DEFAULT false NOT NULL,
    "coins_redeemed" integer DEFAULT 0 NOT NULL,
    "discount_amount" integer DEFAULT 0 NOT NULL,
    "milestone_discount" integer DEFAULT 0 NOT NULL,
    "arrival_photo_url" text,
    "completion_photo_url" text,
    "recurrence" text,
    "recurrence_parent_id" text,
    "quantity" integer DEFAULT 1 NOT NULL,
    "job_size" text DEFAULT 'standard'::text NOT NULL
);

ALTER TABLE public."bookings" ENABLE ROW LEVEL SECURITY;

CREATE TABLE public."campaigns" (
    "id" bigint DEFAULT nextval('campaigns_id_seq'::regclass) NOT NULL,
    "title" text NOT NULL,
    "service" text NOT NULL,
    "description" text,
    "price" numeric NOT NULL,
    "number_of_visits" integer DEFAULT 1 NOT NULL,
    "validity_days" integer NOT NULL,
    "emergency_included" boolean DEFAULT false NOT NULL,
    "priority_booking" boolean DEFAULT false NOT NULL,
    "offer_start_date" timestamp without time zone NOT NULL,
    "offer_end_date" timestamp without time zone NOT NULL,
    "priority" integer DEFAULT 1 NOT NULL,
    "status" text DEFAULT 'active'::text NOT NULL,
    "created_at" timestamp without time zone DEFAULT now(),
    "purchase_method" text DEFAULT 'gpay'::text NOT NULL,
    "coin_price" integer DEFAULT 0 NOT NULL
);

ALTER TABLE public."campaigns" ENABLE ROW LEVEL SECURITY;

CREATE TABLE public."disputes" (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "booking_id" text NOT NULL,
    "user_id" uuid NOT NULL,
    "worker_id" uuid,
    "reason" text NOT NULL,
    "description" text,
    "status" text DEFAULT 'open'::text NOT NULL,
    "admin_note" text,
    "resolved_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE public."disputes" ENABLE ROW LEVEL SECURITY;

CREATE TABLE public."quote_negotiation_history" (
    "id" bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
    "quote_id" uuid NOT NULL,
    "sender_role" text NOT NULL,
    "sender_id" uuid,
    "action" text NOT NULL,
    "amount" integer,
    "round" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE public."quote_negotiation_history" ENABLE ROW LEVEL SECURITY;

CREATE TABLE public."quotes" (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "request_id" uuid NOT NULL,
    "worker_id" uuid NOT NULL,
    "amount" integer NOT NULL,
    "customer_offer" integer,
    "agreed_amount" integer,
    "status" text DEFAULT 'quoted'::text NOT NULL,
    "round" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE public."quotes" ENABLE ROW LEVEL SECURITY;

CREATE TABLE public."request_translations" (
    "request_id" uuid NOT NULL,
    "lang" text NOT NULL,
    "translated_text" text NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "translation_version" integer DEFAULT 1 NOT NULL
);

ALTER TABLE public."request_translations" ENABLE ROW LEVEL SECURITY;

CREATE TABLE public."reviews" (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "booking_id" text,
    "user_id" uuid,
    "worker_id" uuid,
    "rating" integer,
    "comment" text,
    "created_at" timestamp with time zone DEFAULT now(),
    "tags" text[] DEFAULT '{}'::text[]
);

ALTER TABLE public."reviews" ENABLE ROW LEVEL SECURITY;

CREATE TABLE public."service_catalog" (
    "id" bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
    "skill" text NOT NULL,
    "service_name" text NOT NULL,
    "base_price" integer NOT NULL,
    "extra_unit_price" integer DEFAULT 0 NOT NULL,
    "max_qty" integer DEFAULT 1 NOT NULL,
    "active" boolean DEFAULT true NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
    "allow_sizes" boolean DEFAULT true NOT NULL,
    "std_desc" text,
    "small_desc" text,
    "large_desc" text
);

ALTER TABLE public."service_catalog" ENABLE ROW LEVEL SECURITY;

CREATE TABLE public."service_catalog_old_backup" (
    "skill" text NOT NULL,
    "service_name" text NOT NULL,
    "base_price" integer NOT NULL
);

ALTER TABLE public."service_catalog_old_backup" ENABLE ROW LEVEL SECURITY;

CREATE TABLE public."service_requests" (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "user_id" uuid NOT NULL,
    "category" text NOT NULL,
    "description_original" text NOT NULL,
    "description_lang" text DEFAULT 'und'::text NOT NULL,
    "address" text,
    "area_id" bigint,
    "customer_lat" double precision,
    "customer_lng" double precision,
    "scheduled_date" date NOT NULL,
    "scheduled_time" time without time zone,
    "is_emergency" boolean DEFAULT false NOT NULL,
    "status" text DEFAULT 'open'::text NOT NULL,
    "accepted_quote_id" uuid,
    "booking_id" text,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "expires_at" timestamp with time zone DEFAULT (now() + '24:00:00'::interval) NOT NULL,
    "payment_method" text
);

ALTER TABLE public."service_requests" ENABLE ROW LEVEL SECURITY;

CREATE TABLE public."user_passes" (
    "id" bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
    "user_id" uuid NOT NULL,
    "campaign_id" bigint NOT NULL,
    "purchase_date" timestamp with time zone DEFAULT now() NOT NULL,
    "expiry_date" timestamp with time zone NOT NULL,
    "visits_remaining" integer NOT NULL,
    "total_visits" integer NOT NULL,
    "emergency_included" boolean DEFAULT false NOT NULL,
    "priority_booking" boolean DEFAULT false NOT NULL,
    "status" text DEFAULT 'active'::text NOT NULL
);

ALTER TABLE public."user_passes" ENABLE ROW LEVEL SECURITY;

CREATE TABLE public."users" (
    "id" uuid NOT NULL,
    "email" text NOT NULL,
    "name" text,
    "phone" text,
    "role" text DEFAULT 'user'::text,
    "created_at" timestamp with time zone DEFAULT now(),
    "saved_address" text,
    "quickcoins_balance" integer DEFAULT 0 NOT NULL,
    "quickcoins_earned" integer DEFAULT 0 NOT NULL,
    "quickcoins_redeemed" integer DEFAULT 0 NOT NULL,
    "total_completed_bookings" integer DEFAULT 0 NOT NULL,
    "saved_area_id" bigint,
    "saved_lat" double precision,
    "saved_lng" double precision,
    "preferred_language" text DEFAULT 'en'::text NOT NULL
);

ALTER TABLE public."users" ENABLE ROW LEVEL SECURITY;

CREATE TABLE public."worker_achievements" (
    "id" bigint DEFAULT nextval('worker_achievements_id_seq'::regclass) NOT NULL,
    "worker_id" uuid NOT NULL,
    "achievement_id" text NOT NULL,
    "unlocked_at" timestamp with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "category" text NOT NULL,
    "name" text NOT NULL,
    "description" text NOT NULL
);

ALTER TABLE public."worker_achievements" ENABLE ROW LEVEL SECURITY;

CREATE TABLE public."worker_bans" (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "worker_id" uuid NOT NULL,
    "duration_label" text NOT NULL,
    "banned_at" timestamp with time zone DEFAULT now() NOT NULL,
    "banned_until" timestamp with time zone NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE public."worker_bans" ENABLE ROW LEVEL SECURITY;

CREATE TABLE public."worker_bonuses" (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "worker_id" uuid NOT NULL,
    "amount" numeric NOT NULL,
    "streak_at_award" integer NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE public."worker_bonuses" ENABLE ROW LEVEL SECURITY;

CREATE TABLE public."workers" (
    "id" uuid NOT NULL,
    "name" text,
    "phone" text,
    "skill" text,
    "radius" integer DEFAULT 10,
    "exp" text,
    "price" integer,
    "bio" text,
    "lat" double precision,
    "lng" double precision,
    "is_available" boolean DEFAULT false,
    "rating" double precision DEFAULT 0,
    "total_jobs" integer DEFAULT 0,
    "emergency_available" boolean DEFAULT false,
    "area" text,
    "accepted_jobs" integer DEFAULT 0,
    "completed_jobs" integer DEFAULT 0,
    "cancelled_jobs" integer DEFAULT 0,
    "no_show_count" integer DEFAULT 0,
    "reliability_score" numeric DEFAULT 0,
    "completion_rate" numeric DEFAULT 100,
    "activity_score" numeric DEFAULT 100,
    "worker_score" numeric DEFAULT 100,
    "document_url" text,
    "document_name" text,
    "unlocked_achievements" jsonb DEFAULT '[]'::jsonb,
    "profile_photo_url" text,
    "banned_until" timestamp with time zone,
    "ban_count" integer DEFAULT 0 NOT NULL,
    "last_ban_duration_label" text,
    "positive_streak" integer DEFAULT 0 NOT NULL,
    "bonus_balance" numeric DEFAULT 0 NOT NULL,
    "verification_status" text DEFAULT 'pending'::text NOT NULL,
    "preferred_language" text DEFAULT 'en'::text NOT NULL
);

ALTER TABLE public."workers" ENABLE ROW LEVEL SECURITY;

ALTER SEQUENCE public.admins_id_seq OWNED BY public.admins.id;

ALTER SEQUENCE public.areas_id_seq OWNED BY public.areas.id;

ALTER SEQUENCE public.campaigns_id_seq OWNED BY public.campaigns.id;

ALTER SEQUENCE public.worker_achievements_id_seq OWNED BY public.worker_achievements.id;

ALTER TABLE public."admins" ADD CONSTRAINT "admins_auth_user_id_key" UNIQUE (auth_user_id);

ALTER TABLE public."admins" ADD CONSTRAINT "admins_email_key" UNIQUE (email);

ALTER TABLE public."admins" ADD CONSTRAINT "admins_pkey" PRIMARY KEY (id);

ALTER TABLE public."app_settings" ADD CONSTRAINT "app_settings_pkey" PRIMARY KEY (key);

ALTER TABLE public."areas" ADD CONSTRAINT "areas_lat_check" CHECK (((lat >= ('-90'::integer)::double precision) AND (lat <= (90)::double precision)));

ALTER TABLE public."areas" ADD CONSTRAINT "areas_lng_check" CHECK (((lng >= ('-180'::integer)::double precision) AND (lng <= (180)::double precision)));

ALTER TABLE public."areas" ADD CONSTRAINT "areas_name_key" UNIQUE (name);

ALTER TABLE public."areas" ADD CONSTRAINT "areas_pkey" PRIMARY KEY (id);

ALTER TABLE public."booking_otp_attempts" ADD CONSTRAINT "booking_otp_attempts_attempts_check" CHECK ((attempts >= 0));

ALTER TABLE public."booking_otp_attempts" ADD CONSTRAINT "booking_otp_attempts_otp_type_check" CHECK ((otp_type = ANY (ARRAY['arrival'::text, 'completion'::text])));

ALTER TABLE public."booking_otp_attempts" ADD CONSTRAINT "booking_otp_attempts_pkey" PRIMARY KEY (booking_id, otp_type);

ALTER TABLE public."booking_private_otps" ADD CONSTRAINT "booking_private_otps_pkey" PRIMARY KEY (booking_id);

ALTER TABLE public."bookings" ADD CONSTRAINT "booking_public_otps_must_be_null" CHECK (((arrival_otp IS NULL) AND (completion_otp IS NULL)));

ALTER TABLE public."bookings" ADD CONSTRAINT "bookings_base_price_check" CHECK (((base_price IS NULL) OR (base_price >= 0)));

ALTER TABLE public."bookings" ADD CONSTRAINT "bookings_customer_lat_check" CHECK (((customer_lat IS NULL) OR ((customer_lat >= ('-90'::integer)::double precision) AND (customer_lat <= (90)::double precision))));

ALTER TABLE public."bookings" ADD CONSTRAINT "bookings_customer_lng_check" CHECK (((customer_lng IS NULL) OR ((customer_lng >= ('-180'::integer)::double precision) AND (customer_lng <= (180)::double precision))));

ALTER TABLE public."bookings" ADD CONSTRAINT "bookings_eta_minutes_check" CHECK (((eta_minutes IS NULL) OR (eta_minutes >= 0)));

ALTER TABLE public."bookings" ADD CONSTRAINT "bookings_job_size_check" CHECK ((job_size = ANY (ARRAY['small'::text, 'standard'::text, 'large'::text])));

ALTER TABLE public."bookings" ADD CONSTRAINT "bookings_pkey" PRIMARY KEY (id);

ALTER TABLE public."bookings" ADD CONSTRAINT "bookings_price_check" CHECK (((price IS NULL) OR (price >= 0)));

ALTER TABLE public."bookings" ADD CONSTRAINT "bookings_quantity_check" CHECK (((quantity >= 1) AND (quantity <= 20)));

ALTER TABLE public."bookings" ADD CONSTRAINT "bookings_review_rating_check" CHECK (((review_rating IS NULL) OR ((review_rating >= 1) AND (review_rating <= 5))));

ALTER TABLE public."bookings" ADD CONSTRAINT "bookings_route_distance_km_check" CHECK (((route_distance_km IS NULL) OR (route_distance_km >= (0)::double precision)));

ALTER TABLE public."bookings" ADD CONSTRAINT "bookings_status_check" CHECK ((status = ANY (ARRAY['Pending'::text, 'Scheduled'::text, 'Confirmed'::text, 'Accepted'::text, 'Worker on Way'::text, 'Arrived'::text, 'Completed'::text, 'Cancelled'::text, 'Rejected'::text])));

ALTER TABLE public."bookings" ADD CONSTRAINT "bookings_worker_dist_check" CHECK (((worker_dist IS NULL) OR (worker_dist >= (0)::double precision)));

ALTER TABLE public."bookings" ADD CONSTRAINT "bookings_worker_earning_check" CHECK (((worker_earning IS NULL) OR (worker_earning >= 0)));

ALTER TABLE public."campaigns" ADD CONSTRAINT "campaigns_date_order_check" CHECK ((offer_end_date > offer_start_date));

ALTER TABLE public."campaigns" ADD CONSTRAINT "campaigns_pkey" PRIMARY KEY (id);

ALTER TABLE public."campaigns" ADD CONSTRAINT "campaigns_price_check" CHECK ((price >= (0)::numeric));

ALTER TABLE public."campaigns" ADD CONSTRAINT "campaigns_purchase_method_check" CHECK ((purchase_method = ANY (ARRAY['gpay'::text, 'coins'::text])));

ALTER TABLE public."campaigns" ADD CONSTRAINT "campaigns_status_check" CHECK ((status = ANY (ARRAY['active'::text, 'inactive'::text])));

ALTER TABLE public."campaigns" ADD CONSTRAINT "campaigns_validity_check" CHECK ((validity_days >= 1));

ALTER TABLE public."campaigns" ADD CONSTRAINT "campaigns_visits_check" CHECK ((number_of_visits >= 1));

ALTER TABLE public."disputes" ADD CONSTRAINT "disputes_pkey" PRIMARY KEY (id);

ALTER TABLE public."quote_negotiation_history" ADD CONSTRAINT "negotiation_sender_check" CHECK ((((sender_role = 'system'::text) AND (sender_id IS NULL)) OR ((sender_role = ANY (ARRAY['customer'::text, 'worker'::text])) AND (sender_id IS NOT NULL))));

ALTER TABLE public."quote_negotiation_history" ADD CONSTRAINT "quote_negotiation_history_action_check" CHECK ((action = ANY (ARRAY['initial_quote'::text, 'updated_quote'::text, 'counter_offer'::text, 'revised_quote'::text, 'offer_accepted'::text, 'offer_declined'::text, 'quote_withdrawn'::text, 'request_cancelled'::text, 'booking_confirmed'::text])));

ALTER TABLE public."quote_negotiation_history" ADD CONSTRAINT "quote_negotiation_history_amount_check" CHECK (((amount IS NULL) OR (amount > 0)));

ALTER TABLE public."quote_negotiation_history" ADD CONSTRAINT "quote_negotiation_history_pkey" PRIMARY KEY (id);

ALTER TABLE public."quote_negotiation_history" ADD CONSTRAINT "quote_negotiation_history_round_check" CHECK (((round >= 0) AND (round <= 3)));

ALTER TABLE public."quote_negotiation_history" ADD CONSTRAINT "quote_negotiation_history_sender_role_check" CHECK ((sender_role = ANY (ARRAY['customer'::text, 'worker'::text, 'system'::text])));

ALTER TABLE public."quotes" ADD CONSTRAINT "quotes_agreed_check" CHECK (((agreed_amount IS NULL) OR (agreed_amount > 0)));

ALTER TABLE public."quotes" ADD CONSTRAINT "quotes_amount_check" CHECK ((amount > 0));

ALTER TABLE public."quotes" ADD CONSTRAINT "quotes_offer_check" CHECK (((customer_offer IS NULL) OR (customer_offer > 0)));

ALTER TABLE public."quotes" ADD CONSTRAINT "quotes_one_per_worker" UNIQUE (request_id, worker_id);

ALTER TABLE public."quotes" ADD CONSTRAINT "quotes_pkey" PRIMARY KEY (id);

ALTER TABLE public."quotes" ADD CONSTRAINT "quotes_round_check" CHECK (((round >= 0) AND (round <= 3)));

ALTER TABLE public."quotes" ADD CONSTRAINT "quotes_status_check" CHECK ((status = ANY (ARRAY['quoted'::text, 'countered'::text, 'agreed'::text, 'accepted'::text, 'declined'::text, 'withdrawn'::text])));

ALTER TABLE public."request_translations" ADD CONSTRAINT "request_translations_pkey" PRIMARY KEY (request_id, lang);

ALTER TABLE public."reviews" ADD CONSTRAINT "reviews_booking_id_key" UNIQUE (booking_id);

ALTER TABLE public."reviews" ADD CONSTRAINT "reviews_pkey" PRIMARY KEY (id);

ALTER TABLE public."reviews" ADD CONSTRAINT "reviews_rating_check" CHECK (((rating >= 1) AND (rating <= 5)));

ALTER TABLE public."service_catalog" ADD CONSTRAINT "service_catalog_base_price_check" CHECK ((base_price >= 0));

ALTER TABLE public."service_catalog" ADD CONSTRAINT "service_catalog_extra_unit_price_check" CHECK ((extra_unit_price >= 0));

ALTER TABLE public."service_catalog" ADD CONSTRAINT "service_catalog_max_qty_check" CHECK ((max_qty >= 1));

ALTER TABLE public."service_catalog" ADD CONSTRAINT "service_catalog_v2_pkey" PRIMARY KEY (id);

ALTER TABLE public."service_catalog" ADD CONSTRAINT "service_catalog_v2_uniq" UNIQUE (skill, service_name);

ALTER TABLE public."service_catalog_old_backup" ADD CONSTRAINT "service_catalog_pkey" PRIMARY KEY (skill, service_name);

ALTER TABLE public."service_requests" ADD CONSTRAINT "service_requests_desc_len_check" CHECK (((char_length(description_original) >= 5) AND (char_length(description_original) <= 1000)));

ALTER TABLE public."service_requests" ADD CONSTRAINT "service_requests_lat_check" CHECK (((customer_lat IS NULL) OR ((customer_lat >= ('-90'::integer)::double precision) AND (customer_lat <= (90)::double precision))));

ALTER TABLE public."service_requests" ADD CONSTRAINT "service_requests_lng_check" CHECK (((customer_lng IS NULL) OR ((customer_lng >= ('-180'::integer)::double precision) AND (customer_lng <= (180)::double precision))));

ALTER TABLE public."service_requests" ADD CONSTRAINT "service_requests_pkey" PRIMARY KEY (id);

ALTER TABLE public."service_requests" ADD CONSTRAINT "service_requests_status_check" CHECK ((status = ANY (ARRAY['open'::text, 'booked'::text, 'cancelled'::text, 'expired'::text])));

ALTER TABLE public."user_passes" ADD CONSTRAINT "user_passes_expiry_check" CHECK ((expiry_date > purchase_date));

ALTER TABLE public."user_passes" ADD CONSTRAINT "user_passes_pkey" PRIMARY KEY (id);

ALTER TABLE public."user_passes" ADD CONSTRAINT "user_passes_total_visits_check" CHECK ((total_visits >= 1));

ALTER TABLE public."user_passes" ADD CONSTRAINT "user_passes_visits_remaining_check" CHECK ((visits_remaining >= 0));

ALTER TABLE public."users" ADD CONSTRAINT "users_email_key" UNIQUE (email);

ALTER TABLE public."users" ADD CONSTRAINT "users_pkey" PRIMARY KEY (id);

ALTER TABLE public."users" ADD CONSTRAINT "users_preferred_language_check" CHECK ((preferred_language = ANY (ARRAY['en'::text, 'hinglish'::text])));

ALTER TABLE public."users" ADD CONSTRAINT "users_quickcoins_balance_check" CHECK ((quickcoins_balance >= 0));

ALTER TABLE public."users" ADD CONSTRAINT "users_quickcoins_earned_check" CHECK ((quickcoins_earned >= 0));

ALTER TABLE public."users" ADD CONSTRAINT "users_quickcoins_redeemed_check" CHECK ((quickcoins_redeemed >= 0));

ALTER TABLE public."users" ADD CONSTRAINT "users_role_check" CHECK ((role = ANY (ARRAY['user'::text, 'worker'::text, 'admin'::text])));

ALTER TABLE public."users" ADD CONSTRAINT "users_saved_lat_check" CHECK (((saved_lat IS NULL) OR ((saved_lat >= ('-90'::integer)::double precision) AND (saved_lat <= (90)::double precision))));

ALTER TABLE public."users" ADD CONSTRAINT "users_saved_lng_check" CHECK (((saved_lng IS NULL) OR ((saved_lng >= ('-180'::integer)::double precision) AND (saved_lng <= (180)::double precision))));

ALTER TABLE public."worker_achievements" ADD CONSTRAINT "worker_achievements_achievement_id_check" CHECK ((achievement_id = ANY (ARRAY['job-1'::text, 'job-10'::text, 'job-25'::text, 'job-50'::text, 'job-100'::text, 'rate-5first'::text, 'rate-45'::text, 'rate-48'::text, 'rate-50'::text, 'rel-90'::text, 'rel-95'::text, 'rel-100'::text, 'act-25'::text, 'act-50'::text, 'act-75'::text, 'wsc-40'::text, 'wsc-60'::text, 'wsc-80'::text, 'wsc-95'::text])));

ALTER TABLE public."worker_achievements" ADD CONSTRAINT "worker_achievements_pkey" PRIMARY KEY (id);

ALTER TABLE public."worker_achievements" ADD CONSTRAINT "worker_achievements_worker_id_achievement_id_key" UNIQUE (worker_id, achievement_id);

ALTER TABLE public."worker_bans" ADD CONSTRAINT "worker_bans_pkey" PRIMARY KEY (id);

ALTER TABLE public."worker_bonuses" ADD CONSTRAINT "worker_bonuses_pkey" PRIMARY KEY (id);

ALTER TABLE public."workers" ADD CONSTRAINT "workers_lat_check" CHECK (((lat IS NULL) OR ((lat >= ('-90'::integer)::double precision) AND (lat <= (90)::double precision))));

ALTER TABLE public."workers" ADD CONSTRAINT "workers_lng_check" CHECK (((lng IS NULL) OR ((lng >= ('-180'::integer)::double precision) AND (lng <= (180)::double precision))));

ALTER TABLE public."workers" ADD CONSTRAINT "workers_pkey" PRIMARY KEY (id);

ALTER TABLE public."workers" ADD CONSTRAINT "workers_preferred_language_check" CHECK ((preferred_language = ANY (ARRAY['en'::text, 'hinglish'::text])));

ALTER TABLE public."workers" ADD CONSTRAINT "workers_price_check" CHECK (((price IS NULL) OR (price >= 0)));

ALTER TABLE public."workers" ADD CONSTRAINT "workers_radius_check" CHECK (((radius IS NULL) OR ((radius >= 1) AND (radius <= 100))));

ALTER TABLE public."workers" ADD CONSTRAINT "workers_rating_check" CHECK (((rating IS NULL) OR ((rating >= (0)::double precision) AND (rating <= (5)::double precision))));

ALTER TABLE public."admins" ADD CONSTRAINT "admins_auth_user_id_fkey" FOREIGN KEY (auth_user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public."booking_otp_attempts" ADD CONSTRAINT "booking_otp_attempts_booking_id_fkey" FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE;

ALTER TABLE public."booking_private_otps" ADD CONSTRAINT "booking_private_otps_booking_id_fkey" FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED;

ALTER TABLE public."bookings" ADD CONSTRAINT "bookings_user_id_fkey" FOREIGN KEY (user_id) REFERENCES users(id);

ALTER TABLE public."bookings" ADD CONSTRAINT "bookings_worker_id_fkey" FOREIGN KEY (worker_id) REFERENCES workers(id);

ALTER TABLE public."disputes" ADD CONSTRAINT "disputes_booking_id_fkey" FOREIGN KEY (booking_id) REFERENCES bookings(id);

ALTER TABLE public."disputes" ADD CONSTRAINT "disputes_user_id_fkey" FOREIGN KEY (user_id) REFERENCES users(id);

ALTER TABLE public."disputes" ADD CONSTRAINT "disputes_worker_id_fkey" FOREIGN KEY (worker_id) REFERENCES workers(id);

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


-- ===== indexes.sql =====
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

-- ===== functions.sql =====
-- QuickFix live definition snapshot, 2026-12-03. Fresh Supabase only; NOT a production migration.
BEGIN;
SET LOCAL search_path = public, extensions, pg_catalog;
-- QuickFix live definition snapshot, 2026-12-03. Fresh Supabase only; NOT a production migration.
SET LOCAL check_function_bodies = false;

CREATE OR REPLACE FUNCTION public._haversine_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision)
 RETURNS double precision
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT 2 * 6371 * asin(sqrt(
    sin(radians(lat2-lat1)/2)^2 +
    cos(radians(lat1))*cos(radians(lat2))*sin(radians(lng2-lng1)/2)^2
  ));
$function$;

CREATE OR REPLACE FUNCTION public.accept_booking(p_booking_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_worker workers%ROWTYPE;
    v_row bookings%ROWTYPE;
    v_target bookings%ROWTYPE;
    v_customer_phone text;
    v_distance double precision;
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Not authenticated'
        );
    END IF;

    -- Lock worker to serialize booking assignments.
    SELECT * INTO v_worker
    FROM workers
    WHERE id = auth.uid()
    FOR UPDATE;

    IF NOT FOUND
       OR v_worker.is_available IS NOT TRUE THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'You are not available to accept jobs'
        );
    END IF;

    -- Prevent suspended workers from accepting jobs.
    IF v_worker.verification_status IS DISTINCT FROM 'approved' THEN
            RETURN jsonb_build_object(
                'success', false,
                'error', 'Your professional account is not approved'
            );
        END IF;

        IF v_worker.banned_until IS NOT NULL
       AND v_worker.banned_until > now() THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Your account is currently suspended'
        );
    END IF;

    -- Prevent multiple active assignments.
    IF EXISTS (
        SELECT 1
        FROM bookings
        WHERE worker_id = v_worker.id
          AND status IN (
              'Accepted',
              'Worker on Way',
              'Arrived'
          )
    ) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Complete your current job before accepting another'
        );
    END IF;

    -- Lock and validate the target booking.
    SELECT * INTO v_target
    FROM bookings
    WHERE id = p_booking_id
    FOR UPDATE;

    IF NOT FOUND
       OR v_target.worker_id IS NOT NULL
       OR v_target.status IS DISTINCT FROM 'Pending' THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This job has already been accepted or is no longer available'
        );
    END IF;

    -- Preserve self-booking prevention.
    IF v_target.user_id = auth.uid() THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This job cannot be assigned to you.'
        );
    END IF;

    SELECT phone INTO v_customer_phone
    FROM users
    WHERE id = v_target.user_id;

    IF v_customer_phone IS NOT NULL
       AND v_worker.phone IS NOT NULL
       AND regexp_replace(
           v_customer_phone, '[^0-9]', '', 'g'
       ) <> ''
       AND regexp_replace(
           v_customer_phone, '[^0-9]', '', 'g'
       ) = regexp_replace(
           v_worker.phone, '[^0-9]', '', 'g'
       ) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This job cannot be assigned to you.'
        );
    END IF;

    -- Validate service category.
    IF lower(trim(v_target.worker_role))
       IS DISTINCT FROM lower(trim(v_worker.skill)) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This job is not for your service'
        );
    END IF;

    -- Validate emergency availability.
    IF v_target.is_emergency IS TRUE
       AND v_worker.emergency_available IS NOT TRUE THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Emergency availability is disabled'
        );
    END IF;

    -- Validate location information.
    IF v_target.customer_lat IS NULL
       OR v_target.customer_lng IS NULL
       OR v_worker.lat IS NULL
       OR v_worker.lng IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Required location information is missing'
        );
    END IF;

    v_distance := public._haversine_km(
        v_worker.lat,
        v_worker.lng,
        v_target.customer_lat,
        v_target.customer_lng
    );

    -- Preserve existing proximity restriction.
    IF v_distance <= 0.15 THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This job cannot be assigned to you.'
        );
    END IF;

    -- Validate worker service radius.
    IF v_distance IS NULL
       OR v_distance >
          LEAST(COALESCE(v_worker.radius, 0), 10) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This job is outside your work radius'
        );
    END IF;

    PERFORM set_config(
        'quickfix.trusted_write',
        'true',
        true
    );

    UPDATE bookings
    SET worker_id = auth.uid(),
        worker_name = v_worker.name,
        worker_phone = v_worker.phone,
        worker_dist = v_distance,
        status = 'Accepted',
        w_status = 'Accepted',
        worker_earning = ROUND(
            base_price *
            public.get_setting_num('worker_share', 0.80)
        ),
        accepted_at = now()
    WHERE id = p_booking_id
      AND worker_id IS NULL
      AND status = 'Pending'
    RETURNING * INTO v_row;

    PERFORM set_config(
        'quickfix.trusted_write',
        '',
        true
    );

    IF NOT FOUND OR v_row.id IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This job is no longer available'
        );
    END IF;

    RETURN jsonb_build_object('success', true)
           || to_jsonb(v_row);
END;
$function$;

CREATE OR REPLACE FUNCTION public.accept_quote(p_quote_id uuid, p_expected_amount integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_q quotes%ROWTYPE;
    v_req service_requests%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Not authenticated'
        );
    END IF;

    -- Lock the parent request first.
    SELECT r.* INTO v_req
    FROM service_requests r
    JOIN quotes q ON q.request_id = r.id
    WHERE q.id = p_quote_id
      AND r.user_id = auth.uid()
    FOR UPDATE OF r;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Quote not found'
        );
    END IF;

    IF v_req.status <> 'open'
       OR v_req.expires_at <= now() THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This request is no longer open'
        );
    END IF;

    SELECT * INTO v_q
    FROM quotes
    WHERE id = p_quote_id
      AND request_id = v_req.id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Quote not found'
        );
    END IF;

    -- Allow checkout to resume for an already agreed quote.
    IF v_q.status = 'agreed' THEN

        IF p_expected_amount IS DISTINCT FROM v_q.agreed_amount THEN
            RETURN jsonb_build_object(
                'success', false,
                'error', 'The agreed price has changed.'
            );
        END IF;

        RETURN jsonb_build_object('success', true)
               || to_jsonb(v_q);

    END IF;

    IF v_q.status <> 'quoted' THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This quotation is no longer available'
        );
    END IF;

    IF p_expected_amount IS DISTINCT FROM v_q.amount THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'The price has changed. Please review the latest price.'
        );
    END IF;

    UPDATE quotes
    SET status = 'agreed',
        agreed_amount = v_q.amount,
        updated_at = now()
    WHERE id = p_quote_id
    RETURNING * INTO v_q;

    RETURN jsonb_build_object('success', true)
           || to_jsonb(v_q);

END;
$function$;

CREATE OR REPLACE FUNCTION public.activate_pass(p_campaign_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_campaign campaigns%ROWTYPE;
  v_row user_passes%ROWTYPE;
  v_balance integer;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Not authenticated');
  END IF;

  SELECT * INTO v_campaign FROM campaigns WHERE id = p_campaign_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Campaign not found');
  END IF;

  IF v_campaign.status IS DISTINCT FROM 'active'
     OR now() < v_campaign.offer_start_date
     OR now() > v_campaign.offer_end_date THEN
    RETURN jsonb_build_object('success', false, 'error', 'This offer is no longer available');
  END IF;

  IF EXISTS (
    SELECT 1 FROM user_passes
    WHERE user_id = auth.uid()
      AND campaign_id = p_campaign_id
      AND status = 'active'
      AND expiry_date > now()
  ) THEN
    RETURN jsonb_build_object('success', false, 'error', 'You already have an active pass for this offer');
  END IF;

  /* Phase 7: coin-only campaigns require a real, atomic balance check
     + deduction here — never trusted from the client. GPay campaigns
     are still gated by the existing simulated-payment flow client-side
     (same trust boundary as before, unchanged). */
  IF v_campaign.purchase_method = 'coins' THEN
    SELECT quickcoins_balance INTO v_balance FROM users WHERE id = auth.uid() FOR UPDATE;
    IF v_balance IS NULL OR v_balance < v_campaign.coin_price THEN
      RETURN jsonb_build_object('success', false, 'error', 'Insufficient QuickCoins balance');
    END IF;
  END IF;

  PERFORM set_config('quickfix.trusted_write','true', true);

  IF v_campaign.purchase_method = 'coins' THEN
    UPDATE users
    SET quickcoins_balance = quickcoins_balance - v_campaign.coin_price,
        quickcoins_redeemed = quickcoins_redeemed + v_campaign.coin_price
    WHERE id = auth.uid();
  END IF;

  INSERT INTO user_passes (
    user_id, campaign_id, purchase_date, expiry_date,
    visits_remaining, total_visits, status,
    emergency_included, priority_booking
  ) VALUES (
    auth.uid(), p_campaign_id, now(),
    now() + (v_campaign.validity_days || ' days')::interval,
    v_campaign.number_of_visits, v_campaign.number_of_visits, 'active',
    v_campaign.emergency_included, v_campaign.priority_booking
  )
  RETURNING * INTO v_row;

  RETURN jsonb_build_object('success', true) || to_jsonb(v_row);
END;
$function$;

CREATE OR REPLACE FUNCTION public.award_quickcoins(p_booking_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_bk RECORD;
  v_coins INTEGER;
  v_balance INTEGER;
BEGIN
  SELECT *
  INTO v_bk
  FROM bookings
  WHERE id = p_booking_id
    AND user_id = auth.uid()
  FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Booking not found');
  END IF;
  IF v_bk.status <> 'Completed' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Booking not Completed');
  END IF;
  IF v_bk.quickcoins_awarded THEN
    RETURN jsonb_build_object('success', true, 'coins', 0);
  END IF;
  -- Random reward: 2% to 8% of the booking price (average 5%, same as before),
  -- still never below 5 coins or above 200. Rolled once per booking: the
  -- quickcoins_awarded check above stops a second roll.
  v_coins := LEAST(200, GREATEST(5, ROUND(v_bk.price * (0.02 + random() * 0.06)::numeric)));
  PERFORM set_config('quickfix.trusted_write', 'true', true);
  UPDATE bookings SET quickcoins_awarded = true WHERE id = p_booking_id;
  UPDATE users
  SET quickcoins_balance = quickcoins_balance + v_coins,
      quickcoins_earned = quickcoins_earned + v_coins,
      total_completed_bookings = total_completed_bookings + 1
  WHERE id = auth.uid()
  RETURNING quickcoins_balance INTO v_balance;
  RETURN jsonb_build_object('success', true, 'coins', v_coins, 'balance', v_balance);
END;
$function$;

CREATE OR REPLACE FUNCTION public.can_read_quote_history(p_quote_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
    SELECT
        auth.uid() IS NOT NULL
        AND EXISTS (
            SELECT 1
            FROM public.quotes q
            JOIN public.service_requests sr
                ON sr.id = q.request_id
            WHERE q.id = p_quote_id
              AND (
                  q.worker_id = auth.uid()
                  OR sr.user_id = auth.uid()
                  OR public.is_admin()
              )
        );
$function$;

CREATE OR REPLACE FUNCTION public.can_read_request_translation(p_request_id uuid, p_lang text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$

    SELECT auth.uid() IS NOT NULL
    AND EXISTS (

        SELECT 1
        FROM public.service_requests r

        WHERE r.id = p_request_id

        AND (

            r.user_id = auth.uid()

            OR public.is_admin()

            OR (

                EXISTS (
                    SELECT 1
                    FROM public.workers w
                    WHERE w.id = auth.uid()
                      AND w.preferred_language = p_lang
                      AND w.verification_status = 'approved'
                )

                AND (

                    public.worker_has_quoted(r.id)

                    OR (

                        r.status = 'open'
                        AND r.expires_at > now()

                        AND public.worker_can_see_request(
                            r.category,
                            r.customer_lat,
                            r.customer_lng
                        )

                        AND (

                            r.is_emergency IS NOT TRUE

                            OR EXISTS (
                                SELECT 1
                                FROM public.workers w
                                WHERE w.id = auth.uid()
                                  AND w.emergency_available IS TRUE
                            )

                        )

                    )

                )

            )

        )

    );

$function$;

CREATE OR REPLACE FUNCTION public.cancel_accepted_booking(p_booking_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  PERFORM set_config('quickfix.trusted_write','true', true);
  UPDATE bookings SET status = 'Cancelled', w_status = 'Cancelled'
  WHERE id = p_booking_id AND worker_id = auth.uid() AND status = 'Accepted';
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Booking is no longer in Accepted state.');
  END IF;
  RETURN jsonb_build_object('success', true);
END;
$function$;

CREATE OR REPLACE FUNCTION public.cancel_booking_by_customer(p_booking_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_booking public.bookings%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Not authenticated');
  END IF;

  SELECT *
  INTO v_booking
  FROM public.bookings
  WHERE id = p_booking_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Booking not found');
  END IF;

  IF v_booking.user_id IS DISTINCT FROM auth.uid() THEN
    RETURN jsonb_build_object('success', false, 'error', 'Not your booking');
  END IF;

  IF v_booking.status NOT IN ('Scheduled', 'Confirmed', 'Accepted') THEN
    RETURN jsonb_build_object('success', false, 'error', 'Booking cannot be cancelled');
  END IF;

  UPDATE public.bookings
  SET status = 'Cancelled'
  WHERE id = p_booking_id
    AND user_id = auth.uid()
    AND status IN ('Scheduled', 'Confirmed', 'Accepted');

  RETURN jsonb_build_object('success', true);
END;
$function$;

CREATE OR REPLACE FUNCTION public.cancel_request(p_request_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_req service_requests%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Not authenticated'
        );
    END IF;

    SELECT * INTO v_req
    FROM service_requests
    WHERE id = p_request_id
      AND user_id = auth.uid()
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Request not found'
        );
    END IF;

    IF v_req.status <> 'open' THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Only open requests can be cancelled'
        );
    END IF;

    UPDATE service_requests
    SET status = 'cancelled'
    WHERE id = p_request_id;

    UPDATE quotes
    SET status = 'declined',
        updated_at = now()
    WHERE request_id = p_request_id
      AND status IN (
          'quoted',
          'countered',
          'agreed'
      );

    RETURN jsonb_build_object('success', true);
END;
$function$;

CREATE OR REPLACE FUNCTION public.check_booking_otp_attempt(p_booking_id text, p_otp_type text, p_correct boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_attempts integer;
BEGIN

    INSERT INTO public.booking_otp_attempts (
        booking_id,
        otp_type
    )
    VALUES (
        p_booking_id,
        p_otp_type
    )
    ON CONFLICT DO NOTHING;

    UPDATE public.booking_otp_attempts
    SET
        attempts = 0,
        window_started_at = now()
    WHERE booking_id = p_booking_id
      AND otp_type = p_otp_type
      AND window_started_at <=
          now() - interval '15 minutes';

    SELECT attempts
    INTO v_attempts
    FROM public.booking_otp_attempts
    WHERE booking_id = p_booking_id
      AND otp_type = p_otp_type
    FOR UPDATE;

    IF v_attempts >= 5 THEN
        RETURN false;
    END IF;

    IF p_correct IS TRUE THEN
        DELETE FROM public.booking_otp_attempts
        WHERE booking_id = p_booking_id
          AND otp_type = p_otp_type;

        RETURN true;
    END IF;

    UPDATE public.booking_otp_attempts
    SET attempts = attempts + 1
    WHERE booking_id = p_booking_id
      AND otp_type = p_otp_type;

    RETURN false;

END;
$function$;

CREATE OR REPLACE FUNCTION public.confirm_quote_booking(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint DEFAULT NULL::bigint, p_coins_redeemed integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_q quotes%ROWTYPE;
    v_req service_requests%ROWTYPE;
    v_w workers%ROWTYPE;
    v_row bookings%ROWTYPE;

    v_id text;
    v_base integer;
    v_fee integer;
    v_discount integer;
    v_total integer;
    v_earning integer;
    v_coins integer;
    v_distance double precision;
    v_priority boolean := false;
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Not authenticated'
        );
    END IF;

    -- Lock the parent request first.
    SELECT r.* INTO v_req
    FROM service_requests r
    JOIN quotes q ON q.request_id = r.id
    WHERE q.id = p_quote_id
      AND r.user_id = auth.uid()
    FOR UPDATE OF r;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Request not found'
        );
    END IF;

    -- Prevent duplicate booking creation.
    IF v_req.status = 'booked'
       AND v_req.accepted_quote_id = p_quote_id THEN

        SELECT * INTO v_row
        FROM bookings
        WHERE id = v_req.booking_id
          AND user_id = auth.uid();

        IF FOUND THEN
            RETURN jsonb_build_object(
                'success', true,
                'already_booked', true,
                'booking_id', v_row.id,
                'booking', to_jsonb(v_row)
            );
        END IF;

        RETURN jsonb_build_object(
            'success', false,
            'error', 'Booking record is missing'
        );
    END IF;

    IF v_req.status <> 'open'
       OR v_req.expires_at <= now() THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This request is no longer open'
        );
    END IF;

    -- Lock and validate the selected quotation.
    SELECT * INTO v_q
    FROM quotes
    WHERE id = p_quote_id
      AND request_id = v_req.id
    FOR UPDATE;

    IF NOT FOUND
       OR v_q.status <> 'agreed'
       OR v_q.agreed_amount IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Quotation has not been agreed'
        );
    END IF;

    IF p_expected_amount IS DISTINCT FROM v_q.agreed_amount THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'The agreed price has changed'
        );
    END IF;

    -- Lock the selected worker.
    SELECT * INTO v_w
    FROM workers
    WHERE id = v_q.worker_id
    FOR UPDATE;

    IF NOT FOUND
       OR v_w.is_available IS NOT TRUE THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This professional is no longer available'
        );
    END IF;

    IF v_w.verification_status IS DISTINCT FROM 'approved' THEN
            RETURN jsonb_build_object(
                'success', false,
                'error', 'This professional is not approved'
            );
        END IF;

        IF v_w.banned_until IS NOT NULL
       AND v_w.banned_until > now() THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This professional is unavailable'
        );
    END IF;

    IF v_w.id = auth.uid() THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'You cannot book yourself'
        );
    END IF;

    IF lower(trim(v_w.skill))
       IS DISTINCT FROM lower(trim(v_req.category)) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Professional category no longer matches'
        );
    END IF;

    IF v_req.is_emergency IS TRUE
       AND v_w.emergency_available IS NOT TRUE THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Professional is unavailable for emergency bookings'
        );
    END IF;

    IF EXISTS (
        SELECT 1
        FROM bookings
        WHERE worker_id = v_w.id
          AND status IN (
              'Accepted',
              'Worker on Way',
              'Arrived'
          )
    ) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This professional is busy with another job'
        );
    END IF;

    -- Validate location and service radius.
    IF v_w.lat IS NULL
       OR v_w.lng IS NULL
       OR v_req.customer_lat IS NULL
       OR v_req.customer_lng IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Required location information is missing'
        );
    END IF;

    v_distance := public._haversine_km(
        v_w.lat,
        v_w.lng,
        v_req.customer_lat,
        v_req.customer_lng
    );

    IF v_distance IS NULL
       OR v_distance > LEAST(COALESCE(v_w.radius, 0), 10) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Professional is outside the service radius'
        );
    END IF;

    -- Calculate emergency-adjusted base price.
    v_base := ROUND(
        v_q.agreed_amount *
        CASE
            WHEN v_req.is_emergency IS TRUE
            THEN public.get_setting_num(
                'emergency_multiplier', 1.5
            )
            ELSE 1
        END
    );

    -- Calculate platform fee.
    v_fee := LEAST(
        public.get_setting_num('fee_max', 50),
        GREATEST(
            public.get_setting_num('fee_min', 20),
            ROUND(
                v_base *
                public.get_setting_num('fee_pct', 0.10)
            )
        )
    );

    -- Calculate worker earnings.
    v_earning := ROUND(
        v_base *
        public.get_setting_num('worker_share', 0.80)
    );

    v_coins := COALESCE(p_coins_redeemed, 0);

    v_discount := public.quickcoins_redemption_value(
        v_coins
    );

    IF v_discount IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Invalid QuickCoins redemption amount'
        );
    END IF;

    -- Serialize customer benefit usage.
    PERFORM 1
    FROM users
    WHERE id = auth.uid()
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Customer account not found'
        );
    END IF;

    -- Apply existing QuickPass benefits.
    IF p_pass_id IS NOT NULL THEN

        IF v_coins <> 0 THEN
            RETURN jsonb_build_object(
                'success', false,
                'error', 'QuickPass and QuickCoins cannot be combined'
            );
        END IF;

        SELECT COALESCE(up.priority_booking, false)
        INTO v_priority
        FROM user_passes up
        JOIN campaigns c ON c.id = up.campaign_id
        WHERE up.id = p_pass_id
          AND up.user_id = auth.uid()
          AND up.status = 'active'
          AND up.visits_remaining > 0
          AND up.expiry_date > now()
          AND lower(c.service) = lower(v_req.category)
          AND (
              v_req.is_emergency IS NOT TRUE
              OR up.emergency_included IS TRUE
          )
        FOR UPDATE OF up;

        IF NOT FOUND THEN
            RETURN jsonb_build_object(
                'success', false,
                'error', 'Invalid or ineligible QuickPass'
            );
        END IF;

        v_total := 0;

    ELSE

        IF v_coins > 0 AND NOT EXISTS (
            SELECT 1
            FROM users
            WHERE id = auth.uid()
              AND quickcoins_balance >= v_coins
        ) THEN
            RETURN jsonb_build_object(
                'success', false,
                'error', 'Insufficient QuickCoins balance'
            );
        END IF;

        v_total := GREATEST(
            0,
            v_base + v_fee - v_discount
        );

    END IF;

    -- Reject stale checkout totals.
    IF p_expected_total IS DISTINCT FROM v_total THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Checkout total has changed',
            'expected_total', v_total
        );
    END IF;

    IF v_total > 0
       AND NULLIF(trim(p_payment_method), '') IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Please select a payment method'
        );
    END IF;

    -- Generate booking ID.
    v_id := floor(
        extract(epoch FROM clock_timestamp()) * 1000
    )::bigint::text;

    WHILE EXISTS (
        SELECT 1 FROM bookings WHERE id = v_id
    ) LOOP
        v_id := (v_id::bigint + 1)::text;
    END LOOP;

    -- Finalize everything atomically.
    BEGIN

        UPDATE quotes
        SET status = 'accepted',
            updated_at = now()
        WHERE id = p_quote_id;

        UPDATE quotes
        SET status = 'declined',
            updated_at = now()
        WHERE request_id = v_req.id
          AND id <> p_quote_id
          AND status IN (
              'quoted',
              'countered',
              'agreed'
          );

        PERFORM set_config(
            'quickfix.trusted_write',
            'true',
            true
        );

        PERFORM set_config(
            'quickfix.negotiated_quote',
            p_quote_id::text,
            true
        );

        INSERT INTO bookings (
            id,
            user_id,
            worker_id,
            worker_role,
            worker_emoji,
            service,
            date,
            time,
            scheduled_date,
            scheduled_time,
            address,
            notes,
            area_id,
            customer_lat,
            customer_lng,
            payment_method,
            price,
            base_price,
            worker_earning,
            status,
            w_status,
            is_emergency,
            is_advance,
            worker_name,
            worker_phone,
            worker_dist,
            pass_id,
            pass_used,
            priority_booking,
            coins_redeemed,
            discount_amount,
            accepted_at,
            created_at,
            quantity,
            job_size
        )
        VALUES (
            v_id,
            v_req.user_id,
            v_w.id,
            v_w.skill,
            '🔧',
            v_req.category,
            v_req.scheduled_date::text,
            COALESCE(
                to_char(v_req.scheduled_time, 'HH24:MI'),
                ''
            ),
            v_req.scheduled_date,
            v_req.scheduled_time,
            v_req.address,
            v_req.description_original,
            v_req.area_id,
            v_req.customer_lat,
            v_req.customer_lng,
            p_payment_method,
            v_total,
            v_base,
            v_earning,
            'Accepted',
            'Accepted',
            v_req.is_emergency,
            false,
            v_w.name,
            v_w.phone,
            v_distance,
            p_pass_id,
            p_pass_id IS NOT NULL,
            v_priority,
            v_coins,
            v_discount,
            now(),
            now(),
            1,
            'standard'
        )
        RETURNING * INTO v_row;

        UPDATE service_requests
        SET status = 'booked',
            accepted_quote_id = p_quote_id,
            booking_id = v_id,
            payment_method = p_payment_method
        WHERE id = v_req.id;

        PERFORM set_config(
            'quickfix.negotiated_quote',
            '',
            true
        );

        PERFORM set_config(
            'quickfix.trusted_write',
            '',
            true
        );

    EXCEPTION WHEN OTHERS THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', SQLERRM
        );
    END;

    RETURN jsonb_build_object(
        'success', true,
        'booking_id', v_id,
        'quote_id', p_quote_id,
        'agreed_amount', v_q.agreed_amount,
        'base_price', v_row.base_price,
        'platform_fee', v_fee,
        'worker_earning', v_row.worker_earning,
        'discount_amount', v_row.discount_amount,
        'milestone_discount', v_row.milestone_discount,
        'final_price', v_row.price,
        'pass_used', v_row.pass_used,
        'booking', to_jsonb(v_row)
    );

END;
$function$;

CREATE OR REPLACE FUNCTION public.consume_pass_visit(p_booking_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE v_booking bookings%ROWTYPE; v_pass user_passes%ROWTYPE; v_new_visits int; v_new_status text;
BEGIN
  SELECT * INTO v_booking FROM bookings WHERE id = p_booking_id FOR UPDATE;
  IF auth.uid() IS NULL OR v_booking.id IS NULL OR v_booking.user_id IS DISTINCT FROM auth.uid() THEN
    RETURN jsonb_build_object('success', false, 'error', 'Booking not found');
  END IF;
  IF v_booking.status <> 'Completed' OR NOT COALESCE(v_booking.pass_used,false) OR v_booking.pass_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Booking not eligible');
  END IF;
  IF v_booking.pass_consumed THEN
    RETURN jsonb_build_object('success', true, 'already_consumed', true);
  END IF;
  SELECT * INTO v_pass FROM user_passes WHERE id = v_booking.pass_id AND user_id = auth.uid() FOR UPDATE;
  IF v_pass.id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Pass not found');
  END IF;
  v_new_visits := GREATEST(0, COALESCE(v_pass.visits_remaining,0) - 1);
  v_new_status := CASE WHEN v_new_visits <= 0 THEN 'expired' ELSE v_pass.status END;
  PERFORM set_config('quickfix.trusted_write', 'true', true);
  UPDATE user_passes SET visits_remaining = v_new_visits, status = v_new_status WHERE id = v_pass.id;
  UPDATE bookings SET pass_consumed = true WHERE id = v_booking.id;
  RETURN jsonb_build_object('success', true, 'visits_remaining', v_new_visits);
END; $function$;

CREATE OR REPLACE FUNCTION public.counter_quote(p_quote_id uuid, p_offer integer, p_expected_amount integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_q quotes%ROWTYPE;
    v_req service_requests%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Not authenticated'
        );
    END IF;

    -- Lock parent request first.
    SELECT r.* INTO v_req
    FROM service_requests r
    JOIN quotes q ON q.request_id = r.id
    WHERE q.id = p_quote_id
      AND r.user_id = auth.uid()
    FOR UPDATE OF r;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Quote not found'
        );
    END IF;

    IF v_req.status <> 'open'
       OR v_req.expires_at <= now() THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This request is no longer open'
        );
    END IF;

    -- Lock selected quotation.
    SELECT * INTO v_q
    FROM quotes
    WHERE id = p_quote_id
      AND request_id = v_req.id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Quote not found'
        );
    END IF;

    IF v_q.status <> 'quoted' THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This quote is not waiting for your reply'
        );
    END IF;

    -- Prevent negotiation using an outdated price.
    IF p_expected_amount IS DISTINCT FROM v_q.amount THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'The quoted price has changed. Please review the latest quotation.',
            'current_amount', v_q.amount
        );
    END IF;

    -- Preserve existing negotiation limit.
    IF v_q.round >= 3 THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Negotiation limit reached. Please accept or skip this quote.'
        );
    END IF;

    -- Validate customer counteroffer.
    IF p_offer IS NULL
       OR p_offer < 1
       OR p_offer >= v_q.amount THEN
        RETURN jsonb_build_object(
            'success', false,
            'error',
            'Your offer must be lower than the quoted price ('
            || v_q.amount || ')'
        );
    END IF;

    UPDATE quotes
    SET customer_offer = p_offer,
        agreed_amount = NULL,
        status = 'countered',
        round = round + 1,
        updated_at = now()
    WHERE id = p_quote_id
    RETURNING * INTO v_q;

    RETURN jsonb_build_object('success', true)
           || to_jsonb(v_q);
END;
$function$;

CREATE OR REPLACE FUNCTION public.create_booking(p_id text, p_worker_id uuid, p_worker_role text, p_worker_emoji text, p_item_name text, p_is_emergency boolean, p_is_advance boolean, p_date text, p_time text, p_address text, p_notes text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_payment_method text, p_pass_id bigint, p_price integer, p_base_price integer, p_coins_redeemed integer DEFAULT 0, p_quantity integer DEFAULT 1, p_job_size text DEFAULT 'standard'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_arrival_otp text;
  v_completion_otp text;
  v_earning integer;
  v_row bookings%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Not authenticated');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM workers w
    WHERE lower(w.skill) = lower(p_worker_role)
      AND w.is_available = true
      AND (p_is_emergency IS NOT TRUE OR w.emergency_available = true)
  ) THEN
    RETURN jsonb_build_object('success', false, 'error', 'No workers currently available for this service');
  END IF;

  v_arrival_otp    := lpad(floor(random()*1000000)::text, 6, '0');
  v_completion_otp := lpad(floor(random()*1000000)::text, 6, '0');
  v_earning := ROUND(COALESCE(p_base_price,0) * 0.8);
  PERFORM set_config('quickfix.trusted_write','true', true);
  BEGIN
    INSERT INTO bookings (
      id, user_id, worker_id, worker_role, worker_emoji, service,
      date, time, scheduled_date, scheduled_time, address, notes,
      area_id, customer_lat, customer_lng, payment_method, pass_id,
      price, base_price, worker_earning, status, w_status,
      arrival_otp, completion_otp, is_emergency, is_advance,
      pass_used, coins_redeemed, discount_amount, quantity, job_size, created_at
    ) VALUES (
      p_id, auth.uid(), NULL, p_worker_role, p_worker_emoji, p_item_name,
      p_date, p_time, p_date::date, NULLIF(p_time,'')::time, p_address, p_notes,
      p_area_id, p_customer_lat, p_customer_lng, p_payment_method, p_pass_id,
      p_price, p_base_price, v_earning, 'Pending', 'Pending',
      v_arrival_otp, v_completion_otp, p_is_emergency, p_is_advance,
      (p_pass_id IS NOT NULL), COALESCE(p_coins_redeemed,0), 0, COALESCE(p_quantity,1), COALESCE(p_job_size,'standard'), now()
    )
    RETURNING * INTO v_row;
  EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object('success', false, 'error', SQLERRM);
  END;
  RETURN jsonb_build_object('success', true) || to_jsonb(v_row);
END;
$function$;

CREATE OR REPLACE FUNCTION public.customer_decline_quote(p_quote_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_req service_requests%ROWTYPE;
    v_q quotes%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Not authenticated'
        );
    END IF;

    SELECT r.* INTO v_req
    FROM service_requests r
    JOIN quotes q ON q.request_id = r.id
    WHERE q.id = p_quote_id
      AND r.user_id = auth.uid()
    FOR UPDATE OF r;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Quote not found'
        );
    END IF;

    IF v_req.status <> 'open'
       OR v_req.expires_at <= now() THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This request is no longer open'
        );
    END IF;

    SELECT * INTO v_q
    FROM quotes
    WHERE id = p_quote_id
      AND request_id = v_req.id
    FOR UPDATE;

    IF NOT FOUND OR v_q.status NOT IN (
        'quoted', 'countered', 'agreed'
    ) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This quotation is already closed'
        );
    END IF;

    UPDATE quotes
    SET status = 'declined',
        updated_at = now()
    WHERE id = p_quote_id;

    RETURN jsonb_build_object('success', true);
END;
$function$;

CREATE OR REPLACE FUNCTION public.enforce_achievement_catalog()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_stats record;
    v_eligible boolean := false;
BEGIN
    -- Validate the existing frontend achievement catalog.
    IF (NEW.achievement_id, NEW.category, NEW.name, NEW.description) NOT IN (
        ('job-1','Jobs','First Job','Complete your very first job.'),
        ('job-10','Jobs','10 Jobs Completed','A seasoned professional.'),
        ('job-25','Jobs','25 Jobs Completed','Making your mark.'),
        ('job-50','Jobs','50 Jobs Completed','Half a century of service!'),
        ('job-100','Jobs','100 Jobs Completed','A true QuickFix veteran.'),

        ('rate-5first','Rating','First 5★ Review','Earn your first perfect rating.'),
        ('rate-45','Rating','4.5+ Rated','Consistently excellent service.'),
        ('rate-48','Rating','4.8+ Rated','Near-perfect performance.'),
        ('rate-50','Rating','Perfect 5.0 Rating','The gold standard.'),

        ('rel-90','Reliability','Reliable Professional','Reliability score ≥ 90.'),
        ('rel-95','Reliability','Trusted Professional','Reliability score ≥ 95.'),
        ('rel-100','Reliability','Perfect Reliability','Reliability score of 100.'),

        ('act-25','Activity','Active Professional','Activity score ≥ 25.'),
        ('act-50','Activity','Super Active','Activity score ≥ 50.'),
        ('act-75','Activity','Workaholic','Activity score ≥ 75.'),

        ('wsc-40','Professional Score','Bronze Professional','Professional score ≥ 40.'),
        ('wsc-60','Professional Score','Silver Professional','Professional score ≥ 60.'),
        ('wsc-80','Professional Score','Gold Professional','Professional score ≥ 80.'),
        ('wsc-95','Professional Score','Platinum Professional','Professional score ≥ 95.')
    ) THEN
        RAISE EXCEPTION
            'Achievement does not match the canonical achievement catalog';
    END IF;

    -- Reuse existing server-side statistics.
    SELECT *
    INTO v_stats
    FROM public.get_worker_stats(NEW.worker_id);

    -- Enforce the same eligibility rules as the frontend.
    v_eligible := CASE NEW.achievement_id

        WHEN 'job-1' THEN
            v_stats.completed_jobs >= 1

        WHEN 'job-10' THEN
            v_stats.completed_jobs >= 10

        WHEN 'job-25' THEN
            v_stats.completed_jobs >= 25

        WHEN 'job-50' THEN
            v_stats.completed_jobs >= 50

        WHEN 'job-100' THEN
            v_stats.completed_jobs >= 100

        WHEN 'rate-5first' THEN
            v_stats.completed_jobs >= 1
            AND EXISTS (
                SELECT 1
                FROM public.bookings b
                WHERE b.worker_id = NEW.worker_id
                  AND b.status = 'Completed'
                  AND b.review_rating = 5
            )

        WHEN 'rate-45' THEN
            v_stats.completed_jobs >= 5
            AND v_stats.rating >= 4.5

        WHEN 'rate-48' THEN
            v_stats.completed_jobs >= 5
            AND v_stats.rating >= 4.8

        WHEN 'rate-50' THEN
            v_stats.completed_jobs >= 5
            AND v_stats.rating >= 5

        WHEN 'rel-90' THEN
            v_stats.completed_jobs >= 5
            AND v_stats.reliability_score >= 90

        WHEN 'rel-95' THEN
            v_stats.completed_jobs >= 5
            AND v_stats.reliability_score >= 95

        WHEN 'rel-100' THEN
            v_stats.completed_jobs >= 5
            AND v_stats.reliability_score >= 100

        WHEN 'act-25' THEN
            v_stats.completed_jobs >= 5
            AND v_stats.activity_score >= 25

        WHEN 'act-50' THEN
            v_stats.completed_jobs >= 5
            AND v_stats.activity_score >= 50

        WHEN 'act-75' THEN
            v_stats.completed_jobs >= 5
            AND v_stats.activity_score >= 75

        WHEN 'wsc-40' THEN
            v_stats.completed_jobs >= 5
            AND v_stats.worker_score >= 40

        WHEN 'wsc-60' THEN
            v_stats.completed_jobs >= 5
            AND v_stats.worker_score >= 60

        WHEN 'wsc-80' THEN
            v_stats.completed_jobs >= 15
            AND v_stats.worker_score >= 80

        WHEN 'wsc-95' THEN
            v_stats.completed_jobs >= 30
            AND v_stats.worker_score >= 95

        ELSE false
    END;

    IF v_eligible IS DISTINCT FROM true THEN
        RAISE EXCEPTION
            'Worker has not met the achievement eligibility requirements'
            USING ERRCODE = '23514';
    END IF;

    -- Prevent client-supplied achievement timestamps.
    NEW.unlocked_at := now();
    NEW.created_at := now();

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.enforce_booking_insert_integrity()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_fee numeric;
    v_discount integer;
    v_expected_price numeric;
    v_completed_count integer;
    v_milestone integer;
    v_active_uses integer;
    v_pass_visits integer;
    v_norm numeric;
    v_emg numeric;
    v_quote_id text;
    v_negotiated boolean;
BEGIN
    v_quote_id := COALESCE(
        current_setting('quickfix.negotiated_quote', true),
        ''
    );

    v_negotiated := v_quote_id <> '';

    IF is_admin() AND NOT v_negotiated THEN
        RETURN NEW;
    END IF;

    -- Generate booking OTPs.
    NEW.arrival_otp :=
        lpad(floor(random()*900000+100000)::text, 6, '0');

    NEW.completion_otp :=
        lpad(floor(random()*900000+100000)::text, 6, '0');

    -- Validate negotiated bookings.
    IF v_negotiated THEN

        IF NOT EXISTS (
            SELECT 1
            FROM quotes q
            JOIN service_requests r
                ON r.id = q.request_id
            WHERE q.id::text = v_quote_id
              AND q.status = 'accepted'
              AND q.agreed_amount IS NOT NULL
              AND q.worker_id = NEW.worker_id
              AND r.user_id = NEW.user_id
              AND r.status = 'open'
              AND r.expires_at > now()
              AND r.is_emergency
                  IS NOT DISTINCT FROM NEW.is_emergency
              AND lower(trim(r.category)) =
                  lower(trim(NEW.worker_role))
              AND lower(trim(r.category)) =
                  lower(trim(NEW.service))
              AND NEW.base_price = ROUND(
                  q.agreed_amount *
                  CASE
                      WHEN r.is_emergency IS TRUE
                      THEN public.get_setting_num(
                          'emergency_multiplier', 1.5
                      )
                      ELSE 1
                  END
              )
        ) THEN
            RAISE EXCEPTION
                'Negotiated booking does not match an accepted quote';
        END IF;

        NEW.worker_earning := ROUND(
            NEW.base_price *
            public.get_setting_num('worker_share', 0.80)
        );

    ELSE

        -- Preserve legacy catalog-based booking validation.
        NEW.worker_earning := NEW.base_price;

        v_norm := public.expected_base_price(
            NEW.worker_role,
            NEW.service,
            COALESCE(NEW.quantity, 1),
            false,
            COALESCE(NEW.job_size, 'standard')
        );

        IF v_norm IS NULL THEN
            RAISE EXCEPTION
                'Unknown, inactive or over-quantity service: %',
                NEW.service;
        END IF;

        v_emg := public.expected_base_price(
            NEW.worker_role,
            NEW.service,
            COALESCE(NEW.quantity, 1),
            true,
            COALESCE(NEW.job_size, 'standard')
        );

        IF NEW.base_price IS DISTINCT FROM v_norm
           AND NOT (
               COALESCE(NEW.is_emergency, false)
               AND NEW.base_price IS NOT DISTINCT FROM v_emg
           ) THEN
            RAISE EXCEPTION
                'Base price does not match the service catalog';
        END IF;

        IF NEW.worker_id IS NOT NULL THEN
            RAISE EXCEPTION
                'New bookings must be created unassigned; worker_id is set only via accept_booking()';
        END IF;

        IF NOT EXISTS (
            SELECT 1
            FROM workers w
            WHERE w.skill = NEW.worker_role
              AND w.is_available = true
        ) THEN
            RAISE EXCEPTION
                'No available worker exists for this service role';
        END IF;

    END IF;

    -- Serialize benefit usage for the customer.
    PERFORM 1
    FROM users
    WHERE id = NEW.user_id
    FOR UPDATE;

    -- Existing QuickPass rules.
    IF COALESCE(NEW.pass_used, false) THEN

        IF NEW.pass_id IS NULL OR NOT EXISTS (
            SELECT 1
            FROM user_passes up
            JOIN campaigns c ON c.id = up.campaign_id
            WHERE up.id = NEW.pass_id
              AND up.user_id = NEW.user_id
              AND up.status = 'active'
              AND up.visits_remaining > 0
              AND up.expiry_date > now()
              AND lower(c.service) =
                  lower(NEW.worker_role)
        ) THEN
            RAISE EXCEPTION
                'Invalid or ineligible service pass for this booking';
        END IF;

        SELECT visits_remaining
        INTO v_pass_visits
        FROM user_passes
        WHERE id = NEW.pass_id
        FOR UPDATE;

        SELECT count(*)
        INTO v_active_uses
        FROM bookings
        WHERE pass_id = NEW.pass_id
          AND status NOT IN ('Cancelled', 'Rejected');

        IF v_active_uses >= v_pass_visits THEN
            RAISE EXCEPTION
                'This pass has no remaining visits available right now';
        END IF;

        IF COALESCE(NEW.coins_redeemed, 0) <> 0 THEN
            RAISE EXCEPTION
                'Coin redemption cannot be combined with a service pass';
        END IF;

        NEW.discount_amount := 0;
        NEW.milestone_discount := 0;
        NEW.price := 0;

    ELSE

        -- Existing platform fee calculation.
        v_fee := LEAST(
            public.get_setting_num('fee_max', 50),
            GREATEST(
                public.get_setting_num('fee_min', 20),
                ROUND(
                    NEW.base_price *
                    public.get_setting_num('fee_pct', 0.10)
                )
            )
        );

        -- Existing QuickCoins redemption rules.
        v_discount := public.quickcoins_redemption_value(
            COALESCE(NEW.coins_redeemed, 0)
        );

        IF v_discount IS NULL THEN
            RAISE EXCEPTION
                'Invalid QuickCoins redemption amount';
        END IF;

        IF NEW.coins_redeemed > 0 THEN
            IF NOT EXISTS (
                SELECT 1
                FROM users u
                WHERE u.id = NEW.user_id
                  AND u.quickcoins_balance >= NEW.coins_redeemed
            ) THEN
                RAISE EXCEPTION
                    'Insufficient QuickCoins balance';
            END IF;
        END IF;

        NEW.discount_amount := v_discount;

        v_expected_price := GREATEST(
            0,
            NEW.base_price + v_fee - v_discount
        );

        IF NEW.price IS DISTINCT FROM v_expected_price THEN
            RAISE EXCEPTION
                'Price does not match required base_price + fee - discount';
        END IF;

        IF NEW.coins_redeemed > 0 THEN
            UPDATE users
            SET quickcoins_balance =
                    quickcoins_balance - NEW.coins_redeemed,
                quickcoins_redeemed =
                    quickcoins_redeemed + NEW.coins_redeemed
            WHERE id = NEW.user_id;
        END IF;

        -- Existing milestone discount rules.
        SELECT total_completed_bookings
        INTO v_completed_count
        FROM users
        WHERE id = NEW.user_id;

        v_milestone := 0;

        IF COALESCE(v_completed_count, 0) >= 4
           AND random() < 0.15 THEN

            v_milestone := CASE
                WHEN NEW.base_price <= 200 THEN 75
                WHEN NEW.base_price <= 500 THEN 100
                ELSE 150
            END;

        END IF;

        NEW.milestone_discount := v_milestone;

        NEW.price := GREATEST(
            0,
            NEW.price - v_milestone
        );

    END IF;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.enforce_booking_insert_via_rpc()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF current_setting('quickfix.trusted_write', true) = 'true' OR is_admin() THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'Bookings can only be created via create_booking()';
END;
$function$;

CREATE OR REPLACE FUNCTION public.enforce_booking_update_boundaries()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF is_admin() THEN
    RETURN NEW;
  END IF;

  IF auth.uid() = OLD.user_id THEN
    IF NEW.status IS DISTINCT FROM OLD.status
       AND current_setting('quickfix.trusted_write', true) IS DISTINCT FROM 'true' THEN
      IF NEW.status != 'Cancelled'
         OR OLD.status IN ('Completed','Cancelled','Rejected') THEN
        RAISE EXCEPTION 'Customers may only cancel a booking that has not already completed, been cancelled, or been rejected';
      END IF;
    END IF;
    IF NEW.is_no_show IS DISTINCT FROM OLD.is_no_show THEN
      RAISE EXCEPTION 'Customers cannot set is_no_show';
    END IF;
    IF (NEW.rated IS DISTINCT FROM OLD.rated
        OR NEW.review_rating IS DISTINCT FROM OLD.review_rating
        OR NEW.review_comment IS DISTINCT FROM OLD.review_comment)
       AND OLD.status != 'Completed' THEN
      RAISE EXCEPTION 'Customers can only review a Completed booking';
    END IF;
    IF NEW.worker_id IS DISTINCT FROM OLD.worker_id THEN
      RAISE EXCEPTION 'Customers cannot reassign the worker on a booking';
    END IF;
    IF NEW.worker_live_lat IS DISTINCT FROM OLD.worker_live_lat
       OR NEW.worker_live_lng IS DISTINCT FROM OLD.worker_live_lng
       OR NEW.worker_last_seen IS DISTINCT FROM OLD.worker_last_seen THEN
      RAISE EXCEPTION 'Customers cannot modify worker location fields';
    END IF;
    IF (NEW.arrival_otp IS DISTINCT FROM OLD.arrival_otp
       OR NEW.completion_otp IS DISTINCT FROM OLD.completion_otp)
       AND current_setting('quickfix.trusted_write', true) IS DISTINCT FROM 'true' THEN
      RAISE EXCEPTION 'Customers cannot modify OTP fields';
    END IF;
    IF NEW.price IS DISTINCT FROM OLD.price
       OR NEW.base_price IS DISTINCT FROM OLD.base_price
       OR NEW.worker_earning IS DISTINCT FROM OLD.worker_earning THEN
      RAISE EXCEPTION 'Customers cannot modify price or earning fields';
    END IF;
    IF NEW.quickcoins_awarded IS DISTINCT FROM OLD.quickcoins_awarded
       AND current_setting('quickfix.trusted_write', true) IS DISTINCT FROM 'true' THEN
      RAISE EXCEPTION 'quickcoins_awarded may only change via award_quickcoins';
    END IF;
    IF NEW.coins_redeemed IS DISTINCT FROM OLD.coins_redeemed
       OR NEW.discount_amount IS DISTINCT FROM OLD.discount_amount
       OR NEW.milestone_discount IS DISTINCT FROM OLD.milestone_discount THEN
      RAISE EXCEPTION 'Discount fields cannot be modified after booking creation';
    END IF;
    IF NEW.priority_booking IS DISTINCT FROM OLD.priority_booking THEN
      RAISE EXCEPTION 'priority_booking cannot be modified directly';
    END IF;
  END IF;

  IF auth.uid() = OLD.worker_id THEN
    IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
      RAISE EXCEPTION 'Workers cannot reassign the customer on a booking';
    END IF;
    IF NEW.customer_lat IS DISTINCT FROM OLD.customer_lat
       OR NEW.customer_lng IS DISTINCT FROM OLD.customer_lng
       OR NEW.address IS DISTINCT FROM OLD.address THEN
      RAISE EXCEPTION 'Workers cannot modify customer location/address fields';
    END IF;
    IF NEW.payment_method IS DISTINCT FROM OLD.payment_method THEN
      RAISE EXCEPTION 'Workers cannot modify the payment method';
    END IF;
    IF NEW.rated IS DISTINCT FROM OLD.rated
       OR NEW.review_rating IS DISTINCT FROM OLD.review_rating
       OR NEW.review_comment IS DISTINCT FROM OLD.review_comment THEN
      RAISE EXCEPTION 'Workers cannot modify review fields';
    END IF;
    IF (NEW.price IS DISTINCT FROM OLD.price
       OR NEW.base_price IS DISTINCT FROM OLD.base_price
       OR NEW.worker_earning IS DISTINCT FROM OLD.worker_earning)
       AND current_setting('quickfix.trusted_write', true) IS DISTINCT FROM 'true' THEN
      RAISE EXCEPTION 'Workers cannot modify price or earning fields';
    END IF;
    IF NEW.status IS DISTINCT FROM OLD.status
       AND NEW.status IN ('Arrived','Completed')
       AND current_setting('quickfix.trusted_write', true) IS DISTINCT FROM 'true' THEN
      RAISE EXCEPTION 'Status % may only be set via OTP verification', NEW.status;
    END IF;
    IF (NEW.arrival_otp IS DISTINCT FROM OLD.arrival_otp
       OR NEW.completion_otp IS DISTINCT FROM OLD.completion_otp)
       AND current_setting('quickfix.trusted_write', true) IS DISTINCT FROM 'true' THEN
      RAISE EXCEPTION 'Workers cannot modify OTP fields directly';
    END IF;
    IF NEW.coins_redeemed IS DISTINCT FROM OLD.coins_redeemed
       OR NEW.discount_amount IS DISTINCT FROM OLD.discount_amount
       OR NEW.milestone_discount IS DISTINCT FROM OLD.milestone_discount
       OR NEW.priority_booking IS DISTINCT FROM OLD.priority_booking THEN
      RAISE EXCEPTION 'Workers cannot modify discount or priority fields';
    END IF;
  END IF;

  IF NEW.pass_consumed IS DISTINCT FROM OLD.pass_consumed
     AND current_setting('quickfix.trusted_write', true) IS DISTINCT FROM 'true' THEN
    RAISE EXCEPTION 'pass_consumed may only be set via consume_pass_visit';
  END IF;

  IF NEW.pass_visit_consumed IS DISTINCT FROM OLD.pass_visit_consumed
     AND current_setting('quickfix.trusted_write', true) IS DISTINCT FROM 'true' THEN
    RAISE EXCEPTION 'pass_visit_consumed may only change via trusted backend logic';
  END IF;

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.enforce_quote_price_limits()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_previous_customer_offer integer;
BEGIN
    -- Worker cannot increase an existing quotation.
    -- Also covers withdrawn quotations being resubmitted.
    IF NEW.status = 'quoted'
       AND NEW.amount > OLD.amount THEN

        RAISE EXCEPTION
            'Your quotation cannot exceed your previous price of Rs. %.',
            OLD.amount
            USING ERRCODE = '23514';

    END IF;

    -- Customer cannot reduce their previous counteroffer.
    IF NEW.status = 'countered'
       AND (
           OLD.status IS DISTINCT FROM NEW.status
           OR OLD.customer_offer
               IS DISTINCT FROM NEW.customer_offer
           OR OLD.round IS DISTINCT FROM NEW.round
       ) THEN

        SELECT h.amount
        INTO v_previous_customer_offer
        FROM public.quote_negotiation_history h
        WHERE h.quote_id = OLD.id
          AND h.sender_role = 'customer'
          AND h.action = 'counter_offer'
          AND h.amount IS NOT NULL
        ORDER BY h.id DESC
        LIMIT 1;

        IF v_previous_customer_offer IS NOT NULL
           AND NEW.customer_offer < v_previous_customer_offer THEN

            RAISE EXCEPTION
                'Your counteroffer cannot be below your previous offer of Rs. %.',
                v_previous_customer_offer
                USING ERRCODE = '23514';

        END IF;

    END IF;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.expected_base_price(p_skill text, p_service text, p_qty integer, p_emergency boolean, p_size text DEFAULT 'standard'::text)
 RETURNS numeric
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  c public.service_catalog%rowtype;
  v_qty integer := greatest(coalesce(p_qty, 1), 1);
  v_size text := lower(coalesce(p_size, 'standard'));
  v_raw numeric;
begin
  if v_size not in ('small','standard','large') then
    return null;
  end if;
  select * into c from public.service_catalog
   where lower(skill) = lower(p_skill)
     and lower(service_name) = lower(p_service)
     and active;
  if not found or v_qty > c.max_qty then
    return null;
  end if;
  if v_size <> 'standard' and not c.allow_sizes then
    return null;
  end if;
  v_raw := c.base_price + c.extra_unit_price * (v_qty - 1);
  if v_size = 'small' then
    v_raw := round(v_raw * public.get_setting_num('size_small_mult', 0.6));
  elsif v_size = 'large' then
    v_raw := round(v_raw * public.get_setting_num('size_large_mult', 1.5));
  end if;
  if p_emergency then
    return round(v_raw * public.get_setting_num('emergency_multiplier', 1.5));
  end if;
  return v_raw;
end $function$;

CREATE OR REPLACE FUNCTION public.get_available_jobs()
 RETURNS SETOF bookings
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_worker workers%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN;
    END IF;

    SELECT *
    INTO v_worker
    FROM workers
    WHERE id = auth.uid();

    IF NOT FOUND
       OR v_worker.is_available IS NOT TRUE
       OR v_worker.verification_status IS DISTINCT FROM 'approved'
       OR (
           v_worker.banned_until IS NOT NULL
           AND v_worker.banned_until > now()
       )
    THEN
        RETURN;
    END IF;

    RETURN QUERY
    SELECT b.*
    FROM bookings b
    WHERE b.worker_id IS NULL
      AND b.status = 'Pending'
      AND lower(b.worker_role) = lower(v_worker.skill)
      AND (
          b.is_emergency IS NOT TRUE
          OR v_worker.emergency_available IS TRUE
      )
      AND b.customer_lat IS NOT NULL
      AND b.customer_lng IS NOT NULL
      AND _haversine_km(
          v_worker.lat,
          v_worker.lng,
          b.customer_lat,
          b.customer_lng
      ) <= LEAST(COALESCE(v_worker.radius, 0), 10)
    ORDER BY b.created_at ASC;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_customer_area_worker_distances(p_area_id bigint, p_role text, p_emergency_only boolean DEFAULT false)
 RETURNS TABLE(worker_id uuid, distance_km numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$

    SELECT
        w.id,
        round(d.km::numeric, 1)

    FROM public.workers w

    JOIN public.areas a
        ON a.id = p_area_id

    CROSS JOIN LATERAL (
        SELECT public._haversine_km(
            a.lat,
            a.lng,
            w.lat,
            w.lng
        ) AS km
    ) d

    WHERE auth.uid() IS NOT NULL

      AND w.id <> auth.uid()

      AND w.verification_status = 'approved'

      AND w.is_available IS TRUE

      AND (
          w.banned_until IS NULL
          OR w.banned_until <= now()
      )

      AND lower(w.skill) = lower(p_role)

      AND (
          p_emergency_only IS NOT TRUE
          OR w.emergency_available IS TRUE
      )

      AND w.lat BETWEEN -90 AND 90
      AND w.lng BETWEEN -180 AND 180

      AND a.lat BETWEEN -90 AND 90
      AND a.lng BETWEEN -180 AND 180

      AND d.km <= LEAST(
          COALESCE(w.radius, 0),
          10
      );

$function$;

CREATE OR REPLACE FUNCTION public.get_customer_quote_distances()
 RETURNS TABLE(quote_id uuid, distance_km numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$

    SELECT
        q.id AS quote_id,

        CASE
            WHEN w.lat IS NULL
              OR w.lng IS NULL
              OR r.customer_lat IS NULL
              OR r.customer_lng IS NULL
            THEN NULL::numeric

            ELSE ROUND(
                public._haversine_km(
                    w.lat,
                    w.lng,
                    r.customer_lat,
                    r.customer_lng
                )::numeric,
                1
            )
        END AS distance_km

    FROM public.quotes q

    JOIN public.service_requests r
        ON r.id = q.request_id

    JOIN public.workers w
        ON w.id = q.worker_id

    WHERE auth.uid() IS NOT NULL
      AND r.user_id = auth.uid()
      AND r.status = 'open'
      AND r.expires_at > now()
      AND q.status IN (
          'quoted',
          'countered',
          'agreed'
      );

$function$;

CREATE OR REPLACE FUNCTION public.get_customer_quote_route_points(p_quote_id uuid)
 RETURNS TABLE(worker_lat double precision, worker_lng double precision, customer_lat double precision, customer_lng double precision)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$

    SELECT
        w.lat::double precision,
        w.lng::double precision,
        r.customer_lat::double precision,
        r.customer_lng::double precision

    FROM public.quotes q

    JOIN public.service_requests r
        ON r.id = q.request_id

    JOIN public.workers w
        ON w.id = q.worker_id

    WHERE auth.uid() IS NOT NULL
      AND r.user_id = auth.uid()
      AND q.id = p_quote_id
      AND r.status = 'open'
      AND r.expires_at > now()
      AND q.status IN (
          'quoted',
          'countered',
          'agreed'
      )
      AND w.lat BETWEEN -90 AND 90
      AND w.lng BETWEEN -180 AND 180
      AND r.customer_lat BETWEEN -90 AND 90
      AND r.customer_lng BETWEEN -180 AND 180;

$function$;

CREATE OR REPLACE FUNCTION public.get_customer_requests()
 RETURNS SETOF service_requests
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$

    SELECT r.*
    FROM public.service_requests r
    WHERE auth.uid() IS NOT NULL
      AND r.user_id = auth.uid()
    ORDER BY r.created_at DESC;

$function$;

CREATE OR REPLACE FUNCTION public.get_customer_worker_profiles(p_worker_ids uuid[] DEFAULT NULL::uuid[], p_role text DEFAULT NULL::text, p_available_only boolean DEFAULT false)
 RETURNS TABLE(id uuid, name text, phone text, skill text, exp text, bio text, price numeric, radius numeric, rating numeric, total_jobs integer, is_available boolean, emergency_available boolean, profile_photo_url text, verification_status text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$

    SELECT
        w.id,

        CASE WHEN access_info.has_booking
             THEN w.name::text
             ELSE NULL
        END,

        CASE WHEN access_info.has_active_booking
             THEN w.phone::text
             ELSE NULL
        END,

        w.skill::text,
        w.exp::text,

        CASE WHEN access_info.has_booking
             THEN w.bio::text
             ELSE NULL
        END,

        w.price::numeric,
        w.radius::numeric,
        w.rating::numeric,
        w.total_jobs::integer,
        w.is_available,
        w.emergency_available,

        CASE WHEN access_info.has_booking
             THEN w.profile_photo_url::text
             ELSE NULL
        END,

        w.verification_status::text

    FROM public.workers w

    CROSS JOIN LATERAL (

        SELECT

            EXISTS (
                SELECT 1
                FROM public.bookings b
                WHERE b.worker_id = w.id
                  AND b.user_id = auth.uid()
            ) AS has_booking,

            EXISTS (
                SELECT 1
                FROM public.bookings b
                WHERE b.worker_id = w.id
                  AND b.user_id = auth.uid()
                  AND b.status IN (
                      'Accepted',
                      'Confirmed',
                      'Scheduled',
                      'Worker on Way',
                      'Arrived'
                  )
            ) AS has_active_booking,

            EXISTS (
                SELECT 1
                FROM public.quotes q
                JOIN public.service_requests r
                    ON r.id = q.request_id
                WHERE q.worker_id = w.id
                  AND r.user_id = auth.uid()
            ) AS has_quote

    ) access_info

    WHERE auth.uid() IS NOT NULL

      AND (
          w.verification_status = 'approved'
          OR access_info.has_booking
          OR access_info.has_quote
      )

      AND (
          p_worker_ids IS NULL
          OR w.id = ANY(p_worker_ids)
      )

      AND (
          p_role IS NULL
          OR lower(w.skill) = lower(p_role)
      )

      AND (
          p_available_only IS NOT TRUE
          OR (
              w.is_available IS TRUE
              AND w.verification_status = 'approved'
              AND (
                  w.banned_until IS NULL
                  OR w.banned_until <= now()
              )
          )
      );

$function$;

CREATE OR REPLACE FUNCTION public.get_my_booking_otps()
 RETURNS TABLE(booking_id text, arrival_otp text, completion_otp text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$

    SELECT
        b.id,

        CASE
            WHEN b.status IN (
                'Accepted',
                'Confirmed',
                'Worker on Way'
            )
            THEN o.arrival_otp
            ELSE NULL
        END,

        CASE
            WHEN b.status = 'Arrived'
            THEN o.completion_otp
            ELSE NULL
        END

    FROM public.bookings b
    JOIN public.booking_private_otps o
        ON o.booking_id = b.id

    WHERE auth.uid() IS NOT NULL
      AND b.user_id = auth.uid()
      AND b.status IN (
          'Accepted',
          'Confirmed',
          'Worker on Way',
          'Arrived'
      );

$function$;

CREATE OR REPLACE FUNCTION public.get_private_quote_route_points(p_quote_id uuid, p_customer_id uuid)
 RETURNS TABLE(worker_lat double precision, worker_lng double precision, customer_lat double precision, customer_lng double precision)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$

    SELECT
        w.lat::double precision,
        w.lng::double precision,
        r.customer_lat::double precision,
        r.customer_lng::double precision

    FROM public.quotes q

    JOIN public.service_requests r
        ON r.id = q.request_id

    JOIN public.workers w
        ON w.id = q.worker_id

    WHERE p_customer_id IS NOT NULL
      AND r.user_id = p_customer_id
      AND q.id = p_quote_id
      AND r.status = 'open'
      AND r.expires_at > now()

      AND q.status IN (
          'quoted',
          'countered',
          'agreed'
      )

      AND w.lat BETWEEN -90 AND 90
      AND w.lng BETWEEN -180 AND 180

      AND r.customer_lat BETWEEN -90 AND 90
      AND r.customer_lng BETWEEN -180 AND 180;

$function$;

CREATE OR REPLACE FUNCTION public.get_setting_num(p_key text, p_default numeric)
 RETURNS numeric
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$ select coalesce((select value from public.app_settings where key = p_key), p_default) $function$;

CREATE OR REPLACE FUNCTION public.get_worker_positive_tags()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_positive_tags text[] := array[
    'well_mannered','punctual','professional','well_spoken',
    'skilled','clean_work','good_value','friendly'
  ];
  v_result jsonb;
begin
  if auth.uid() is null then
    return '[]'::jsonb;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('tag', t, 'count', cnt) order by cnt desc), '[]'::jsonb)
  into v_result
  from (
    select unnest(tags) as t, count(*) as cnt
    from public.reviews
    where worker_id = auth.uid()
      and tags is not null
    group by unnest(tags)
  ) sub
  where t = any(v_positive_tags);

  return v_result;
end;
$function$;

CREATE OR REPLACE FUNCTION public.get_worker_requests()
 RETURNS TABLE(id uuid, category text, description_original text, description_lang text, area_id bigint, scheduled_date date, scheduled_time time without time zone, is_emergency boolean, status text, created_at timestamp with time zone, expires_at timestamp with time zone, distance_km numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$

    SELECT
        r.id,
        r.category,
        r.description_original,
        r.description_lang,
        r.area_id,
        r.scheduled_date,
        r.scheduled_time,
        r.is_emergency,
        r.status,
        r.created_at,
        r.expires_at,

        CASE
            WHEN w.lat IS NOT NULL
             AND w.lng IS NOT NULL
             AND r.customer_lat IS NOT NULL
             AND r.customer_lng IS NOT NULL
            THEN ROUND(
                public._haversine_km(
                    w.lat,
                    w.lng,
                    r.customer_lat,
                    r.customer_lng
                )::numeric,
                1
            )
            ELSE NULL
        END AS distance_km

    FROM public.service_requests r

    JOIN public.workers w
        ON w.id = auth.uid()

    WHERE auth.uid() IS NOT NULL
      AND r.user_id <> auth.uid()

      AND (
          -- Preserve access to previously submitted quotations.
          EXISTS (
              SELECT 1
              FROM public.quotes q
              WHERE q.request_id = r.id
                AND q.worker_id = auth.uid()
          )

          OR

          -- Discover eligible new requests.
          (
              r.status = 'open'
              AND r.expires_at > now()

              AND w.verification_status = 'approved'
              AND w.is_available IS TRUE

              AND (
                  w.banned_until IS NULL
                  OR w.banned_until <= now()
              )

              AND lower(trim(w.skill)) =
                  lower(trim(r.category))

              AND (
                  r.is_emergency IS NOT TRUE
                  OR w.emergency_available IS TRUE
              )

              AND w.lat IS NOT NULL
              AND w.lng IS NOT NULL
              AND r.customer_lat IS NOT NULL
              AND r.customer_lng IS NOT NULL

              AND public._haversine_km(
                  w.lat,
                  w.lng,
                  r.customer_lat,
                  r.customer_lng
              ) <= LEAST(
                  COALESCE(w.radius, 0),
                  10
              )
          )
      )

    ORDER BY r.created_at DESC;

$function$;

CREATE OR REPLACE FUNCTION public.get_worker_stats(p_worker_id uuid)
 RETURNS TABLE(accepted_jobs integer, completed_jobs integer, cancelled_jobs integer, no_show_count integer, rejected_jobs integer, rating numeric, total_earnings numeric, completion_rate numeric, reliability_score integer, activity_score integer, worker_score numeric)
 LANGUAGE plpgsql
 STABLE
AS $function$
DECLARE
  v_accepted int; v_completed int; v_cancelled int; v_noshow int; v_rejected int;
  v_rating numeric; v_earnings numeric;
  v_completion_rate numeric;
  v_reliability int;
  v_activity int;
  v_worker_score numeric;
  v_bad_rate numeric;
BEGIN
  SELECT
    count(*) FILTER (WHERE status NOT IN ('Pending','Rejected')),
    count(*) FILTER (WHERE status = 'Completed'),
    count(*) FILTER (WHERE status = 'Cancelled' AND is_no_show = false),
    count(*) FILTER (WHERE is_no_show = true),
    count(*) FILTER (WHERE status = 'Rejected'),
    COALESCE(sum(worker_earning) FILTER (WHERE status = 'Completed'), 0)
  INTO v_accepted, v_completed, v_cancelled, v_noshow, v_rejected, v_earnings
  FROM bookings WHERE worker_id = p_worker_id;

  SELECT COALESCE(avg(review_rating), 0) INTO v_rating
  FROM bookings WHERE worker_id = p_worker_id AND rated = true AND review_rating > 0;

  v_completion_rate := CASE WHEN v_accepted > 0
    THEN round((v_completed::numeric / v_accepted) * 1000) / 1000
    ELSE 0 END;

  -- Reliability: base score is EARNED from completed jobs via a
  -- saturating exponential confidence curve (fast climb early,
  -- decelerating, approaching but never reaching 100 outright).
  -- Accepting a booking does NOT move this number — only completion
  -- does. Everything below this line is the existing, unmodified
  -- penalty logic: it still reduces this earned base for
  -- cancellations/no-shows/bad-outcome rate exactly as before.
  v_reliability := round(100 * (1 - exp(-0.3 * v_completed::numeric)))::int;
  v_reliability := v_reliability - v_cancelled * 6;
  IF v_cancelled > 2 THEN v_reliability := v_reliability - (v_cancelled - 2) * 2; END IF;
  v_reliability := v_reliability - v_noshow * 10;
  IF v_noshow > 1 THEN v_reliability := v_reliability - (v_noshow - 1) * 4; END IF;
  IF v_accepted > 0 THEN
    v_bad_rate := (v_cancelled + v_noshow)::numeric / v_accepted;
    IF v_bad_rate > 0.3 THEN
      v_reliability := v_reliability - round((v_bad_rate - 0.3) * 100)::int;
    END IF;
  END IF;
  v_reliability := GREATEST(0, LEAST(100, v_reliability));

  v_activity := GREATEST(0, LEAST(100, round(
    log(10, (v_accepted + 1)::numeric) * 30 +
    log(10, (v_completed + 1)::numeric) * 40
  )::int));

  v_worker_score := round((
      (v_rating / 5 * 100) * 0.5
    + (v_completion_rate * 100) * 0.2
    + v_reliability * 0.2
    + v_activity * 0.1
  ) * 10) / 10;
  v_worker_score := GREATEST(0, LEAST(100, v_worker_score));

  RETURN QUERY SELECT v_accepted, v_completed, v_cancelled, v_noshow, v_rejected,
    round(v_rating, 2), v_earnings, v_completion_rate, v_reliability, v_activity, v_worker_score;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_worker_stats_bulk(p_worker_ids uuid[])
 RETURNS TABLE(worker_id uuid, accepted_jobs integer, completed_jobs integer, cancelled_jobs integer, no_show_count integer, rejected_jobs integer, rating numeric, total_earnings numeric, completion_rate numeric, reliability_score integer, activity_score integer, worker_score numeric)
 LANGUAGE sql
 STABLE
AS $function$
  SELECT wid AS worker_id, gs.*
  FROM unnest(p_worker_ids) AS wid
  CROSS JOIN LATERAL get_worker_stats(wid) AS gs;
$function$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
begin
  update auth.users
  set email_confirmed_at = now()
  where id = new.id and email_confirmed_at is null;
  return new;
end;$function$;

CREATE OR REPLACE FUNCTION public.handle_review_streak()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
  neg_tags text[] := ARRAY['late','rude','unprofessional','poor_quality','overcharged','untidy'];
  has_negative boolean;
  new_streak integer;
  bonus_amount numeric := 100;
BEGIN
  IF NEW.worker_id IS NULL THEN
    RETURN NEW;
  END IF;

  has_negative := NEW.tags && neg_tags;

  IF has_negative THEN
    UPDATE workers SET positive_streak = 0 WHERE id = NEW.worker_id;
  ELSE
    UPDATE workers SET positive_streak = positive_streak + 1
    WHERE id = NEW.worker_id
    RETURNING positive_streak INTO new_streak;

    IF new_streak IS NOT NULL AND new_streak % 5 = 0 THEN
      UPDATE workers SET bonus_balance = bonus_balance + bonus_amount WHERE id = NEW.worker_id;
      INSERT INTO worker_bonuses (worker_id, amount, streak_at_award)
      VALUES (NEW.worker_id, bonus_amount, new_streak);
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select exists (select 1 from admins where auth_user_id = auth.uid() and is_active);
$function$;

CREATE OR REPLACE FUNCTION public.is_request_owner(p_request_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$ SELECT EXISTS (SELECT 1 FROM service_requests WHERE id = p_request_id AND user_id = auth.uid()); $function$;

CREATE OR REPLACE FUNCTION public.normalize_phone(p text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select regexp_replace(coalesce(p,''), '[^0-9]', '', 'g')
$function$;

CREATE OR REPLACE FUNCTION public.post_request(p_category text, p_description text, p_date text, p_time text, p_address text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_is_emergency boolean DEFAULT false, p_payment_method text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_open INTEGER;
    v_row service_requests%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Not authenticated'
        );
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM users
        WHERE id = auth.uid()
    ) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Only customers can post requests'
        );
    END IF;

    IF p_category IS NULL OR btrim(p_category) = '' THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Please choose a service'
        );
    END IF;

    IF p_customer_lat IS NULL
       OR p_customer_lng IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Please confirm your location on the map'
        );
    END IF;

    UPDATE service_requests
    SET status = 'expired'
    WHERE status = 'open'
      AND expires_at <= now();

    SELECT count(*) INTO v_open
    FROM service_requests
    WHERE user_id = auth.uid()
      AND status = 'open';

    IF v_open >= 5 THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'You already have 5 open requests. Cancel one or wait for quotes.'
        );
    END IF;

    BEGIN
        INSERT INTO service_requests (
            user_id,
            category,
            description_original,
            description_lang,
            address,
            area_id,
            customer_lat,
            customer_lng,
            scheduled_date,
            scheduled_time,
            is_emergency,
            payment_method
        ) VALUES (
            auth.uid(),
            btrim(p_category),
            btrim(p_description),
            'und',
            p_address,
            p_area_id,
            p_customer_lat,
            p_customer_lng,
            p_date::date,
            NULLIF(p_time, '')::time,
            COALESCE(p_is_emergency, false),
            p_payment_method
        )
        RETURNING * INTO v_row;

    EXCEPTION WHEN OTHERS THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', SQLERRM
        );
    END;

    RETURN jsonb_build_object(
        'success', true
    ) || to_jsonb(v_row);
END;
$function$;

CREATE OR REPLACE FUNCTION public.prevent_admin_role_on_insert()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF current_user IN ('anon','authenticated') AND lower(coalesce(NEW.role,'')) = 'admin' THEN
    NEW.role := 'user';
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.prevent_cross_role_phone_reuse()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  norm_phone text;
  conflict_exists boolean;
begin
  norm_phone := public.normalize_phone(new.phone);

  if norm_phone = '' or norm_phone is null then
    return new;
  end if;

  if TG_TABLE_NAME = 'workers' then
    select exists(
      select 1 from public.users
      where public.normalize_phone(phone) = norm_phone
        and id <> new.id
    ) into conflict_exists;
  else
    select exists(
      select 1 from public.workers
      where public.normalize_phone(phone) = norm_phone
        and id <> new.id
    ) into conflict_exists;
  end if;

  if conflict_exists then
    raise exception 'This phone number is already registered under a different account role.'
      using errcode = 'P0001';
  end if;

  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.prevent_direct_pass_tampering()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN

    IF current_user NOT IN (
        'anon',
        'authenticated'
    ) THEN
        RETURN NEW;
    END IF;

    IF public.is_admin() THEN
        RETURN NEW;
    END IF;

    IF NEW IS DISTINCT FROM OLD THEN

        RAISE EXCEPTION
            'Pass fields may only change via trusted backend functions';

    END IF;

    RETURN NEW;

END;
$function$;

CREATE OR REPLACE FUNCTION public.prevent_past_scheduled_date()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  IF NEW.scheduled_date < CURRENT_DATE THEN
    RAISE EXCEPTION 'scheduled_date cannot be in the past';
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.prevent_quickcoins_tampering()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN

    IF current_user NOT IN (
        'anon',
        'authenticated'
    ) THEN
        RETURN NEW;
    END IF;

    IF public.is_admin() THEN
        RETURN NEW;
    END IF;

    IF TG_OP = 'INSERT' THEN

        IF COALESCE(NEW.quickcoins_balance, 0) <> 0
           OR COALESCE(NEW.quickcoins_earned, 0) <> 0
           OR COALESCE(NEW.quickcoins_redeemed, 0) <> 0
           OR COALESCE(
               NEW.total_completed_bookings, 0
           ) <> 0 THEN

            RAISE EXCEPTION
                'New accounts cannot set accounting balances';

        END IF;

        RETURN NEW;

    END IF;

    IF NEW.quickcoins_balance
           IS DISTINCT FROM OLD.quickcoins_balance

       OR NEW.quickcoins_earned
           IS DISTINCT FROM OLD.quickcoins_earned

       OR NEW.quickcoins_redeemed
           IS DISTINCT FROM OLD.quickcoins_redeemed

       OR NEW.total_completed_bookings
           IS DISTINCT FROM OLD.total_completed_bookings

    THEN

        RAISE EXCEPTION
            'Accounting fields may only change via trusted backend functions';

    END IF;

    RETURN NEW;

END;
$function$;

CREATE OR REPLACE FUNCTION public.prevent_role_self_escalation()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF NOT public.is_admin() THEN
      RAISE EXCEPTION 'Only admins can change user roles';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.prevent_worker_stat_tampering()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF is_admin() OR current_setting('quickfix.trusted_write', true) = 'true' THEN RETURN NEW; END IF;
  IF NEW.rating IS DISTINCT FROM OLD.rating
     OR NEW.total_jobs IS DISTINCT FROM OLD.total_jobs
     OR NEW.accepted_jobs IS DISTINCT FROM OLD.accepted_jobs
     OR NEW.completed_jobs IS DISTINCT FROM OLD.completed_jobs
     OR NEW.cancelled_jobs IS DISTINCT FROM OLD.cancelled_jobs
     OR NEW.no_show_count IS DISTINCT FROM OLD.no_show_count
     OR NEW.reliability_score IS DISTINCT FROM OLD.reliability_score
     OR NEW.completion_rate IS DISTINCT FROM OLD.completion_rate
     OR NEW.activity_score IS DISTINCT FROM OLD.activity_score
     OR NEW.worker_score IS DISTINCT FROM OLD.worker_score
     OR NEW.unlocked_achievements IS DISTINCT FROM OLD.unlocked_achievements THEN
    RAISE EXCEPTION 'Reputation/stat fields may only change via backend RPCs';
  END IF;
  RETURN NEW;
END; $function$;

CREATE OR REPLACE FUNCTION public.protect_booking_immutable_fields()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN

    IF current_user NOT IN (
        'anon',
        'authenticated'
    ) THEN
        RETURN NEW;
    END IF;

    IF public.is_admin() THEN
        RETURN NEW;
    END IF;

    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.user_id IS DISTINCT FROM OLD.user_id
       OR NEW.worker_id IS DISTINCT FROM OLD.worker_id
       OR NEW.worker_role IS DISTINCT FROM OLD.worker_role
       OR NEW.service IS DISTINCT FROM OLD.service
       OR NEW.payment_method IS DISTINCT FROM OLD.payment_method
       OR NEW.base_price IS DISTINCT FROM OLD.base_price
       OR NEW.price IS DISTINCT FROM OLD.price
       OR NEW.worker_earning IS DISTINCT FROM OLD.worker_earning
       OR NEW.pass_id IS DISTINCT FROM OLD.pass_id
       OR NEW.pass_used IS DISTINCT FROM OLD.pass_used
       OR NEW.priority_booking IS DISTINCT FROM OLD.priority_booking
       OR NEW.coins_redeemed IS DISTINCT FROM OLD.coins_redeemed
       OR NEW.discount_amount IS DISTINCT FROM OLD.discount_amount
       OR NEW.milestone_discount IS DISTINCT FROM OLD.milestone_discount
       OR NEW.quickcoins_awarded IS DISTINCT FROM OLD.quickcoins_awarded
       OR NEW.pass_consumed IS DISTINCT FROM OLD.pass_consumed
       OR NEW.pass_visit_consumed IS DISTINCT FROM OLD.pass_visit_consumed
       OR NEW.arrival_otp IS DISTINCT FROM OLD.arrival_otp
       OR NEW.completion_otp IS DISTINCT FROM OLD.completion_otp
       OR NEW.is_emergency IS DISTINCT FROM OLD.is_emergency
       OR NEW.quantity IS DISTINCT FROM OLD.quantity
       OR NEW.job_size IS DISTINCT FROM OLD.job_size
    THEN

        RAISE EXCEPTION
            'Protected booking fields cannot be modified directly';

    END IF;

    IF NEW.status IS DISTINCT FROM OLD.status
       AND NEW.status IN ('Arrived', 'Completed')
    THEN

        RAISE EXCEPTION
            'Arrival and completion require OTP verification';

    END IF;

    IF OLD.status IN (
        'Completed',
        'Cancelled',
        'Rejected'
    )
       AND NEW.status IS DISTINCT FROM OLD.status
    THEN

        RAISE EXCEPTION
            'A closed booking cannot be reopened';

    END IF;

    RETURN NEW;

END;
$function$;

CREATE OR REPLACE FUNCTION public.protect_worker_initial_stats()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
    IF current_user NOT IN ('anon', 'authenticated') THEN
        RETURN NEW;
    END IF;

    IF public.is_admin() THEN
        RETURN NEW;
    END IF;

    NEW.rating := 0;
    NEW.total_jobs := 0;
    NEW.accepted_jobs := 0;
    NEW.completed_jobs := 0;
    NEW.cancelled_jobs := 0;
    NEW.no_show_count := 0;
    NEW.reliability_score := 0;
    NEW.completion_rate := 100;
    NEW.activity_score := 100;
    NEW.worker_score := 100;
    NEW.unlocked_achievements := '[]'::jsonb;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.protect_worker_sensitive_columns()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_admin boolean;
BEGIN
  IF current_user NOT IN ('anon','authenticated') THEN
    RETURN NEW;
  END IF;

  SELECT public.is_admin()
         OR EXISTS (SELECT 1 FROM public.admins a
                    WHERE a.email = auth.email() AND a.is_active = true)
    INTO v_admin;
  IF v_admin THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.verification_status       := 'pending';
    NEW.bonus_balance             := 0;
    NEW.positive_streak           := 0;
    NEW.ban_count                 := 0;
    NEW.banned_until              := NULL;
    NEW.last_ban_duration_label   := NULL;
    RETURN NEW;
  END IF;

  IF NEW.verification_status     IS DISTINCT FROM OLD.verification_status
     OR NEW.bonus_balance        IS DISTINCT FROM OLD.bonus_balance
     OR NEW.positive_streak      IS DISTINCT FROM OLD.positive_streak
     OR NEW.ban_count            IS DISTINCT FROM OLD.ban_count
     OR NEW.banned_until         IS DISTINCT FROM OLD.banned_until
     OR NEW.last_ban_duration_label IS DISTINCT FROM OLD.last_ban_duration_label THEN
    RAISE EXCEPTION 'Workers cannot change verification, ban or bonus fields';
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.quickcoins_redemption_value(p_coins integer)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT CASE p_coins
    WHEN 0    THEN 0
    WHEN 100  THEN 10
    WHEN 250  THEN 30
    WHEN 500  THEN 75
    WHEN 1000 THEN 200
    ELSE NULL
  END;
$function$;

CREATE OR REPLACE FUNCTION public.record_quote_negotiation()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_action text;
    v_sender_role text;
    v_sender_id uuid;
    v_amount integer;
    v_customer_id uuid;
    v_request_status text;
    v_actor uuid := auth.uid();
BEGIN

    SELECT user_id, status
    INTO v_customer_id, v_request_status
    FROM public.service_requests
    WHERE id = NEW.request_id;

    IF TG_OP = 'INSERT' THEN

        v_action := 'initial_quote';
        v_sender_role := 'worker';
        v_sender_id := NEW.worker_id;
        v_amount := NEW.amount;

    ELSIF TG_OP = 'UPDATE' THEN

        -- Ignore updates that do not change negotiation state.
        IF OLD.status IS NOT DISTINCT FROM NEW.status
           AND OLD.amount IS NOT DISTINCT FROM NEW.amount
           AND OLD.customer_offer
               IS NOT DISTINCT FROM NEW.customer_offer
           AND OLD.agreed_amount
               IS NOT DISTINCT FROM NEW.agreed_amount
           AND OLD.round IS NOT DISTINCT FROM NEW.round THEN
            RETURN NEW;
        END IF;

        -- Customer sends a counter offer.
        IF NEW.status = 'countered' THEN

            v_action := 'counter_offer';
            v_sender_role := 'customer';
            v_sender_id := v_customer_id;
            v_amount := NEW.customer_offer;

        -- Worker sends a revised quotation.
        ELSIF NEW.status = 'quoted'
              AND OLD.status = 'countered' THEN

            v_action := 'revised_quote';
            v_sender_role := 'worker';
            v_sender_id := NEW.worker_id;
            v_amount := NEW.amount;

        -- Worker updates or resubmits initial quotation.
        ELSIF NEW.status = 'quoted' THEN

            v_action := 'updated_quote';
            v_sender_role := 'worker';
            v_sender_id := NEW.worker_id;
            v_amount := NEW.amount;

        -- Either party accepts the current offer.
        ELSIF NEW.status = 'agreed'
              AND OLD.status <> 'agreed' THEN

            v_action := 'offer_accepted';
            v_amount := NEW.agreed_amount;

            IF OLD.status = 'countered' THEN
                v_sender_role := 'worker';
                v_sender_id := NEW.worker_id;
            ELSE
                v_sender_role := 'customer';
                v_sender_id := v_customer_id;
            END IF;

        -- Worker withdraws quotation.
        ELSIF NEW.status = 'withdrawn'
              AND OLD.status <> 'withdrawn' THEN

            v_action := 'quote_withdrawn';
            v_sender_role := 'worker';
            v_sender_id := NEW.worker_id;
            v_amount := NULL;

        -- Quotation is declined or closed.
        ELSIF NEW.status = 'declined'
              AND OLD.status <> 'declined' THEN

            v_amount := NULL;

            IF v_request_status = 'cancelled' THEN

                v_action := 'request_cancelled';
                v_sender_role := 'customer';
                v_sender_id := v_customer_id;

            ELSIF EXISTS (
                SELECT 1
                FROM public.quotes q
                WHERE q.request_id = NEW.request_id
                  AND q.id <> NEW.id
                  AND q.status = 'accepted'
            ) THEN

                v_action := 'offer_declined';
                v_sender_role := 'system';
                v_sender_id := NULL;

            ELSE

                v_action := 'offer_declined';

                IF v_actor = NEW.worker_id THEN
                    v_sender_role := 'worker';
                    v_sender_id := NEW.worker_id;

                ELSIF v_actor = v_customer_id THEN
                    v_sender_role := 'customer';
                    v_sender_id := v_customer_id;

                ELSE
                    v_sender_role := 'system';
                    v_sender_id := NULL;
                END IF;

            END IF;

        -- Final booking confirmation.
        ELSIF NEW.status = 'accepted'
              AND OLD.status <> 'accepted' THEN

            v_action := 'booking_confirmed';
            v_sender_role := 'system';
            v_sender_id := NULL;
            v_amount := NEW.agreed_amount;

        ELSE
            RETURN NEW;
        END IF;

    END IF;

    INSERT INTO public.quote_negotiation_history (
        quote_id,
        sender_role,
        sender_id,
        action,
        amount,
        round,
        created_at
    )
    VALUES (
        NEW.id,
        v_sender_role,
        v_sender_id,
        v_action,
        v_amount,
        NEW.round,
        clock_timestamp()
    );

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.reject_booking(p_booking_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  PERFORM set_config('quickfix.trusted_write','true', true);
  UPDATE bookings SET status = 'Rejected', w_status = 'Rejected'
  WHERE id = p_booking_id AND worker_id = auth.uid()
    AND status IN ('Pending','Scheduled','Confirmed');
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Booking not found or no longer rejectable.');
  END IF;
  RETURN jsonb_build_object('success', true);
END;
$function$;

CREATE OR REPLACE FUNCTION public.store_booking_private_otps()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN

    INSERT INTO public.booking_private_otps (
        booking_id,
        arrival_otp,
        completion_otp
    )
    VALUES (
        NEW.id,
        NEW.arrival_otp,
        NEW.completion_otp
    );

    NEW.arrival_otp := NULL;
    NEW.completion_otp := NULL;

    RETURN NEW;

END;
$function$;

CREATE OR REPLACE FUNCTION public.submit_quote(p_request_id uuid, p_amount integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_worker workers%ROWTYPE;
    v_req service_requests%ROWTYPE;
    v_q quotes%ROWTYPE;
    v_cust_phone text;
    v_distance double precision;
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Not authenticated'
        );
    END IF;

    IF p_amount IS NULL
       OR p_amount < 1
       OR p_amount > 100000 THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Enter a valid amount between 1 and 100000'
        );
    END IF;

    -- Lock the request before modifying quotations.
    SELECT * INTO v_req
    FROM service_requests
    WHERE id = p_request_id
    FOR UPDATE;

    IF NOT FOUND
       OR v_req.status <> 'open'
       OR v_req.expires_at <= now() THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This request is no longer open'
        );
    END IF;

    SELECT * INTO v_worker
    FROM workers
    WHERE id = auth.uid();

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Only professionals can send quotes'
        );
    END IF;

    IF v_worker.verification_status IS DISTINCT FROM 'approved' THEN
            RETURN jsonb_build_object(
                'success', false,
                'error', 'Your professional account is not approved'
            );
        END IF;

        IF v_worker.is_available IS NOT TRUE THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Go online before submitting a quotation'
        );
    END IF;

    IF v_worker.banned_until IS NOT NULL
       AND v_worker.banned_until > now() THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Your account is currently suspended'
        );
    END IF;

    IF v_req.is_emergency IS TRUE
       AND v_worker.emergency_available IS NOT TRUE THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Enable emergency availability first'
        );
    END IF;

    -- Prevent self-booking.
    IF v_req.user_id = auth.uid() THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This job cannot be assigned to you.'
        );
    END IF;

    SELECT phone INTO v_cust_phone
    FROM users
    WHERE id = v_req.user_id;

    IF v_cust_phone IS NOT NULL
       AND v_worker.phone IS NOT NULL
       AND regexp_replace(
           v_cust_phone, '[^0-9]', '', 'g'
       ) <> ''
       AND regexp_replace(
           v_cust_phone, '[^0-9]', '', 'g'
       ) = regexp_replace(
           v_worker.phone, '[^0-9]', '', 'g'
       ) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This job cannot be assigned to you.'
        );
    END IF;

    -- Validate service category.
    IF lower(trim(v_worker.skill))
       IS DISTINCT FROM lower(trim(v_req.category)) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This request is not for your service'
        );
    END IF;

    -- Validate location coordinates.
    IF v_worker.lat IS NULL
       OR v_worker.lng IS NULL
       OR v_req.customer_lat IS NULL
       OR v_req.customer_lng IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Required location information is missing'
        );
    END IF;

    v_distance := public._haversine_km(
        v_worker.lat,
        v_worker.lng,
        v_req.customer_lat,
        v_req.customer_lng
    );

    IF v_distance IS NULL
       OR v_distance >
          LEAST(COALESCE(v_worker.radius, 0), 10) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This request is outside your work radius'
        );
    END IF;

    -- Lock the existing quotation, if present.
    SELECT * INTO v_q
    FROM quotes
    WHERE request_id = p_request_id
      AND worker_id = auth.uid()
    FOR UPDATE;

    IF FOUND THEN

        IF v_q.status IN ('quoted', 'withdrawn')
           AND v_q.round = 0 THEN

            UPDATE quotes
            SET amount = p_amount,
                status = 'quoted',
                customer_offer = NULL,
                agreed_amount = NULL,
                updated_at = now()
            WHERE id = v_q.id
            RETURNING * INTO v_q;

        ELSE

            RETURN jsonb_build_object(
                'success', false,
                'error', 'Your quote can no longer be changed'
            );

        END IF;

    ELSE

        BEGIN

            INSERT INTO quotes (
                request_id,
                worker_id,
                amount
            )
            VALUES (
                p_request_id,
                auth.uid(),
                p_amount
            )
            RETURNING * INTO v_q;

        EXCEPTION WHEN unique_violation THEN

            RETURN jsonb_build_object(
                'success', false,
                'error', 'Quote already submitted'
            );

        END;

    END IF;

    RETURN jsonb_build_object('success', true)
           || to_jsonb(v_q);
END;
$function$;

CREATE OR REPLACE FUNCTION public.verify_arrival_otp(p_booking_id text, p_entered_otp text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE v_booking bookings%ROWTYPE;
BEGIN
  SELECT * INTO v_booking FROM bookings WHERE id = p_booking_id FOR UPDATE;
  IF auth.uid() IS NULL OR v_booking.id IS NULL OR v_booking.worker_id IS DISTINCT FROM auth.uid() THEN
    RETURN jsonb_build_object('success', false, 'error', 'Booking not found');
  END IF;
  IF v_booking.status <> 'Accepted' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Booking is not awaiting arrival');
  END IF;
  IF NOT public.check_booking_otp_attempt(
                p_booking_id,
                'arrival',
                COALESCE(
                    p_entered_otp ~ '^[0-9]{6}$'
                    AND (SELECT o.arrival_otp
              FROM public.booking_private_otps o
              WHERE o.booking_id = p_booking_id)
              = p_entered_otp,
                    false
                )
            ) THEN
    RETURN jsonb_build_object('success', false, 'error', 'Incorrect Arrival OTP or attempt limit reached');
  END IF;
  PERFORM set_config('quickfix.trusted_write', 'true', true);
  UPDATE bookings SET status='Arrived', arrived_at=now(), arrival_otp=NULL WHERE id=p_booking_id;
  UPDATE public.booking_private_otps
             SET arrival_otp = NULL
             WHERE booking_id = p_booking_id;

             RETURN jsonb_build_object('success', true);
END; $function$;

CREATE OR REPLACE FUNCTION public.verify_arrival_otp_customer(p_booking_id text, p_entered_otp text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE v_booking bookings%ROWTYPE;
BEGIN
  SELECT * INTO v_booking FROM bookings WHERE id = p_booking_id FOR UPDATE;
  IF auth.uid() IS NULL OR v_booking.id IS NULL OR v_booking.user_id IS DISTINCT FROM auth.uid() THEN
    RETURN jsonb_build_object('success', false, 'error', 'Booking not found');
  END IF;
  IF v_booking.status <> 'Accepted' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Booking is not awaiting arrival');
  END IF;
  IF NOT public.check_booking_otp_attempt(
                p_booking_id,
                'arrival',
                COALESCE(
                    p_entered_otp ~ '^[0-9]{6}$'
                    AND (SELECT o.arrival_otp
              FROM public.booking_private_otps o
              WHERE o.booking_id = p_booking_id)
              = p_entered_otp,
                    false
                )
            ) THEN
    RETURN jsonb_build_object('success', false, 'error', 'Incorrect Arrival OTP or attempt limit reached');
  END IF;
  PERFORM set_config('quickfix.trusted_write', 'true', true);
  UPDATE bookings SET status='Arrived', arrived_at=now(), arrival_otp=NULL WHERE id=p_booking_id;
  UPDATE public.booking_private_otps
             SET arrival_otp = NULL
             WHERE booking_id = p_booking_id;

             RETURN jsonb_build_object('success', true);
END; $function$;

CREATE OR REPLACE FUNCTION public.verify_completion_otp(p_booking_id text, p_entered_otp text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE v_booking bookings%ROWTYPE;
BEGIN
  SELECT * INTO v_booking FROM bookings WHERE id = p_booking_id FOR UPDATE;
  IF auth.uid() IS NULL OR v_booking.id IS NULL OR v_booking.worker_id IS DISTINCT FROM auth.uid() THEN
    RETURN jsonb_build_object('success', false, 'error', 'Booking not found');
  END IF;
  IF v_booking.status <> 'Arrived' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Booking is not awaiting completion');
  END IF;
  IF NOT public.check_booking_otp_attempt(
                p_booking_id,
                'completion',
                COALESCE(
                    p_entered_otp ~ '^[0-9]{6}$'
                    AND (SELECT o.completion_otp
              FROM public.booking_private_otps o
              WHERE o.booking_id = p_booking_id)
              = p_entered_otp,
                    false
                )
            ) THEN
    RETURN jsonb_build_object('success', false, 'error', 'Incorrect Completion OTP or attempt limit reached');
  END IF;
  PERFORM set_config('quickfix.trusted_write', 'true', true);
  UPDATE bookings SET status='Completed', completed_at=now(), completion_otp=NULL WHERE id=p_booking_id;
  UPDATE public.booking_private_otps
             SET completion_otp = NULL
             WHERE booking_id = p_booking_id;

             RETURN jsonb_build_object('success', true);
END; $function$;

CREATE OR REPLACE FUNCTION public.verify_completion_otp_customer(p_booking_id text, p_entered_otp text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE v_booking bookings%ROWTYPE;
BEGIN
  SELECT * INTO v_booking FROM bookings WHERE id = p_booking_id FOR UPDATE;
  IF auth.uid() IS NULL OR v_booking.id IS NULL OR v_booking.user_id IS DISTINCT FROM auth.uid() THEN
    RETURN jsonb_build_object('success', false, 'error', 'Booking not found');
  END IF;
  IF v_booking.status <> 'Arrived' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Booking is not awaiting completion');
  END IF;
  IF NOT public.check_booking_otp_attempt(
                p_booking_id,
                'completion',
                COALESCE(
                    p_entered_otp ~ '^[0-9]{6}$'
                    AND (SELECT o.completion_otp
              FROM public.booking_private_otps o
              WHERE o.booking_id = p_booking_id)
              = p_entered_otp,
                    false
                )
            ) THEN
    RETURN jsonb_build_object('success', false, 'error', 'Incorrect Completion OTP or attempt limit reached');
  END IF;
  PERFORM set_config('quickfix.trusted_write', 'true', true);
  UPDATE bookings SET status='Completed', completed_at=now(), completion_otp=NULL WHERE id=p_booking_id;
  UPDATE public.booking_private_otps
             SET completion_otp = NULL
             WHERE booking_id = p_booking_id;

             RETURN jsonb_build_object('success', true);
END; $function$;

CREATE OR REPLACE FUNCTION public.withdraw_quote(p_quote_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_req service_requests%ROWTYPE;
    v_q quotes%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Not authenticated'
        );
    END IF;

    SELECT r.* INTO v_req
    FROM service_requests r
    JOIN quotes q ON q.request_id = r.id
    WHERE q.id = p_quote_id
      AND q.worker_id = auth.uid()
    FOR UPDATE OF r;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Quote not found'
        );
    END IF;

    IF v_req.status <> 'open'
       OR v_req.expires_at <= now() THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This request is no longer open'
        );
    END IF;

    SELECT * INTO v_q
    FROM quotes
    WHERE id = p_quote_id
      AND worker_id = auth.uid()
    FOR UPDATE;

    IF NOT FOUND OR v_q.status NOT IN (
        'quoted', 'countered', 'agreed'
    ) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This quotation is already closed'
        );
    END IF;

    IF v_q.status = 'countered'
       AND v_q.round >= 3 THEN
        RETURN jsonb_build_object(
            'success', false,
            'error',
            'This is the final round. Please accept or decline.'
        );
    END IF;

    UPDATE quotes
    SET status = 'withdrawn',
        updated_at = now()
    WHERE id = p_quote_id;

    RETURN jsonb_build_object(
        'success', true
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.worker_can_see_request(p_category text, p_lat double precision, p_lng double precision)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$

    SELECT EXISTS (
        SELECT 1
        FROM public.workers w
        WHERE w.id = auth.uid()

          -- Only approved professionals.
          AND w.verification_status = 'approved'

          -- Only available professionals.
          AND w.is_available IS TRUE

          -- Matching service category.
          AND lower(trim(w.skill)) =
              lower(trim(p_category))

          -- Exclude suspended professionals.
          AND (
              w.banned_until IS NULL
              OR w.banned_until <= now()
          )

          -- Valid location information.
          AND w.lat IS NOT NULL
          AND w.lng IS NOT NULL
          AND p_lat IS NOT NULL
          AND p_lng IS NOT NULL

          -- Existing service radius restriction.
          AND public._haversine_km(
              w.lat,
              w.lng,
              p_lat,
              p_lng
          ) <= LEAST(
              COALESCE(w.radius, 0),
              10
          )
    );

$function$;

CREATE OR REPLACE FUNCTION public.worker_has_quoted(p_request_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$ SELECT EXISTS (SELECT 1 FROM quotes WHERE request_id = p_request_id AND worker_id = auth.uid()); $function$;

CREATE OR REPLACE FUNCTION public.worker_matches_category(p_category text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$ SELECT EXISTS (
        SELECT 1 FROM workers w
        WHERE w.id = auth.uid()
          AND lower(trim(w.skill)) = lower(trim(p_category))
          AND (w.banned_until IS NULL OR w.banned_until <= now())
      ); $function$;

CREATE OR REPLACE FUNCTION public.worker_respond_quote(p_quote_id uuid, p_action text, p_expected_offer integer, p_new_amount integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_q quotes%ROWTYPE;
    v_req service_requests%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Not authenticated'
        );
    END IF;

    -- Validate requested action.
    IF p_action IS NULL
       OR p_action NOT IN ('accept', 'decline', 'requote') THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Unknown action'
        );
    END IF;

    -- Lock parent request first.
    SELECT r.* INTO v_req
    FROM service_requests r
    JOIN quotes q ON q.request_id = r.id
    WHERE q.id = p_quote_id
      AND q.worker_id = auth.uid()
    FOR UPDATE OF r;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Quote not found'
        );
    END IF;

    -- Lock selected quotation.
    SELECT * INTO v_q
    FROM quotes
    WHERE id = p_quote_id
      AND request_id = v_req.id
      AND worker_id = auth.uid()
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Quote not found'
        );
    END IF;

    -- Validate request status and expiry.
    IF v_req.status <> 'open'
       OR v_req.expires_at <= now() THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This request is no longer open'
        );
    END IF;

    IF v_q.status <> 'countered'
       OR v_q.customer_offer IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'There is no counter-offer to respond to'
        );
    END IF;

    -- Prevent responses to outdated customer offers.
    IF p_expected_offer IS DISTINCT FROM v_q.customer_offer THEN
        RETURN jsonb_build_object(
            'success', false,
            'error',
            'The customer offer has changed. Please review the latest amount.',
            'current_offer', v_q.customer_offer
        );
    END IF;

    -- Validate worker eligibility for accept and requote.
    IF p_action IN ('accept', 'requote') THEN

        IF NOT EXISTS (
            SELECT 1
            FROM public.workers w
            WHERE w.id = auth.uid()
              AND w.verification_status = 'approved'
              AND w.is_available IS TRUE
              AND (
                  w.banned_until IS NULL
                  OR w.banned_until <= now()
              )
              AND lower(trim(w.skill)) =
                  lower(trim(v_req.category))
              AND (
                  v_req.is_emergency IS NOT TRUE
                  OR w.emergency_available IS TRUE
              )
              AND w.lat IS NOT NULL
              AND w.lng IS NOT NULL
              AND v_req.customer_lat IS NOT NULL
              AND v_req.customer_lng IS NOT NULL
              AND public._haversine_km(
                  w.lat,
                  w.lng,
                  v_req.customer_lat,
                  v_req.customer_lng
              ) <= LEAST(
                  COALESCE(w.radius, 0),
                  10
              )
        ) THEN
            RETURN jsonb_build_object(
                'success', false,
                'error',
                'You are no longer eligible for this request'
            );
        END IF;

    END IF;

    -- Accept customer counteroffer.
    IF p_action = 'accept' THEN

        UPDATE quotes
        SET status = 'agreed',
            agreed_amount = v_q.customer_offer,
            updated_at = now()
        WHERE id = p_quote_id
        RETURNING * INTO v_q;

    -- Decline customer counteroffer.
    ELSIF p_action = 'decline' THEN

        UPDATE quotes
        SET status = 'declined',
            agreed_amount = NULL,
            updated_at = now()
        WHERE id = p_quote_id
        RETURNING * INTO v_q;

    -- Submit revised quotation.
    ELSIF p_action = 'requote' THEN

        IF v_q.round >= 3 THEN
            RETURN jsonb_build_object(
                'success', false,
                'error',
                'This is the final round. Please accept or decline.'
            );
        END IF;

        IF p_new_amount IS NULL
           OR p_new_amount <= v_q.customer_offer
           OR p_new_amount > v_q.amount THEN
            RETURN jsonb_build_object(
                'success', false,
                'error',
                'Your new price must be between '
                || v_q.customer_offer
                || ' and '
                || v_q.amount
            );
        END IF;

        UPDATE quotes
        SET amount = p_new_amount,
            customer_offer = NULL,
            agreed_amount = NULL,
            status = 'quoted',
            round = round,
            updated_at = now()
        WHERE id = p_quote_id
        RETURNING * INTO v_q;

    END IF;

    RETURN jsonb_build_object('success', true)
           || to_jsonb(v_q);
END;
$function$;

SET LOCAL check_function_bodies = true;

-- Platform-managed helper, reference only:
-- CREATE OR REPLACE FUNCTION public.rls_auto_enable()
--  RETURNS event_trigger
--  LANGUAGE plpgsql
--  SECURITY DEFINER
--  SET search_path TO 'pg_catalog'
-- AS $function$
-- DECLARE
--   cmd record;
-- BEGIN
--   FOR cmd IN
--     SELECT *
--     FROM pg_event_trigger_ddl_commands()
--     WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
--       AND object_type IN ('table','partitioned table')
--   LOOP
--      IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
--       BEGIN
--         EXECUTE format('alter table if exists %s enable row level security', cmd.object_identity);
--         RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
--       EXCEPTION
--         WHEN OTHERS THEN
--           RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
--       END;
--      ELSE
--         RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
--      END IF;
--   END LOOP;
-- END;
-- $function$

ALTER FUNCTION public._haversine_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision) OWNER TO postgres;
REVOKE ALL ON FUNCTION public._haversine_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public._haversine_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision) TO PUBLIC;
GRANT EXECUTE ON FUNCTION public._haversine_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision) TO postgres;
GRANT EXECUTE ON FUNCTION public._haversine_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision) TO anon;
GRANT EXECUTE ON FUNCTION public._haversine_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision) TO authenticated;
GRANT EXECUTE ON FUNCTION public._haversine_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision) TO service_role;
ALTER FUNCTION public.accept_booking(p_booking_id text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.accept_booking(p_booking_id text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.accept_booking(p_booking_id text) TO postgres;
GRANT EXECUTE ON FUNCTION public.accept_booking(p_booking_id text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.accept_booking(p_booking_id text) TO service_role;
ALTER FUNCTION public.accept_quote(p_quote_id uuid, p_expected_amount integer) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.accept_quote(p_quote_id uuid, p_expected_amount integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.accept_quote(p_quote_id uuid, p_expected_amount integer) TO postgres;
GRANT EXECUTE ON FUNCTION public.accept_quote(p_quote_id uuid, p_expected_amount integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.accept_quote(p_quote_id uuid, p_expected_amount integer) TO service_role;
ALTER FUNCTION public.activate_pass(p_campaign_id bigint) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.activate_pass(p_campaign_id bigint) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.activate_pass(p_campaign_id bigint) TO postgres;
GRANT EXECUTE ON FUNCTION public.activate_pass(p_campaign_id bigint) TO authenticated;
GRANT EXECUTE ON FUNCTION public.activate_pass(p_campaign_id bigint) TO service_role;
ALTER FUNCTION public.award_quickcoins(p_booking_id text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.award_quickcoins(p_booking_id text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.award_quickcoins(p_booking_id text) TO postgres;
GRANT EXECUTE ON FUNCTION public.award_quickcoins(p_booking_id text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.award_quickcoins(p_booking_id text) TO service_role;
ALTER FUNCTION public.can_read_quote_history(p_quote_id uuid) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.can_read_quote_history(p_quote_id uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.can_read_quote_history(p_quote_id uuid) TO postgres;
GRANT EXECUTE ON FUNCTION public.can_read_quote_history(p_quote_id uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.can_read_quote_history(p_quote_id uuid) TO authenticated;
ALTER FUNCTION public.can_read_request_translation(p_request_id uuid, p_lang text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.can_read_request_translation(p_request_id uuid, p_lang text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.can_read_request_translation(p_request_id uuid, p_lang text) TO postgres;
GRANT EXECUTE ON FUNCTION public.can_read_request_translation(p_request_id uuid, p_lang text) TO service_role;
GRANT EXECUTE ON FUNCTION public.can_read_request_translation(p_request_id uuid, p_lang text) TO authenticated;
ALTER FUNCTION public.cancel_accepted_booking(p_booking_id text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.cancel_accepted_booking(p_booking_id text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.cancel_accepted_booking(p_booking_id text) TO postgres;
GRANT EXECUTE ON FUNCTION public.cancel_accepted_booking(p_booking_id text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_accepted_booking(p_booking_id text) TO service_role;
ALTER FUNCTION public.cancel_booking_by_customer(p_booking_id text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.cancel_booking_by_customer(p_booking_id text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.cancel_booking_by_customer(p_booking_id text) TO postgres;
GRANT EXECUTE ON FUNCTION public.cancel_booking_by_customer(p_booking_id text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_booking_by_customer(p_booking_id text) TO service_role;
ALTER FUNCTION public.cancel_request(p_request_id uuid) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.cancel_request(p_request_id uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.cancel_request(p_request_id uuid) TO postgres;
GRANT EXECUTE ON FUNCTION public.cancel_request(p_request_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_request(p_request_id uuid) TO service_role;
ALTER FUNCTION public.check_booking_otp_attempt(p_booking_id text, p_otp_type text, p_correct boolean) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.check_booking_otp_attempt(p_booking_id text, p_otp_type text, p_correct boolean) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.check_booking_otp_attempt(p_booking_id text, p_otp_type text, p_correct boolean) TO postgres;
GRANT EXECUTE ON FUNCTION public.check_booking_otp_attempt(p_booking_id text, p_otp_type text, p_correct boolean) TO service_role;
ALTER FUNCTION public.confirm_quote_booking(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.confirm_quote_booking(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.confirm_quote_booking(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer) TO postgres;
GRANT EXECUTE ON FUNCTION public.confirm_quote_booking(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_quote_booking(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer) TO service_role;
ALTER FUNCTION public.consume_pass_visit(p_booking_id text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.consume_pass_visit(p_booking_id text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.consume_pass_visit(p_booking_id text) TO postgres;
GRANT EXECUTE ON FUNCTION public.consume_pass_visit(p_booking_id text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.consume_pass_visit(p_booking_id text) TO service_role;
ALTER FUNCTION public.counter_quote(p_quote_id uuid, p_offer integer, p_expected_amount integer) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.counter_quote(p_quote_id uuid, p_offer integer, p_expected_amount integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.counter_quote(p_quote_id uuid, p_offer integer, p_expected_amount integer) TO postgres;
GRANT EXECUTE ON FUNCTION public.counter_quote(p_quote_id uuid, p_offer integer, p_expected_amount integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.counter_quote(p_quote_id uuid, p_offer integer, p_expected_amount integer) TO service_role;
ALTER FUNCTION public.create_booking(p_id text, p_worker_id uuid, p_worker_role text, p_worker_emoji text, p_item_name text, p_is_emergency boolean, p_is_advance boolean, p_date text, p_time text, p_address text, p_notes text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_payment_method text, p_pass_id bigint, p_price integer, p_base_price integer, p_coins_redeemed integer, p_quantity integer, p_job_size text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.create_booking(p_id text, p_worker_id uuid, p_worker_role text, p_worker_emoji text, p_item_name text, p_is_emergency boolean, p_is_advance boolean, p_date text, p_time text, p_address text, p_notes text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_payment_method text, p_pass_id bigint, p_price integer, p_base_price integer, p_coins_redeemed integer, p_quantity integer, p_job_size text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_booking(p_id text, p_worker_id uuid, p_worker_role text, p_worker_emoji text, p_item_name text, p_is_emergency boolean, p_is_advance boolean, p_date text, p_time text, p_address text, p_notes text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_payment_method text, p_pass_id bigint, p_price integer, p_base_price integer, p_coins_redeemed integer, p_quantity integer, p_job_size text) TO postgres;
GRANT EXECUTE ON FUNCTION public.create_booking(p_id text, p_worker_id uuid, p_worker_role text, p_worker_emoji text, p_item_name text, p_is_emergency boolean, p_is_advance boolean, p_date text, p_time text, p_address text, p_notes text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_payment_method text, p_pass_id bigint, p_price integer, p_base_price integer, p_coins_redeemed integer, p_quantity integer, p_job_size text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_booking(p_id text, p_worker_id uuid, p_worker_role text, p_worker_emoji text, p_item_name text, p_is_emergency boolean, p_is_advance boolean, p_date text, p_time text, p_address text, p_notes text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_payment_method text, p_pass_id bigint, p_price integer, p_base_price integer, p_coins_redeemed integer, p_quantity integer, p_job_size text) TO service_role;
ALTER FUNCTION public.customer_decline_quote(p_quote_id uuid) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.customer_decline_quote(p_quote_id uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.customer_decline_quote(p_quote_id uuid) TO postgres;
GRANT EXECUTE ON FUNCTION public.customer_decline_quote(p_quote_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.customer_decline_quote(p_quote_id uuid) TO service_role;
ALTER FUNCTION public.enforce_achievement_catalog() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.enforce_achievement_catalog() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.enforce_achievement_catalog() TO postgres;
GRANT EXECUTE ON FUNCTION public.enforce_achievement_catalog() TO service_role;
ALTER FUNCTION public.enforce_booking_insert_integrity() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.enforce_booking_insert_integrity() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.enforce_booking_insert_integrity() TO postgres;
GRANT EXECUTE ON FUNCTION public.enforce_booking_insert_integrity() TO service_role;
ALTER FUNCTION public.enforce_booking_insert_via_rpc() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.enforce_booking_insert_via_rpc() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.enforce_booking_insert_via_rpc() TO postgres;
GRANT EXECUTE ON FUNCTION public.enforce_booking_insert_via_rpc() TO service_role;
ALTER FUNCTION public.enforce_booking_update_boundaries() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.enforce_booking_update_boundaries() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.enforce_booking_update_boundaries() TO postgres;
GRANT EXECUTE ON FUNCTION public.enforce_booking_update_boundaries() TO service_role;
ALTER FUNCTION public.enforce_quote_price_limits() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.enforce_quote_price_limits() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.enforce_quote_price_limits() TO postgres;
GRANT EXECUTE ON FUNCTION public.enforce_quote_price_limits() TO service_role;
ALTER FUNCTION public.expected_base_price(p_skill text, p_service text, p_qty integer, p_emergency boolean, p_size text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.expected_base_price(p_skill text, p_service text, p_qty integer, p_emergency boolean, p_size text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.expected_base_price(p_skill text, p_service text, p_qty integer, p_emergency boolean, p_size text) TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.expected_base_price(p_skill text, p_service text, p_qty integer, p_emergency boolean, p_size text) TO postgres;
GRANT EXECUTE ON FUNCTION public.expected_base_price(p_skill text, p_service text, p_qty integer, p_emergency boolean, p_size text) TO anon;
GRANT EXECUTE ON FUNCTION public.expected_base_price(p_skill text, p_service text, p_qty integer, p_emergency boolean, p_size text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.expected_base_price(p_skill text, p_service text, p_qty integer, p_emergency boolean, p_size text) TO service_role;
ALTER FUNCTION public.get_available_jobs() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.get_available_jobs() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_available_jobs() TO postgres;
GRANT EXECUTE ON FUNCTION public.get_available_jobs() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_available_jobs() TO service_role;
ALTER FUNCTION public.get_customer_area_worker_distances(p_area_id bigint, p_role text, p_emergency_only boolean) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.get_customer_area_worker_distances(p_area_id bigint, p_role text, p_emergency_only boolean) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_customer_area_worker_distances(p_area_id bigint, p_role text, p_emergency_only boolean) TO postgres;
GRANT EXECUTE ON FUNCTION public.get_customer_area_worker_distances(p_area_id bigint, p_role text, p_emergency_only boolean) TO service_role;
GRANT EXECUTE ON FUNCTION public.get_customer_area_worker_distances(p_area_id bigint, p_role text, p_emergency_only boolean) TO authenticated;
ALTER FUNCTION public.get_customer_quote_distances() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.get_customer_quote_distances() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_customer_quote_distances() TO postgres;
GRANT EXECUTE ON FUNCTION public.get_customer_quote_distances() TO service_role;
GRANT EXECUTE ON FUNCTION public.get_customer_quote_distances() TO authenticated;
ALTER FUNCTION public.get_customer_quote_route_points(p_quote_id uuid) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.get_customer_quote_route_points(p_quote_id uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_customer_quote_route_points(p_quote_id uuid) TO postgres;
GRANT EXECUTE ON FUNCTION public.get_customer_quote_route_points(p_quote_id uuid) TO service_role;
ALTER FUNCTION public.get_customer_requests() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.get_customer_requests() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_customer_requests() TO postgres;
GRANT EXECUTE ON FUNCTION public.get_customer_requests() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_customer_requests() TO service_role;
ALTER FUNCTION public.get_customer_worker_profiles(p_worker_ids uuid[], p_role text, p_available_only boolean) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.get_customer_worker_profiles(p_worker_ids uuid[], p_role text, p_available_only boolean) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_customer_worker_profiles(p_worker_ids uuid[], p_role text, p_available_only boolean) TO postgres;
GRANT EXECUTE ON FUNCTION public.get_customer_worker_profiles(p_worker_ids uuid[], p_role text, p_available_only boolean) TO service_role;
GRANT EXECUTE ON FUNCTION public.get_customer_worker_profiles(p_worker_ids uuid[], p_role text, p_available_only boolean) TO authenticated;
ALTER FUNCTION public.get_my_booking_otps() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.get_my_booking_otps() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_my_booking_otps() TO postgres;
GRANT EXECUTE ON FUNCTION public.get_my_booking_otps() TO service_role;
GRANT EXECUTE ON FUNCTION public.get_my_booking_otps() TO authenticated;
ALTER FUNCTION public.get_private_quote_route_points(p_quote_id uuid, p_customer_id uuid) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.get_private_quote_route_points(p_quote_id uuid, p_customer_id uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_private_quote_route_points(p_quote_id uuid, p_customer_id uuid) TO postgres;
GRANT EXECUTE ON FUNCTION public.get_private_quote_route_points(p_quote_id uuid, p_customer_id uuid) TO service_role;
ALTER FUNCTION public.get_setting_num(p_key text, p_default numeric) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.get_setting_num(p_key text, p_default numeric) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_setting_num(p_key text, p_default numeric) TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_setting_num(p_key text, p_default numeric) TO postgres;
GRANT EXECUTE ON FUNCTION public.get_setting_num(p_key text, p_default numeric) TO anon;
GRANT EXECUTE ON FUNCTION public.get_setting_num(p_key text, p_default numeric) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_setting_num(p_key text, p_default numeric) TO service_role;
ALTER FUNCTION public.get_worker_positive_tags() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.get_worker_positive_tags() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_worker_positive_tags() TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_worker_positive_tags() TO postgres;
GRANT EXECUTE ON FUNCTION public.get_worker_positive_tags() TO anon;
GRANT EXECUTE ON FUNCTION public.get_worker_positive_tags() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_worker_positive_tags() TO service_role;
ALTER FUNCTION public.get_worker_requests() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.get_worker_requests() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_worker_requests() TO postgres;
GRANT EXECUTE ON FUNCTION public.get_worker_requests() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_worker_requests() TO service_role;
ALTER FUNCTION public.get_worker_stats(p_worker_id uuid) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.get_worker_stats(p_worker_id uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_worker_stats(p_worker_id uuid) TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_worker_stats(p_worker_id uuid) TO postgres;
GRANT EXECUTE ON FUNCTION public.get_worker_stats(p_worker_id uuid) TO anon;
GRANT EXECUTE ON FUNCTION public.get_worker_stats(p_worker_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_worker_stats(p_worker_id uuid) TO service_role;
ALTER FUNCTION public.get_worker_stats_bulk(p_worker_ids uuid[]) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.get_worker_stats_bulk(p_worker_ids uuid[]) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_worker_stats_bulk(p_worker_ids uuid[]) TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_worker_stats_bulk(p_worker_ids uuid[]) TO postgres;
GRANT EXECUTE ON FUNCTION public.get_worker_stats_bulk(p_worker_ids uuid[]) TO anon;
GRANT EXECUTE ON FUNCTION public.get_worker_stats_bulk(p_worker_ids uuid[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_worker_stats_bulk(p_worker_ids uuid[]) TO service_role;
ALTER FUNCTION public.handle_new_user() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO postgres;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;
ALTER FUNCTION public.handle_review_streak() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.handle_review_streak() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.handle_review_streak() TO postgres;
GRANT EXECUTE ON FUNCTION public.handle_review_streak() TO service_role;
ALTER FUNCTION public.is_admin() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_admin() TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO postgres;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO service_role;
ALTER FUNCTION public.is_request_owner(p_request_id uuid) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.is_request_owner(p_request_id uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_request_owner(p_request_id uuid) TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_request_owner(p_request_id uuid) TO postgres;
GRANT EXECUTE ON FUNCTION public.is_request_owner(p_request_id uuid) TO anon;
GRANT EXECUTE ON FUNCTION public.is_request_owner(p_request_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_request_owner(p_request_id uuid) TO service_role;
ALTER FUNCTION public.normalize_phone(p text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.normalize_phone(p text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.normalize_phone(p text) TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.normalize_phone(p text) TO postgres;
GRANT EXECUTE ON FUNCTION public.normalize_phone(p text) TO anon;
GRANT EXECUTE ON FUNCTION public.normalize_phone(p text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.normalize_phone(p text) TO service_role;
ALTER FUNCTION public.post_request(p_category text, p_description text, p_date text, p_time text, p_address text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_is_emergency boolean, p_payment_method text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.post_request(p_category text, p_description text, p_date text, p_time text, p_address text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_is_emergency boolean, p_payment_method text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.post_request(p_category text, p_description text, p_date text, p_time text, p_address text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_is_emergency boolean, p_payment_method text) TO postgres;
GRANT EXECUTE ON FUNCTION public.post_request(p_category text, p_description text, p_date text, p_time text, p_address text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_is_emergency boolean, p_payment_method text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.post_request(p_category text, p_description text, p_date text, p_time text, p_address text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_is_emergency boolean, p_payment_method text) TO service_role;
ALTER FUNCTION public.prevent_admin_role_on_insert() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.prevent_admin_role_on_insert() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.prevent_admin_role_on_insert() TO postgres;
GRANT EXECUTE ON FUNCTION public.prevent_admin_role_on_insert() TO service_role;
ALTER FUNCTION public.prevent_cross_role_phone_reuse() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.prevent_cross_role_phone_reuse() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.prevent_cross_role_phone_reuse() TO postgres;
GRANT EXECUTE ON FUNCTION public.prevent_cross_role_phone_reuse() TO service_role;
ALTER FUNCTION public.prevent_direct_pass_tampering() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.prevent_direct_pass_tampering() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.prevent_direct_pass_tampering() TO postgres;
GRANT EXECUTE ON FUNCTION public.prevent_direct_pass_tampering() TO service_role;
ALTER FUNCTION public.prevent_past_scheduled_date() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.prevent_past_scheduled_date() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.prevent_past_scheduled_date() TO postgres;
GRANT EXECUTE ON FUNCTION public.prevent_past_scheduled_date() TO service_role;
ALTER FUNCTION public.prevent_quickcoins_tampering() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.prevent_quickcoins_tampering() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.prevent_quickcoins_tampering() TO postgres;
GRANT EXECUTE ON FUNCTION public.prevent_quickcoins_tampering() TO service_role;
ALTER FUNCTION public.prevent_role_self_escalation() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.prevent_role_self_escalation() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.prevent_role_self_escalation() TO postgres;
GRANT EXECUTE ON FUNCTION public.prevent_role_self_escalation() TO service_role;
ALTER FUNCTION public.prevent_worker_stat_tampering() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.prevent_worker_stat_tampering() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.prevent_worker_stat_tampering() TO postgres;
GRANT EXECUTE ON FUNCTION public.prevent_worker_stat_tampering() TO service_role;
ALTER FUNCTION public.protect_booking_immutable_fields() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.protect_booking_immutable_fields() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.protect_booking_immutable_fields() TO postgres;
GRANT EXECUTE ON FUNCTION public.protect_booking_immutable_fields() TO service_role;
ALTER FUNCTION public.protect_worker_initial_stats() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.protect_worker_initial_stats() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.protect_worker_initial_stats() TO postgres;
GRANT EXECUTE ON FUNCTION public.protect_worker_initial_stats() TO service_role;
ALTER FUNCTION public.protect_worker_sensitive_columns() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.protect_worker_sensitive_columns() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.protect_worker_sensitive_columns() TO postgres;
GRANT EXECUTE ON FUNCTION public.protect_worker_sensitive_columns() TO service_role;
ALTER FUNCTION public.quickcoins_redemption_value(p_coins integer) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.quickcoins_redemption_value(p_coins integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.quickcoins_redemption_value(p_coins integer) TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.quickcoins_redemption_value(p_coins integer) TO postgres;
GRANT EXECUTE ON FUNCTION public.quickcoins_redemption_value(p_coins integer) TO anon;
GRANT EXECUTE ON FUNCTION public.quickcoins_redemption_value(p_coins integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.quickcoins_redemption_value(p_coins integer) TO service_role;
ALTER FUNCTION public.record_quote_negotiation() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.record_quote_negotiation() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.record_quote_negotiation() TO postgres;
GRANT EXECUTE ON FUNCTION public.record_quote_negotiation() TO service_role;
ALTER FUNCTION public.reject_booking(p_booking_id text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.reject_booking(p_booking_id text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reject_booking(p_booking_id text) TO postgres;
GRANT EXECUTE ON FUNCTION public.reject_booking(p_booking_id text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reject_booking(p_booking_id text) TO service_role;
ALTER FUNCTION public.store_booking_private_otps() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.store_booking_private_otps() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.store_booking_private_otps() TO postgres;
GRANT EXECUTE ON FUNCTION public.store_booking_private_otps() TO service_role;
ALTER FUNCTION public.submit_quote(p_request_id uuid, p_amount integer) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.submit_quote(p_request_id uuid, p_amount integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.submit_quote(p_request_id uuid, p_amount integer) TO postgres;
GRANT EXECUTE ON FUNCTION public.submit_quote(p_request_id uuid, p_amount integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_quote(p_request_id uuid, p_amount integer) TO service_role;
ALTER FUNCTION public.verify_arrival_otp(p_booking_id text, p_entered_otp text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.verify_arrival_otp(p_booking_id text, p_entered_otp text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.verify_arrival_otp(p_booking_id text, p_entered_otp text) TO postgres;
GRANT EXECUTE ON FUNCTION public.verify_arrival_otp(p_booking_id text, p_entered_otp text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_arrival_otp(p_booking_id text, p_entered_otp text) TO service_role;
ALTER FUNCTION public.verify_arrival_otp_customer(p_booking_id text, p_entered_otp text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.verify_arrival_otp_customer(p_booking_id text, p_entered_otp text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.verify_arrival_otp_customer(p_booking_id text, p_entered_otp text) TO postgres;
GRANT EXECUTE ON FUNCTION public.verify_arrival_otp_customer(p_booking_id text, p_entered_otp text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_arrival_otp_customer(p_booking_id text, p_entered_otp text) TO service_role;
ALTER FUNCTION public.verify_completion_otp(p_booking_id text, p_entered_otp text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.verify_completion_otp(p_booking_id text, p_entered_otp text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.verify_completion_otp(p_booking_id text, p_entered_otp text) TO postgres;
GRANT EXECUTE ON FUNCTION public.verify_completion_otp(p_booking_id text, p_entered_otp text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_completion_otp(p_booking_id text, p_entered_otp text) TO service_role;
ALTER FUNCTION public.verify_completion_otp_customer(p_booking_id text, p_entered_otp text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.verify_completion_otp_customer(p_booking_id text, p_entered_otp text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.verify_completion_otp_customer(p_booking_id text, p_entered_otp text) TO postgres;
GRANT EXECUTE ON FUNCTION public.verify_completion_otp_customer(p_booking_id text, p_entered_otp text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_completion_otp_customer(p_booking_id text, p_entered_otp text) TO service_role;
ALTER FUNCTION public.withdraw_quote(p_quote_id uuid) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.withdraw_quote(p_quote_id uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.withdraw_quote(p_quote_id uuid) TO postgres;
GRANT EXECUTE ON FUNCTION public.withdraw_quote(p_quote_id uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.withdraw_quote(p_quote_id uuid) TO authenticated;
ALTER FUNCTION public.worker_can_see_request(p_category text, p_lat double precision, p_lng double precision) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.worker_can_see_request(p_category text, p_lat double precision, p_lng double precision) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.worker_can_see_request(p_category text, p_lat double precision, p_lng double precision) TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.worker_can_see_request(p_category text, p_lat double precision, p_lng double precision) TO postgres;
GRANT EXECUTE ON FUNCTION public.worker_can_see_request(p_category text, p_lat double precision, p_lng double precision) TO anon;
GRANT EXECUTE ON FUNCTION public.worker_can_see_request(p_category text, p_lat double precision, p_lng double precision) TO authenticated;
GRANT EXECUTE ON FUNCTION public.worker_can_see_request(p_category text, p_lat double precision, p_lng double precision) TO service_role;
ALTER FUNCTION public.worker_has_quoted(p_request_id uuid) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.worker_has_quoted(p_request_id uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.worker_has_quoted(p_request_id uuid) TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.worker_has_quoted(p_request_id uuid) TO postgres;
GRANT EXECUTE ON FUNCTION public.worker_has_quoted(p_request_id uuid) TO anon;
GRANT EXECUTE ON FUNCTION public.worker_has_quoted(p_request_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.worker_has_quoted(p_request_id uuid) TO service_role;
ALTER FUNCTION public.worker_matches_category(p_category text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.worker_matches_category(p_category text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.worker_matches_category(p_category text) TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.worker_matches_category(p_category text) TO postgres;
GRANT EXECUTE ON FUNCTION public.worker_matches_category(p_category text) TO anon;
GRANT EXECUTE ON FUNCTION public.worker_matches_category(p_category text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.worker_matches_category(p_category text) TO service_role;
ALTER FUNCTION public.worker_respond_quote(p_quote_id uuid, p_action text, p_expected_offer integer, p_new_amount integer) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.worker_respond_quote(p_quote_id uuid, p_action text, p_expected_offer integer, p_new_amount integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.worker_respond_quote(p_quote_id uuid, p_action text, p_expected_offer integer, p_new_amount integer) TO postgres;
GRANT EXECUTE ON FUNCTION public.worker_respond_quote(p_quote_id uuid, p_action text, p_expected_offer integer, p_new_amount integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.worker_respond_quote(p_quote_id uuid, p_action text, p_expected_offer integer, p_new_amount integer) TO service_role;
CREATE TRIGGER trg_enforce_booking_insert_integrity BEFORE INSERT ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.enforce_booking_insert_integrity();
CREATE TRIGGER trg_enforce_booking_insert_via_rpc BEFORE INSERT ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.enforce_booking_insert_via_rpc();
CREATE TRIGGER trg_enforce_booking_update_boundaries BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.enforce_booking_update_boundaries();
CREATE TRIGGER trg_prevent_past_scheduled_date BEFORE INSERT ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.prevent_past_scheduled_date();
CREATE TRIGGER trg_protect_booking_immutable_fields BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.protect_booking_immutable_fields();
CREATE TRIGGER trg_zz_store_booking_private_otps BEFORE INSERT ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.store_booking_private_otps();
CREATE TRIGGER trg_enforce_quote_price_limits BEFORE UPDATE ON public.quotes FOR EACH ROW EXECUTE FUNCTION public.enforce_quote_price_limits();
CREATE TRIGGER trg_record_quote_negotiation AFTER INSERT OR UPDATE ON public.quotes FOR EACH ROW EXECUTE FUNCTION public.record_quote_negotiation();
CREATE TRIGGER trg_review_streak AFTER INSERT ON public.reviews FOR EACH ROW EXECUTE FUNCTION public.handle_review_streak();
CREATE TRIGGER trg_prevent_past_scheduled_date_sr BEFORE INSERT ON public.service_requests FOR EACH ROW EXECUTE FUNCTION public.prevent_past_scheduled_date();
CREATE TRIGGER trg_prevent_direct_pass_tampering BEFORE UPDATE ON public.user_passes FOR EACH ROW EXECUTE FUNCTION public.prevent_direct_pass_tampering();
CREATE TRIGGER trg_prevent_admin_role_on_insert BEFORE INSERT ON public.users FOR EACH ROW EXECUTE FUNCTION public.prevent_admin_role_on_insert();
CREATE TRIGGER trg_prevent_cross_role_phone_users BEFORE INSERT OR UPDATE OF phone ON public.users FOR EACH ROW EXECUTE FUNCTION public.prevent_cross_role_phone_reuse();
CREATE TRIGGER trg_prevent_quickcoins_tampering BEFORE INSERT OR UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION public.prevent_quickcoins_tampering();
CREATE TRIGGER trg_prevent_role_self_escalation BEFORE UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION public.prevent_role_self_escalation();
CREATE TRIGGER trg_enforce_achievement_catalog BEFORE INSERT ON public.worker_achievements FOR EACH ROW EXECUTE FUNCTION public.enforce_achievement_catalog();
CREATE TRIGGER trg_prevent_cross_role_phone_workers BEFORE INSERT OR UPDATE OF phone ON public.workers FOR EACH ROW EXECUTE FUNCTION public.prevent_cross_role_phone_reuse();
CREATE TRIGGER trg_prevent_worker_stat_tampering BEFORE UPDATE ON public.workers FOR EACH ROW EXECUTE FUNCTION public.prevent_worker_stat_tampering();
CREATE TRIGGER trg_protect_worker_initial_stats BEFORE INSERT ON public.workers FOR EACH ROW EXECUTE FUNCTION public.protect_worker_initial_stats();
CREATE TRIGGER trg_protect_worker_sensitive_columns BEFORE INSERT OR UPDATE ON public.workers FOR EACH ROW EXECUTE FUNCTION public.protect_worker_sensitive_columns();
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
COMMIT;


-- ===== policies.sql =====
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


-- ===== storage.sql =====
-- ============================================================
-- storage.sql
-- Synchronized with live Supabase Storage configuration (2026-12-03).
-- Scope: bucket creation, bucket configuration, storage object policies only.
-- No tables, indexes, table RLS policies, functions, migrations, or seed data.
-- ============================================================

-- ------------------------------------------------------------
-- 1. Storage Buckets
-- ------------------------------------------------------------

-- Bucket: worker-photos (public, 10 MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('worker-photos', 'worker-photos', true, 10485760,
        ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Bucket: worker-documents (private, 10 MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('worker-documents', 'worker-documents', false, 10485760,
        ARRAY['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Bucket: booking-photos (public, 5 MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('booking-photos', 'booking-photos', true, 5242880,
        ARRAY['image/jpeg', 'image/png'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- ------------------------------------------------------------
-- 2. Storage Object Policies (storage.objects)
-- ------------------------------------------------------------

-- Bucket: worker-photos

drop policy if exists "allow_worker_photos_upload v5d3u8_1" on storage.objects;
create policy "allow_worker_photos_upload v5d3u8_1"
on storage.objects
for select
to public
using (bucket_id = 'worker-photos');

drop policy if exists "allow_worker_photos_upload v5d3u8_2" on storage.objects;
create policy "allow_worker_photos_upload v5d3u8_2"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'worker-photos');

drop policy if exists "allow_worker_photos_upload v5d3u8_0" on storage.objects;
create policy "allow_worker_photos_upload v5d3u8_0"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'worker-photos'
  AND owner_id = auth.uid()::text
)
with check (
  bucket_id = 'worker-photos'
  AND owner_id = auth.uid()::text
);

-- Bucket: worker-documents

drop policy if exists "public_upload_worker_docs" on storage.objects;
create policy "public_upload_worker_docs"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'worker-documents');

drop policy if exists "allow_worker_photos_upload 15rstgp_0" on storage.objects;
create policy "allow_worker_photos_upload 15rstgp_0"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'worker-documents'
  AND owner_id = auth.uid()::text
)
with check (
  bucket_id = 'worker-documents'
  AND owner_id = auth.uid()::text
);

drop policy if exists "allow_worker_photos_upload 15rstgp_1" on storage.objects;
create policy "allow_worker_photos_upload 15rstgp_1"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'worker-documents'
  AND (
    owner_id = auth.uid()::text
    OR is_admin()
  )
);

-- Phase 8 — admin.js: openAdminDocView() retrieves a document via
-- createSignedUrl(), which itself requires the caller to pass a SELECT
-- policy on storage.objects. "allow_worker_photos_upload 15rstgp_1"
-- above already covers this via its OR is_admin() branch for a caller
-- whose admins.is_active check resolves through is_admin() — this
-- second, admins-table-scoped policy was added independently during
-- Phase 8 and is functionally redundant with it, not a bug.
drop policy if exists "admins_can_select_worker_documents" on storage.objects;
create policy "admins_can_select_worker_documents"
on storage.objects
for select
to public
using (
  bucket_id = 'worker-documents'
  AND EXISTS (SELECT 1 FROM admins a WHERE a.email = auth.email() AND a.is_active = true)
);

-- Bucket: booking-photos

drop policy if exists "anyone_can_view_booking_photos" on storage.objects;
create policy "anyone_can_view_booking_photos"
on storage.objects
for select
to public
using (bucket_id = 'booking-photos');

drop policy if exists "workers_can_upload_booking_photos" on storage.objects;
create policy "workers_can_upload_booking_photos"
on storage.objects
for insert
to public
with check (
  bucket_id = 'booking-photos'
  AND auth.role() = 'authenticated'
);

-- ============================================================
-- Phase 17 — SQL synchronization (2026-12-03)
-- Buckets: 3
-- Storage object policies: 9
-- Policy definitions synchronized with live database exports.
-- Existing bucket visibility and upload permissions preserved.
-- Fresh-install execution validation pending.
-- ============================================================
