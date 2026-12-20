-- QuickFix B8 synchronized database snapshot
-- FRESH DISPOSABLE SUPABASE PROJECT ONLY
-- NEVER EXECUTE ON THE PRODUCTION DATABASE
BEGIN;
SET LOCAL search_path = public, extensions, pg_catalog;

-- SCHEMA

CREATE SEQUENCE public.admins_id_seq AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1 NO CYCLE;

CREATE SEQUENCE public.areas_id_seq AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1 NO CYCLE;

CREATE SEQUENCE public.campaigns_id_seq AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1 NO CYCLE;

CREATE SEQUENCE public.worker_achievements_id_seq AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1 NO CYCLE;

CREATE TABLE public.admins (
    id bigint DEFAULT nextval('admins_id_seq'::regclass) NOT NULL,
    auth_user_id uuid,
    email text NOT NULL,
    full_name text,
    role text DEFAULT 'admin'::text NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now()
);

CREATE TABLE public.app_settings (
    key text NOT NULL,
    value numeric NOT NULL,
    description text
);

CREATE TABLE public.areas (
    id bigint DEFAULT nextval('areas_id_seq'::regclass) NOT NULL,
    name text NOT NULL,
    lat double precision NOT NULL,
    lng double precision NOT NULL
);

CREATE TABLE public.booking_otp_attempts (
    booking_id text NOT NULL,
    otp_type text NOT NULL,
    attempts integer DEFAULT 0 NOT NULL,
    window_started_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.booking_private_otps (
    booking_id text NOT NULL,
    arrival_otp text,
    completion_otp text
);

CREATE TABLE public.bookings (
    id text NOT NULL,
    user_id uuid,
    worker_id uuid,
    worker_role text,
    worker_emoji text,
    service text,
    date text,
    "time" text,
    address text,
    notes text,
    price integer,
    base_price integer,
    payment_method text,
    status text DEFAULT 'Confirmed'::text,
    w_status text DEFAULT 'available'::text,
    arrival_otp text,
    completion_otp text,
    is_emergency boolean DEFAULT false,
    is_advance boolean DEFAULT false,
    worker_name text,
    worker_phone text,
    worker_dist double precision,
    worker_earning integer,
    rated boolean DEFAULT false,
    review_rating integer,
    review_comment text,
    created_at timestamp with time zone DEFAULT now(),
    completed_at timestamp with time zone,
    hidden_by_user boolean DEFAULT false,
    accepted_at timestamp with time zone,
    on_way_at timestamp with time zone,
    arrived_at timestamp with time zone,
    started_at timestamp with time zone,
    reviewed_at timestamp with time zone,
    worker_live_lat double precision,
    worker_live_lng double precision,
    worker_last_seen timestamp with time zone,
    area_id bigint,
    customer_lat double precision,
    customer_lng double precision,
    is_no_show boolean DEFAULT false NOT NULL,
    scheduled_date date NOT NULL,
    scheduled_time time without time zone,
    pass_used boolean DEFAULT false,
    priority_booking boolean DEFAULT false,
    pass_id bigint,
    route_distance_km double precision,
    eta_minutes integer,
    address_verified boolean DEFAULT false,
    quickcoins_awarded boolean DEFAULT false NOT NULL,
    pass_visit_consumed boolean DEFAULT false NOT NULL,
    pass_consumed boolean DEFAULT false NOT NULL,
    coins_redeemed integer DEFAULT 0 NOT NULL,
    discount_amount integer DEFAULT 0 NOT NULL,
    milestone_discount integer DEFAULT 0 NOT NULL,
    arrival_photo_url text,
    completion_photo_url text,
    recurrence text,
    recurrence_parent_id text,
    quantity integer DEFAULT 1 NOT NULL,
    job_size text DEFAULT 'standard'::text NOT NULL,
    quickcoins_reward_amount integer,
    quickcoins_notified_at timestamp with time zone,
    preference_fee integer DEFAULT 0 NOT NULL
);

CREATE TABLE public.campaigns (
    id bigint DEFAULT nextval('campaigns_id_seq'::regclass) NOT NULL,
    title text NOT NULL,
    service text NOT NULL,
    description text,
    price numeric(10,2) NOT NULL,
    number_of_visits integer DEFAULT 1 NOT NULL,
    validity_days integer NOT NULL,
    emergency_included boolean DEFAULT false NOT NULL,
    priority_booking boolean DEFAULT false NOT NULL,
    offer_start_date timestamp without time zone NOT NULL,
    offer_end_date timestamp without time zone NOT NULL,
    priority integer DEFAULT 1 NOT NULL,
    status text DEFAULT 'active'::text NOT NULL,
    created_at timestamp without time zone DEFAULT now(),
    purchase_method text DEFAULT 'gpay'::text NOT NULL,
    coin_price integer DEFAULT 0 NOT NULL
);

CREATE TABLE public.disputes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    booking_id text NOT NULL,
    user_id uuid NOT NULL,
    worker_id uuid,
    reason text NOT NULL,
    description text,
    status text DEFAULT 'open'::text NOT NULL,
    admin_note text,
    resolved_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.emergency_activity_logs (
    id bigint GENERATED ALWAYS AS IDENTITY (SEQUENCE NAME public.emergency_activity_logs_id_seq INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1 NO CYCLE) NOT NULL,
    shift_id uuid NOT NULL,
    event_type text NOT NULL,
    event_source text NOT NULL,
    event_time timestamp with time zone DEFAULT now() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.emergency_disciplinary_records (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    shift_id uuid NOT NULL,
    worker_id uuid NOT NULL,
    reviewed_by uuid NOT NULL,
    decision text NOT NULL,
    review_reason text NOT NULL,
    unavailable_seconds integer NOT NULL,
    violation_number integer,
    action_taken text NOT NULL,
    ban_id uuid,
    reviewed_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.emergency_reinstatement_history (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    worker_id uuid NOT NULL,
    reinstated_by uuid NOT NULL,
    reason text NOT NULL,
    reinstated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.emergency_shift_history (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    worker_id uuid NOT NULL,
    shift_start timestamp with time zone NOT NULL,
    shift_end timestamp with time zone NOT NULL,
    available_seconds integer,
    unavailable_seconds integer,
    availability_percentage numeric(5,2),
    potential_violation boolean,
    status text DEFAULT 'active'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    finalized_at timestamp with time zone,
    tracking_started_at timestamp with time zone,
    tracking_complete boolean DEFAULT false NOT NULL,
    exclusion_reason text,
    last_reachability_status text,
    last_reachability_checked_at timestamp with time zone
);

CREATE TABLE public.quote_negotiation_history (
    id bigint GENERATED ALWAYS AS IDENTITY (SEQUENCE NAME public.quote_negotiation_history_id_seq INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1 NO CYCLE) NOT NULL,
    quote_id uuid NOT NULL,
    sender_role text NOT NULL,
    sender_id uuid,
    action text NOT NULL,
    amount integer,
    round integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.quotes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    request_id uuid NOT NULL,
    worker_id uuid NOT NULL,
    amount integer NOT NULL,
    customer_offer integer,
    agreed_amount integer,
    status text DEFAULT 'quoted'::text NOT NULL,
    round integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.request_translations (
    request_id uuid NOT NULL,
    lang text NOT NULL,
    translated_text text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    translation_version integer DEFAULT 1 NOT NULL
);

CREATE TABLE public.reviews (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    booking_id text,
    user_id uuid,
    worker_id uuid,
    rating integer,
    comment text,
    created_at timestamp with time zone DEFAULT now(),
    tags text[] DEFAULT '{}'::text[]
);

CREATE TABLE public.service_catalog (
    id bigint GENERATED ALWAYS AS IDENTITY (SEQUENCE NAME public.service_catalog_id_seq INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1 NO CYCLE) NOT NULL,
    skill text NOT NULL,
    service_name text NOT NULL,
    base_price integer NOT NULL,
    extra_unit_price integer DEFAULT 0 NOT NULL,
    max_qty integer DEFAULT 1 NOT NULL,
    active boolean DEFAULT true NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    allow_sizes boolean DEFAULT true NOT NULL,
    std_desc text,
    small_desc text,
    large_desc text
);

CREATE TABLE public.service_catalog_old_backup (
    skill text NOT NULL,
    service_name text NOT NULL,
    base_price integer NOT NULL
);

CREATE TABLE public.service_requests (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    category text NOT NULL,
    description_original text NOT NULL,
    description_lang text DEFAULT 'und'::text NOT NULL,
    address text,
    area_id bigint,
    customer_lat double precision,
    customer_lng double precision,
    scheduled_date date NOT NULL,
    scheduled_time time without time zone,
    is_emergency boolean DEFAULT false NOT NULL,
    status text DEFAULT 'open'::text NOT NULL,
    accepted_quote_id uuid,
    booking_id text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone DEFAULT (now() + '24:00:00'::interval) NOT NULL,
    payment_method text,
    recurrence text,
    recurrence_parent_id text,
    preferred_worker_id uuid,
    preference_fee integer DEFAULT 0 NOT NULL
);

CREATE TABLE public.user_passes (
    id bigint GENERATED ALWAYS AS IDENTITY (SEQUENCE NAME public.user_passes_id_seq INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1 NO CYCLE) NOT NULL,
    user_id uuid NOT NULL,
    campaign_id bigint NOT NULL,
    purchase_date timestamp with time zone DEFAULT now() NOT NULL,
    expiry_date timestamp with time zone NOT NULL,
    visits_remaining integer NOT NULL,
    total_visits integer NOT NULL,
    emergency_included boolean DEFAULT false NOT NULL,
    priority_booking boolean DEFAULT false NOT NULL,
    status text DEFAULT 'active'::text NOT NULL
);

CREATE TABLE public.users (
    id uuid NOT NULL,
    email text NOT NULL,
    name text,
    phone text,
    role text DEFAULT 'user'::text,
    created_at timestamp with time zone DEFAULT now(),
    saved_address text,
    quickcoins_balance integer DEFAULT 0 NOT NULL,
    quickcoins_earned integer DEFAULT 0 NOT NULL,
    quickcoins_redeemed integer DEFAULT 0 NOT NULL,
    total_completed_bookings integer DEFAULT 0 NOT NULL,
    saved_area_id bigint,
    saved_lat double precision,
    saved_lng double precision,
    preferred_language text DEFAULT 'en'::text NOT NULL
);

CREATE TABLE public.worker_achievements (
    id bigint DEFAULT nextval('worker_achievements_id_seq'::regclass) NOT NULL,
    worker_id uuid NOT NULL,
    achievement_id text NOT NULL,
    unlocked_at timestamp with time zone DEFAULT now() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    category text NOT NULL,
    name text NOT NULL,
    description text NOT NULL
);

CREATE TABLE public.worker_bans (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    worker_id uuid NOT NULL,
    duration_label text NOT NULL,
    banned_at timestamp with time zone DEFAULT now() NOT NULL,
    banned_until timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.worker_bonuses (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    worker_id uuid NOT NULL,
    amount numeric NOT NULL,
    streak_at_award integer NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.workers (
    id uuid NOT NULL,
    name text,
    phone text,
    skill text,
    radius integer DEFAULT 10,
    exp text,
    price integer,
    bio text,
    lat double precision,
    lng double precision,
    is_available boolean DEFAULT false,
    rating double precision DEFAULT 0,
    total_jobs integer DEFAULT 0,
    emergency_available boolean DEFAULT false,
    area text,
    accepted_jobs integer DEFAULT 0,
    completed_jobs integer DEFAULT 0,
    cancelled_jobs integer DEFAULT 0,
    no_show_count integer DEFAULT 0,
    reliability_score numeric DEFAULT 0,
    completion_rate numeric DEFAULT 100,
    activity_score numeric DEFAULT 100,
    worker_score numeric DEFAULT 100,
    document_url text,
    document_name text,
    unlocked_achievements jsonb DEFAULT '[]'::jsonb,
    profile_photo_url text,
    banned_until timestamp with time zone,
    ban_count integer DEFAULT 0 NOT NULL,
    last_ban_duration_label text,
    positive_streak integer DEFAULT 0 NOT NULL,
    bonus_balance numeric DEFAULT 0 NOT NULL,
    verification_status text DEFAULT 'pending'::text NOT NULL,
    preferred_language text DEFAULT 'en'::text NOT NULL,
    current_lat double precision,
    current_lng double precision,
    location_updated_at timestamp with time zone,
    emergency_online boolean DEFAULT false NOT NULL,
    availability_shift_start timestamp with time zone,
    emergency_revoked boolean DEFAULT false NOT NULL,
    emergency_disciplinary_banned_until timestamp with time zone
);

ALTER TABLE public.admins OWNER TO postgres;
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admins NO FORCE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.admins FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.app_settings OWNER TO postgres;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings NO FORCE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.app_settings FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.areas OWNER TO postgres;
ALTER TABLE public.areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.areas NO FORCE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.areas FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.booking_otp_attempts OWNER TO postgres;
ALTER TABLE public.booking_otp_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_otp_attempts NO FORCE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.booking_otp_attempts FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.booking_private_otps OWNER TO postgres;
ALTER TABLE public.booking_private_otps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_private_otps NO FORCE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.booking_private_otps FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.bookings OWNER TO postgres;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings NO FORCE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.bookings FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.campaigns OWNER TO postgres;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns NO FORCE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.campaigns FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.disputes OWNER TO postgres;
ALTER TABLE public.disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.disputes NO FORCE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.disputes FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.emergency_activity_logs OWNER TO postgres;
ALTER TABLE public.emergency_activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_activity_logs NO FORCE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.emergency_activity_logs FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.emergency_disciplinary_records OWNER TO postgres;
ALTER TABLE public.emergency_disciplinary_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_disciplinary_records NO FORCE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.emergency_disciplinary_records FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.emergency_reinstatement_history OWNER TO postgres;
ALTER TABLE public.emergency_reinstatement_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_reinstatement_history NO FORCE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.emergency_reinstatement_history FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.emergency_shift_history OWNER TO postgres;
ALTER TABLE public.emergency_shift_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_shift_history NO FORCE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.emergency_shift_history FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.quote_negotiation_history OWNER TO postgres;
ALTER TABLE public.quote_negotiation_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quote_negotiation_history NO FORCE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.quote_negotiation_history FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.quotes OWNER TO postgres;
ALTER TABLE public.quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotes NO FORCE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.quotes FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.request_translations OWNER TO postgres;
ALTER TABLE public.request_translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.request_translations NO FORCE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.request_translations FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.reviews OWNER TO postgres;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews NO FORCE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.reviews FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.service_catalog OWNER TO postgres;
ALTER TABLE public.service_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_catalog NO FORCE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.service_catalog FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.service_catalog_old_backup OWNER TO postgres;
ALTER TABLE public.service_catalog_old_backup ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_catalog_old_backup NO FORCE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.service_catalog_old_backup FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.service_requests OWNER TO postgres;
ALTER TABLE public.service_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_requests NO FORCE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.service_requests FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.user_passes OWNER TO postgres;
ALTER TABLE public.user_passes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_passes NO FORCE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.user_passes FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.users OWNER TO postgres;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users NO FORCE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.users FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.worker_achievements OWNER TO postgres;
ALTER TABLE public.worker_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.worker_achievements NO FORCE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.worker_achievements FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.worker_bans OWNER TO postgres;
ALTER TABLE public.worker_bans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.worker_bans NO FORCE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.worker_bans FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.worker_bonuses OWNER TO postgres;
ALTER TABLE public.worker_bonuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.worker_bonuses NO FORCE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.worker_bonuses FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.workers OWNER TO postgres;
ALTER TABLE public.workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workers NO FORCE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.workers FROM PUBLIC, anon, authenticated, service_role;

ALTER SEQUENCE public.admins_id_seq OWNED BY public.admins.id;

ALTER SEQUENCE public.areas_id_seq OWNED BY public.areas.id;

ALTER SEQUENCE public.campaigns_id_seq OWNED BY public.campaigns.id;

ALTER SEQUENCE public.worker_achievements_id_seq OWNED BY public.worker_achievements.id;

REVOKE ALL PRIVILEGES ON SEQUENCE public.admins_id_seq FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON SEQUENCE public.areas_id_seq FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON SEQUENCE public.campaigns_id_seq FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON SEQUENCE public.emergency_activity_logs_id_seq FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON SEQUENCE public.quote_negotiation_history_id_seq FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON SEQUENCE public.service_catalog_id_seq FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON SEQUENCE public.user_passes_id_seq FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON SEQUENCE public.worker_achievements_id_seq FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.admins ADD CONSTRAINT admins_auth_user_id_key UNIQUE (auth_user_id);

ALTER TABLE public.admins ADD CONSTRAINT admins_email_key UNIQUE (email);

ALTER TABLE public.admins ADD CONSTRAINT admins_pkey PRIMARY KEY (id);

ALTER TABLE public.app_settings ADD CONSTRAINT app_settings_pkey PRIMARY KEY (key);

ALTER TABLE public.areas ADD CONSTRAINT areas_lat_check CHECK (((lat >= ('-90'::integer)::double precision) AND (lat <= (90)::double precision)));

ALTER TABLE public.areas ADD CONSTRAINT areas_lng_check CHECK (((lng >= ('-180'::integer)::double precision) AND (lng <= (180)::double precision)));

ALTER TABLE public.areas ADD CONSTRAINT areas_name_key UNIQUE (name);

ALTER TABLE public.areas ADD CONSTRAINT areas_pkey PRIMARY KEY (id);

ALTER TABLE public.booking_otp_attempts ADD CONSTRAINT booking_otp_attempts_attempts_check CHECK ((attempts >= 0));

ALTER TABLE public.booking_otp_attempts ADD CONSTRAINT booking_otp_attempts_otp_type_check CHECK ((otp_type = ANY (ARRAY['arrival'::text, 'completion'::text])));

ALTER TABLE public.booking_otp_attempts ADD CONSTRAINT booking_otp_attempts_pkey PRIMARY KEY (booking_id, otp_type);

ALTER TABLE public.booking_private_otps ADD CONSTRAINT booking_private_otps_pkey PRIMARY KEY (booking_id);

ALTER TABLE public.bookings ADD CONSTRAINT booking_public_otps_must_be_null CHECK (((arrival_otp IS NULL) AND (completion_otp IS NULL)));

ALTER TABLE public.bookings ADD CONSTRAINT bookings_base_price_check CHECK (((base_price IS NULL) OR (base_price >= 0)));

ALTER TABLE public.bookings ADD CONSTRAINT bookings_customer_lat_check CHECK (((customer_lat IS NULL) OR ((customer_lat >= ('-90'::integer)::double precision) AND (customer_lat <= (90)::double precision))));

ALTER TABLE public.bookings ADD CONSTRAINT bookings_customer_lng_check CHECK (((customer_lng IS NULL) OR ((customer_lng >= ('-180'::integer)::double precision) AND (customer_lng <= (180)::double precision))));

ALTER TABLE public.bookings ADD CONSTRAINT bookings_eta_minutes_check CHECK (((eta_minutes IS NULL) OR (eta_minutes >= 0)));

ALTER TABLE public.bookings ADD CONSTRAINT bookings_job_size_check CHECK ((job_size = ANY (ARRAY['small'::text, 'standard'::text, 'large'::text])));

ALTER TABLE public.bookings ADD CONSTRAINT bookings_pkey PRIMARY KEY (id);

ALTER TABLE public.bookings ADD CONSTRAINT bookings_price_check CHECK (((price IS NULL) OR (price >= 0)));

ALTER TABLE public.bookings ADD CONSTRAINT bookings_quantity_check CHECK (((quantity >= 1) AND (quantity <= 20)));

ALTER TABLE public.bookings ADD CONSTRAINT bookings_quickcoins_reward_amount_check CHECK (((quickcoins_reward_amount IS NULL) OR ((quickcoins_reward_amount >= 5) AND (quickcoins_reward_amount <= 200))));

ALTER TABLE public.bookings ADD CONSTRAINT bookings_review_rating_check CHECK (((review_rating IS NULL) OR ((review_rating >= 1) AND (review_rating <= 5))));

ALTER TABLE public.bookings ADD CONSTRAINT bookings_route_distance_km_check CHECK (((route_distance_km IS NULL) OR (route_distance_km >= (0)::double precision)));

ALTER TABLE public.bookings ADD CONSTRAINT bookings_status_check CHECK ((status = ANY (ARRAY['Pending'::text, 'Scheduled'::text, 'Confirmed'::text, 'Accepted'::text, 'Worker on Way'::text, 'Arrived'::text, 'Completed'::text, 'Cancelled'::text, 'Rejected'::text])));

ALTER TABLE public.bookings ADD CONSTRAINT bookings_worker_dist_check CHECK (((worker_dist IS NULL) OR (worker_dist >= (0)::double precision)));

ALTER TABLE public.bookings ADD CONSTRAINT bookings_worker_earning_check CHECK (((worker_earning IS NULL) OR (worker_earning >= 0)));

ALTER TABLE public.campaigns ADD CONSTRAINT campaigns_date_order_check CHECK ((offer_end_date > offer_start_date));

ALTER TABLE public.campaigns ADD CONSTRAINT campaigns_pkey PRIMARY KEY (id);

ALTER TABLE public.campaigns ADD CONSTRAINT campaigns_price_check CHECK ((price >= (0)::numeric));

ALTER TABLE public.campaigns ADD CONSTRAINT campaigns_purchase_method_check CHECK ((purchase_method = ANY (ARRAY['gpay'::text, 'coins'::text])));

ALTER TABLE public.campaigns ADD CONSTRAINT campaigns_status_check CHECK ((status = ANY (ARRAY['active'::text, 'inactive'::text])));

ALTER TABLE public.campaigns ADD CONSTRAINT campaigns_validity_check CHECK ((validity_days >= 1));

ALTER TABLE public.campaigns ADD CONSTRAINT campaigns_visits_check CHECK ((number_of_visits >= 1));

ALTER TABLE public.disputes ADD CONSTRAINT disputes_pkey PRIMARY KEY (id);

ALTER TABLE public.emergency_activity_logs ADD CONSTRAINT emergency_activity_logs_event_source_check CHECK ((event_source = ANY (ARRAY['system'::text, 'worker'::text, 'auth'::text, 'connectivity'::text])));

ALTER TABLE public.emergency_activity_logs ADD CONSTRAINT emergency_activity_logs_event_type_check CHECK ((event_type = ANY (ARRAY['shift_started'::text, 'shift_ended'::text, 'automatic_on'::text, 'automatic_off'::text, 'manual_on'::text, 'manual_off'::text, 'login'::text, 'logout'::text, 'connection_lost'::text, 'connection_restored'::text, 'gps_unreachable'::text, 'gps_reachable'::text])));

ALTER TABLE public.emergency_activity_logs ADD CONSTRAINT emergency_activity_logs_pkey PRIMARY KEY (id);

ALTER TABLE public.emergency_disciplinary_records ADD CONSTRAINT emergency_disciplinary_action_check CHECK ((((decision = 'dismissed'::text) AND (violation_number IS NULL) AND (action_taken = 'none'::text) AND (ban_id IS NULL)) OR ((decision = 'confirmed'::text) AND (violation_number IS NOT NULL) AND (((violation_number = 1) AND (action_taken = 'warning'::text) AND (ban_id IS NULL)) OR ((violation_number = 2) AND (action_taken = 'ban_12h'::text) AND (ban_id IS NOT NULL)) OR ((violation_number = 3) AND (action_taken = 'ban_72h_final_warning'::text) AND (ban_id IS NOT NULL)) OR ((violation_number = 4) AND (action_taken = 'emergency_revoked'::text) AND (ban_id IS NULL))))));

ALTER TABLE public.emergency_disciplinary_records ADD CONSTRAINT emergency_disciplinary_records_action_taken_check CHECK ((action_taken = ANY (ARRAY['none'::text, 'warning'::text, 'ban_12h'::text, 'ban_72h_final_warning'::text, 'emergency_revoked'::text])));

ALTER TABLE public.emergency_disciplinary_records ADD CONSTRAINT emergency_disciplinary_records_decision_check CHECK ((decision = ANY (ARRAY['confirmed'::text, 'dismissed'::text])));

ALTER TABLE public.emergency_disciplinary_records ADD CONSTRAINT emergency_disciplinary_records_pkey PRIMARY KEY (id);

ALTER TABLE public.emergency_disciplinary_records ADD CONSTRAINT emergency_disciplinary_records_review_reason_check CHECK ((length(TRIM(BOTH FROM review_reason)) > 0));

ALTER TABLE public.emergency_disciplinary_records ADD CONSTRAINT emergency_disciplinary_records_shift_id_key UNIQUE (shift_id);

ALTER TABLE public.emergency_disciplinary_records ADD CONSTRAINT emergency_disciplinary_records_unavailable_seconds_check CHECK (((unavailable_seconds > 21600) AND (unavailable_seconds <= 43200)));

ALTER TABLE public.emergency_disciplinary_records ADD CONSTRAINT emergency_disciplinary_records_violation_number_check CHECK (((violation_number >= 1) AND (violation_number <= 4)));

ALTER TABLE public.emergency_reinstatement_history ADD CONSTRAINT emergency_reinstatement_history_pkey PRIMARY KEY (id);

ALTER TABLE public.emergency_reinstatement_history ADD CONSTRAINT emergency_reinstatement_reason_check CHECK (((char_length(btrim(reason)) >= 1) AND (char_length(btrim(reason)) <= 1000)));

ALTER TABLE public.emergency_shift_history ADD CONSTRAINT emergency_shift_history_availability_percentage_check CHECK (((availability_percentage >= (0)::numeric) AND (availability_percentage <= (100)::numeric)));

ALTER TABLE public.emergency_shift_history ADD CONSTRAINT emergency_shift_history_available_seconds_check CHECK (((available_seconds >= 0) AND (available_seconds <= 43200)));

ALTER TABLE public.emergency_shift_history ADD CONSTRAINT emergency_shift_history_check CHECK ((shift_end = (shift_start + '12:00:00'::interval)));

ALTER TABLE public.emergency_shift_history ADD CONSTRAINT emergency_shift_history_last_reachability_status_check CHECK ((last_reachability_status = ANY (ARRAY['reachable'::text, 'unreachable'::text])));

ALTER TABLE public.emergency_shift_history ADD CONSTRAINT emergency_shift_history_pkey PRIMARY KEY (id);

ALTER TABLE public.emergency_shift_history ADD CONSTRAINT emergency_shift_history_status_check CHECK ((status = ANY (ARRAY['active'::text, 'completed'::text, 'excluded'::text])));

ALTER TABLE public.emergency_shift_history ADD CONSTRAINT emergency_shift_history_unavailable_seconds_check CHECK (((unavailable_seconds >= 0) AND (unavailable_seconds <= 43200)));

ALTER TABLE public.emergency_shift_history ADD CONSTRAINT emergency_shift_history_worker_id_shift_start_key UNIQUE (worker_id, shift_start);

ALTER TABLE public.quote_negotiation_history ADD CONSTRAINT negotiation_sender_check CHECK ((((sender_role = 'system'::text) AND (sender_id IS NULL)) OR ((sender_role = ANY (ARRAY['customer'::text, 'worker'::text])) AND (sender_id IS NOT NULL))));

ALTER TABLE public.quote_negotiation_history ADD CONSTRAINT quote_negotiation_history_action_check CHECK ((action = ANY (ARRAY['initial_quote'::text, 'updated_quote'::text, 'counter_offer'::text, 'revised_quote'::text, 'offer_accepted'::text, 'offer_declined'::text, 'quote_withdrawn'::text, 'request_cancelled'::text, 'booking_confirmed'::text])));

ALTER TABLE public.quote_negotiation_history ADD CONSTRAINT quote_negotiation_history_amount_check CHECK (((amount IS NULL) OR (amount > 0)));

ALTER TABLE public.quote_negotiation_history ADD CONSTRAINT quote_negotiation_history_pkey PRIMARY KEY (id);

ALTER TABLE public.quote_negotiation_history ADD CONSTRAINT quote_negotiation_history_round_check CHECK (((round >= 0) AND (round <= 3)));

ALTER TABLE public.quote_negotiation_history ADD CONSTRAINT quote_negotiation_history_sender_role_check CHECK ((sender_role = ANY (ARRAY['customer'::text, 'worker'::text, 'system'::text])));

ALTER TABLE public.quotes ADD CONSTRAINT quotes_agreed_check CHECK (((agreed_amount IS NULL) OR (agreed_amount > 0)));

ALTER TABLE public.quotes ADD CONSTRAINT quotes_amount_check CHECK ((amount > 0));

ALTER TABLE public.quotes ADD CONSTRAINT quotes_offer_check CHECK (((customer_offer IS NULL) OR (customer_offer > 0)));

ALTER TABLE public.quotes ADD CONSTRAINT quotes_one_per_worker UNIQUE (request_id, worker_id);

ALTER TABLE public.quotes ADD CONSTRAINT quotes_pkey PRIMARY KEY (id);

ALTER TABLE public.quotes ADD CONSTRAINT quotes_round_check CHECK (((round >= 0) AND (round <= 3)));

ALTER TABLE public.quotes ADD CONSTRAINT quotes_status_check CHECK ((status = ANY (ARRAY['quoted'::text, 'countered'::text, 'agreed'::text, 'accepted'::text, 'declined'::text, 'withdrawn'::text])));

ALTER TABLE public.request_translations ADD CONSTRAINT request_translations_pkey PRIMARY KEY (request_id, lang);

ALTER TABLE public.reviews ADD CONSTRAINT reviews_booking_id_key UNIQUE (booking_id);

ALTER TABLE public.reviews ADD CONSTRAINT reviews_pkey PRIMARY KEY (id);

ALTER TABLE public.reviews ADD CONSTRAINT reviews_rating_check CHECK (((rating >= 1) AND (rating <= 5)));

ALTER TABLE public.service_catalog ADD CONSTRAINT service_catalog_base_price_check CHECK ((base_price >= 0));

ALTER TABLE public.service_catalog ADD CONSTRAINT service_catalog_extra_unit_price_check CHECK ((extra_unit_price >= 0));

ALTER TABLE public.service_catalog ADD CONSTRAINT service_catalog_max_qty_check CHECK ((max_qty >= 1));

ALTER TABLE public.service_catalog ADD CONSTRAINT service_catalog_v2_pkey PRIMARY KEY (id);

ALTER TABLE public.service_catalog ADD CONSTRAINT service_catalog_v2_uniq UNIQUE (skill, service_name);

ALTER TABLE public.service_catalog_old_backup ADD CONSTRAINT service_catalog_pkey PRIMARY KEY (skill, service_name);

ALTER TABLE public.service_requests ADD CONSTRAINT service_requests_desc_len_check CHECK (((char_length(description_original) >= 5) AND (char_length(description_original) <= 1000)));

ALTER TABLE public.service_requests ADD CONSTRAINT service_requests_lat_check CHECK (((customer_lat IS NULL) OR ((customer_lat >= ('-90'::integer)::double precision) AND (customer_lat <= (90)::double precision))));

ALTER TABLE public.service_requests ADD CONSTRAINT service_requests_lng_check CHECK (((customer_lng IS NULL) OR ((customer_lng >= ('-180'::integer)::double precision) AND (customer_lng <= (180)::double precision))));

ALTER TABLE public.service_requests ADD CONSTRAINT service_requests_pkey PRIMARY KEY (id);

ALTER TABLE public.service_requests ADD CONSTRAINT service_requests_recurrence_valid CHECK (((recurrence IS NULL) OR ((recurrence = ANY (ARRAY['weekly'::text, 'monthly'::text])) AND (is_emergency IS NOT TRUE))));

ALTER TABLE public.service_requests ADD CONSTRAINT service_requests_status_check CHECK ((status = ANY (ARRAY['open'::text, 'booked'::text, 'cancelled'::text, 'expired'::text])));

ALTER TABLE public.user_passes ADD CONSTRAINT user_passes_expiry_check CHECK ((expiry_date > purchase_date));

ALTER TABLE public.user_passes ADD CONSTRAINT user_passes_pkey PRIMARY KEY (id);

ALTER TABLE public.user_passes ADD CONSTRAINT user_passes_total_visits_check CHECK ((total_visits >= 1));

ALTER TABLE public.user_passes ADD CONSTRAINT user_passes_visits_remaining_check CHECK ((visits_remaining >= 0));

ALTER TABLE public.users ADD CONSTRAINT users_email_key UNIQUE (email);

ALTER TABLE public.users ADD CONSTRAINT users_pkey PRIMARY KEY (id);

ALTER TABLE public.users ADD CONSTRAINT users_preferred_language_check CHECK ((preferred_language = ANY (ARRAY['en'::text, 'hinglish'::text])));

ALTER TABLE public.users ADD CONSTRAINT users_quickcoins_balance_check CHECK ((quickcoins_balance >= 0));

ALTER TABLE public.users ADD CONSTRAINT users_quickcoins_earned_check CHECK ((quickcoins_earned >= 0));

ALTER TABLE public.users ADD CONSTRAINT users_quickcoins_redeemed_check CHECK ((quickcoins_redeemed >= 0));

ALTER TABLE public.users ADD CONSTRAINT users_role_check CHECK (role IS NOT NULL AND role = 'user');

ALTER TABLE public.users ADD CONSTRAINT users_saved_lat_check CHECK (((saved_lat IS NULL) OR ((saved_lat >= ('-90'::integer)::double precision) AND (saved_lat <= (90)::double precision))));

ALTER TABLE public.users ADD CONSTRAINT users_saved_lng_check CHECK (((saved_lng IS NULL) OR ((saved_lng >= ('-180'::integer)::double precision) AND (saved_lng <= (180)::double precision))));

ALTER TABLE public.worker_achievements ADD CONSTRAINT worker_achievements_achievement_id_check CHECK ((achievement_id = ANY (ARRAY['job-1'::text, 'job-10'::text, 'job-25'::text, 'job-50'::text, 'job-100'::text, 'rate-5first'::text, 'rate-45'::text, 'rate-48'::text, 'rate-50'::text, 'rel-90'::text, 'rel-95'::text, 'rel-100'::text, 'act-25'::text, 'act-50'::text, 'act-75'::text, 'wsc-40'::text, 'wsc-60'::text, 'wsc-80'::text, 'wsc-95'::text])));

ALTER TABLE public.worker_achievements ADD CONSTRAINT worker_achievements_pkey PRIMARY KEY (id);

ALTER TABLE public.worker_achievements ADD CONSTRAINT worker_achievements_worker_id_achievement_id_key UNIQUE (worker_id, achievement_id);

ALTER TABLE public.worker_bans ADD CONSTRAINT worker_bans_pkey PRIMARY KEY (id);

ALTER TABLE public.worker_bonuses ADD CONSTRAINT worker_bonuses_pkey PRIMARY KEY (id);

ALTER TABLE public.workers ADD CONSTRAINT workers_current_lat_check CHECK (((current_lat >= ('-90'::integer)::double precision) AND (current_lat <= (90)::double precision)));

ALTER TABLE public.workers ADD CONSTRAINT workers_current_lng_check CHECK (((current_lng >= ('-180'::integer)::double precision) AND (current_lng <= (180)::double precision)));

ALTER TABLE public.workers ADD CONSTRAINT workers_current_location_complete_check CHECK ((((current_lat IS NULL) AND (current_lng IS NULL) AND (location_updated_at IS NULL)) OR ((current_lat IS NOT NULL) AND (current_lng IS NOT NULL) AND (location_updated_at IS NOT NULL))));

ALTER TABLE public.workers ADD CONSTRAINT workers_emergency_revocation_check CHECK (((emergency_revoked IS FALSE) OR ((emergency_available IS FALSE) AND (emergency_online IS FALSE))));

ALTER TABLE public.workers ADD CONSTRAINT workers_lat_check CHECK (((lat IS NULL) OR ((lat >= ('-90'::integer)::double precision) AND (lat <= (90)::double precision))));

ALTER TABLE public.workers ADD CONSTRAINT workers_lng_check CHECK (((lng IS NULL) OR ((lng >= ('-180'::integer)::double precision) AND (lng <= (180)::double precision))));

ALTER TABLE public.workers ADD CONSTRAINT workers_pkey PRIMARY KEY (id);

ALTER TABLE public.workers ADD CONSTRAINT workers_preferred_language_check CHECK ((preferred_language = ANY (ARRAY['en'::text, 'hinglish'::text])));

ALTER TABLE public.workers ADD CONSTRAINT workers_price_check CHECK (((price IS NULL) OR (price >= 0)));

ALTER TABLE public.workers ADD CONSTRAINT workers_radius_check CHECK (((radius IS NULL) OR ((radius >= 1) AND (radius <= 100))));

ALTER TABLE public.workers ADD CONSTRAINT workers_rating_check CHECK (((rating IS NULL) OR ((rating >= (0)::double precision) AND (rating <= (5)::double precision))));

ALTER TABLE public.admins ADD CONSTRAINT admins_auth_user_id_fkey FOREIGN KEY (auth_user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.booking_otp_attempts ADD CONSTRAINT booking_otp_attempts_booking_id_fkey FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE;

ALTER TABLE public.booking_private_otps ADD CONSTRAINT booking_private_otps_booking_id_fkey FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED;

ALTER TABLE public.bookings ADD CONSTRAINT bookings_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id);

ALTER TABLE public.bookings ADD CONSTRAINT bookings_worker_id_fkey FOREIGN KEY (worker_id) REFERENCES workers(id);

ALTER TABLE public.disputes ADD CONSTRAINT disputes_booking_id_fkey FOREIGN KEY (booking_id) REFERENCES bookings(id);

ALTER TABLE public.disputes ADD CONSTRAINT disputes_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id);

ALTER TABLE public.disputes ADD CONSTRAINT disputes_worker_id_fkey FOREIGN KEY (worker_id) REFERENCES workers(id);

ALTER TABLE public.emergency_activity_logs ADD CONSTRAINT emergency_activity_logs_shift_id_fkey FOREIGN KEY (shift_id) REFERENCES emergency_shift_history(id);

ALTER TABLE public.emergency_disciplinary_records ADD CONSTRAINT emergency_disciplinary_records_ban_id_fkey FOREIGN KEY (ban_id) REFERENCES worker_bans(id);

ALTER TABLE public.emergency_disciplinary_records ADD CONSTRAINT emergency_disciplinary_records_shift_id_fkey FOREIGN KEY (shift_id) REFERENCES emergency_shift_history(id);

ALTER TABLE public.emergency_disciplinary_records ADD CONSTRAINT emergency_disciplinary_records_worker_id_fkey FOREIGN KEY (worker_id) REFERENCES workers(id);

ALTER TABLE public.emergency_reinstatement_history ADD CONSTRAINT emergency_reinstatement_history_worker_id_fkey FOREIGN KEY (worker_id) REFERENCES workers(id);

ALTER TABLE public.emergency_shift_history ADD CONSTRAINT emergency_shift_history_worker_id_fkey FOREIGN KEY (worker_id) REFERENCES workers(id);

ALTER TABLE public.quote_negotiation_history ADD CONSTRAINT quote_negotiation_history_quote_id_fkey FOREIGN KEY (quote_id) REFERENCES quotes(id) ON DELETE CASCADE;

ALTER TABLE public.quotes ADD CONSTRAINT quotes_request_fkey FOREIGN KEY (request_id) REFERENCES service_requests(id) ON DELETE CASCADE;

ALTER TABLE public.quotes ADD CONSTRAINT quotes_worker_fkey FOREIGN KEY (worker_id) REFERENCES workers(id);

ALTER TABLE public.request_translations ADD CONSTRAINT request_translations_req_fkey FOREIGN KEY (request_id) REFERENCES service_requests(id) ON DELETE CASCADE;

ALTER TABLE public.reviews ADD CONSTRAINT reviews_booking_id_fkey FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE;

ALTER TABLE public.reviews ADD CONSTRAINT reviews_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id);

ALTER TABLE public.reviews ADD CONSTRAINT reviews_worker_id_fkey FOREIGN KEY (worker_id) REFERENCES workers(id);

ALTER TABLE public.service_requests ADD CONSTRAINT service_requests_user_fkey FOREIGN KEY (user_id) REFERENCES users(id);

ALTER TABLE public.user_passes ADD CONSTRAINT user_passes_campaign_id_fkey FOREIGN KEY (campaign_id) REFERENCES campaigns(id);

ALTER TABLE public.user_passes ADD CONSTRAINT user_passes_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id);

ALTER TABLE public.users ADD CONSTRAINT users_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.users ADD CONSTRAINT users_saved_area_id_fkey FOREIGN KEY (saved_area_id) REFERENCES areas(id);

ALTER TABLE public.worker_achievements ADD CONSTRAINT worker_achievements_worker_id_fkey FOREIGN KEY (worker_id) REFERENCES workers(id) ON DELETE CASCADE;

ALTER TABLE public.worker_bans ADD CONSTRAINT worker_bans_worker_id_fkey FOREIGN KEY (worker_id) REFERENCES workers(id);

ALTER TABLE public.worker_bonuses ADD CONSTRAINT worker_bonuses_worker_id_fkey FOREIGN KEY (worker_id) REFERENCES workers(id);

ALTER TABLE public.workers ADD CONSTRAINT workers_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- INDEXES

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

-- FUNCTIONS AND TRIGGERS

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
        THEN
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
    IF NOT public.worker_shift_eligible(v_worker, v_target.is_emergency) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Emergency availability is disabled'
        );
    END IF;

    -- Validate location information.
    IF v_target.customer_lat IS NULL
       OR v_target.customer_lng IS NULL
       OR NOT public.is_worker_location_fresh(
                v_worker.current_lat,
                v_worker.current_lng,
                v_worker.location_updated_at
            ) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Required location information is missing or outdated'
        );
    END IF;

    v_distance := public._haversine_km(
        v_worker.current_lat,
        v_worker.current_lng,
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
        worker_earning = CASE
            WHEN worker_share_snapshot IS NOT NULL THEN worker_earning
            ELSE ROUND(base_price * public.get_setting_num('worker_share', 0.80))
        END,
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

CREATE OR REPLACE FUNCTION public.acknowledge_quickcoins_reward(p_booking_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN jsonb_build_object('success', false);
    END IF;

    UPDATE public.bookings
    SET quickcoins_notified_at = now()
    WHERE id = p_booking_id
      AND user_id = auth.uid()
      AND status = 'Completed'
      AND quickcoins_awarded = true
      AND quickcoins_reward_amount IS NOT NULL
      AND quickcoins_notified_at IS NULL;

    RETURN jsonb_build_object(
        'success',
        EXISTS (
            SELECT 1
            FROM public.bookings
            WHERE id = p_booking_id
              AND user_id = auth.uid()
              AND quickcoins_notified_at IS NOT NULL
        )
    );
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

  -- Serialize pass activation per customer.
  PERFORM 1
  FROM public.users
  WHERE id = auth.uid()
  FOR UPDATE;

  IF NOT FOUND THEN
      RETURN jsonb_build_object(
          'success', false,
          'error', 'Customer account not found'
      );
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
     + deduction here ΓÇö never trusted from the client. GPay campaigns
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

                (r.preferred_worker_id IS NULL OR r.preferred_worker_id = auth.uid())
                AND EXISTS (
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

                            EXISTS (
                                SELECT 1
                                FROM public.workers w
                                WHERE w.id = auth.uid()
                                  AND public.worker_shift_eligible(w, r.is_emergency)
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
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_booking public.bookings%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Not authenticated'
        );
    END IF;

    SELECT *
    INTO v_booking
    FROM public.bookings
    WHERE id = p_booking_id
      AND user_id = auth.uid()
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Booking not found'
        );
    END IF;

    IF v_booking.status IS NULL
       OR v_booking.status NOT IN (
           'Scheduled', 'Confirmed', 'Accepted'
       ) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Booking cannot be cancelled'
        );
    END IF;

    IF NOT COALESCE(v_booking.is_advance, false)
       OR v_booking.scheduled_date IS NULL
       OR v_booking.scheduled_time IS NULL
       OR (
           (v_booking.scheduled_date + v_booking.scheduled_time)
           AT TIME ZONE 'Asia/Kolkata'
       ) <= clock_timestamp() + interval '10 minutes'
    THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'The free cancellation window has closed'
        );
    END IF;

    PERFORM set_config(
        'quickfix.trusted_write', 'true', true
    );

    UPDATE public.bookings
    SET status = 'Cancelled'
    WHERE id = p_booking_id;

    PERFORM set_config(
        'quickfix.trusted_write', '', true
    );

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

    IF v_req.preferred_worker_id IS NOT NULL AND v_req.preferred_worker_id <> v_q.worker_id THEN
        RETURN jsonb_build_object('success', false, 'error', 'This request is reserved for another professional');
    END IF;

    IF v_req.preference_fee > 0 AND p_pass_id IS NOT NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Preferred professional bookings require cash or simulated GPay');
    END IF;

    -- Lock the selected worker.
    SELECT * INTO v_w
    FROM workers
    WHERE id = v_q.worker_id
    FOR UPDATE;

    IF NOT FOUND
       OR NOT public.worker_shift_eligible(v_w, v_req.is_emergency) THEN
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
    IF NOT public.is_worker_location_fresh(
                v_w.current_lat,
                v_w.current_lng,
                v_w.location_updated_at
            )
       OR v_req.customer_lat IS NULL
       OR v_req.customer_lng IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Required location information is missing or outdated'
        );
    END IF;

    v_distance := public._haversine_km(
        v_w.current_lat,
        v_w.current_lng,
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

    -- No separate platform fee for new bookings.
    v_fee := 0;

    -- Calculate worker earnings.
    v_earning := ROUND(
        v_base *
        public.get_setting_num(
                CASE WHEN v_req.is_emergency IS TRUE THEN 'worker_share_emergency'
                     ELSE 'worker_share_normal' END, 0.60
            )
    ) + ROUND(v_req.preference_fee * 0.30);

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

    IF v_req.preference_fee > 0 AND v_discount > v_base + v_fee THEN
        RETURN jsonb_build_object('success', false, 'error', 'QuickCoins cannot cover the preference fee');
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
            v_base + v_fee - v_discount + v_req.preference_fee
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

    IF p_pass_id IS NOT NULL THEN
        IF p_payment_method IS DISTINCT FROM 'Service Pass' THEN
            RETURN jsonb_build_object(
                'success', false,
                'error', 'Invalid QuickPass payment method'
            );
        END IF;
    ELSE
        IF p_payment_method IS NULL
           OR p_payment_method NOT IN ('cash', 'gpay') THEN
            RETURN jsonb_build_object(
                'success', false,
                'error', 'Invalid payment method'
            );
        END IF;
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
            preference_fee,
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
            job_size,
            recurrence,
            recurrence_parent_id
        )
        VALUES (
            v_id,
            v_req.user_id,
            v_w.id,
            v_w.skill,
            '≡ƒöº',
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
            v_req.preference_fee,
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
            'standard',
            v_req.recurrence,
            v_req.recurrence_parent_id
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
        'preference_fee', v_row.preference_fee,
        'worker_earning', v_row.worker_earning,
        'discount_amount', v_row.discount_amount,
        'milestone_discount', v_row.milestone_discount,
        'final_price', v_row.price,
        'pass_used', v_row.pass_used,
        'booking', to_jsonb(v_row)
    );

END;
$function$;

CREATE OR REPLACE FUNCTION public.consume_pass_on_completion()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
    IF NEW.pass_used IS NOT TRUE THEN
        RETURN NEW;
    END IF;

    IF COALESCE(NEW.pass_consumed, false)
       OR COALESCE(NEW.pass_visit_consumed, false)
    THEN
        RETURN NEW;
    END IF;

    IF NEW.pass_id IS NULL THEN
        RAISE EXCEPTION 'Booking pass not found';
    END IF;

    PERFORM 1
    FROM public.users
    WHERE id = NEW.user_id
    FOR UPDATE;

    UPDATE public.user_passes
    SET visits_remaining = visits_remaining - 1,
        status = CASE
            WHEN visits_remaining = 1 THEN 'expired'
            ELSE status
        END
    WHERE id = NEW.pass_id
      AND user_id = NEW.user_id
      AND visits_remaining > 0;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Reserved pass visit is unavailable';
    END IF;

    NEW.pass_consumed := true;
    NEW.pass_visit_consumed := true;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.consume_pass_visit(p_booking_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
    v_booking public.bookings%ROWTYPE;
    v_remaining integer;
BEGIN
    SELECT *
    INTO v_booking
    FROM public.bookings
    WHERE id = p_booking_id
      AND user_id = auth.uid()
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Booking not found'
        );
    END IF;

    IF v_booking.status IS DISTINCT FROM 'Completed'
       OR v_booking.pass_used IS NOT TRUE
       OR v_booking.pass_id IS NULL
    THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Booking not eligible'
        );
    END IF;

    IF v_booking.pass_consumed
       OR v_booking.pass_visit_consumed
    THEN
        RETURN jsonb_build_object(
            'success', true,
            'already_consumed', true
        );
    END IF;

    PERFORM 1
    FROM public.users
    WHERE id = auth.uid()
    FOR UPDATE;

    UPDATE public.user_passes
    SET visits_remaining = visits_remaining - 1,
        status = CASE
            WHEN visits_remaining = 1 THEN 'expired'
            ELSE status
        END
    WHERE id = v_booking.pass_id
      AND user_id = auth.uid()
      AND visits_remaining > 0
    RETURNING visits_remaining INTO v_remaining;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Pass visit unavailable'
        );
    END IF;

    PERFORM set_config(
        'quickfix.trusted_write', 'true', true
    );

    UPDATE public.bookings
    SET pass_consumed = true,
        pass_visit_consumed = true
    WHERE id = p_booking_id;

    PERFORM set_config(
        'quickfix.trusted_write', '', true
    );

    RETURN jsonb_build_object(
        'success', true,
        'visits_remaining', v_remaining
    );
END;
$function$;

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
      AND public.worker_shift_eligible(w, p_is_emergency)
      AND (p_is_emergency IS NOT TRUE OR w.emergency_available = true)
  ) THEN
    RETURN jsonb_build_object('success', false, 'error', 'No workers currently available for this service');
  END IF;

  v_arrival_otp    := lpad(floor(random()*1000000)::text, 6, '0');
  v_completion_otp := lpad(floor(random()*1000000)::text, 6, '0');
  v_earning := ROUND(COALESCE(p_base_price,0) * public.get_setting_num(
                CASE WHEN p_is_emergency IS TRUE THEN 'worker_share_emergency'
                     ELSE 'worker_share_normal' END, 0.60
            ));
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

CREATE OR REPLACE FUNCTION public.create_next_recurring_request()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_next_date date;
    v_today date;
BEGIN
    IF NEW.status IS DISTINCT FROM 'Completed'
       OR OLD.status IS NOT DISTINCT FROM 'Completed'
       OR NEW.recurrence IS NULL
       OR NEW.recurrence NOT IN ('weekly', 'monthly')
       OR NEW.is_emergency IS TRUE
       OR NEW.user_id IS NULL THEN
        RETURN NEW;
    END IF;

    v_today := (
        now() AT TIME ZONE 'Asia/Kolkata'
    )::date;

    v_next_date := GREATEST(
        NEW.scheduled_date,
        v_today
    );

    IF NEW.recurrence = 'weekly' THEN
        v_next_date := v_next_date + 7;
    ELSE
        v_next_date := (
            v_next_date + interval '1 month'
        )::date;
    END IF;

    INSERT INTO public.service_requests (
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
        payment_method,
        status,
        recurrence,
        recurrence_parent_id
    )
    VALUES (
        NEW.user_id,
        NEW.worker_role,
        COALESCE(NEW.notes, ''),
        'und',
        NEW.address,
        NEW.area_id,
        NEW.customer_lat,
        NEW.customer_lng,
        v_next_date,
        NEW.scheduled_time,
        false,
        NULL,
        'open',
        NEW.recurrence,
        NEW.id
    )
    ON CONFLICT (recurrence_parent_id)
    WHERE recurrence_parent_id IS NOT NULL
    DO NOTHING;

    RETURN NEW;

EXCEPTION WHEN OTHERS THEN
    RAISE WARNING
        'Recurring request creation failed for booking %: %',
        NEW.id, SQLERRM;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.credit_quickcoins_on_completion()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_coins integer;
BEGIN
    IF NEW.status IS DISTINCT FROM 'Completed'
       OR OLD.status IS NOT DISTINCT FROM 'Completed'
       OR NEW.quickcoins_awarded IS TRUE THEN
        RETURN NEW;
    END IF;

    IF NEW.user_id IS NULL THEN
        RETURN NEW;
    END IF;

    v_coins := LEAST(
        200,
        GREATEST(
            5,
            ROUND(
                NEW.price *
                (0.02 + random() * 0.06)::numeric
            )
        )
    );

    UPDATE public.users
    SET quickcoins_balance = quickcoins_balance + v_coins,
        quickcoins_earned = quickcoins_earned + v_coins,
        total_completed_bookings = total_completed_bookings + 1
    WHERE id = NEW.user_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'QuickCoins customer not found';
    END IF;

    NEW.quickcoins_awarded := true;
    NEW.quickcoins_reward_amount := v_coins;
    NEW.quickcoins_notified_at := NULL;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.current_availability_shift()
 RETURNS timestamp with time zone
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
    WITH ist AS (
        SELECT now() AT TIME ZONE 'Asia/Kolkata' AS t
    )
    SELECT (
        CASE
            WHEN t::time >= TIME '20:30:00'
                THEN t::date + TIME '20:30:00'
            WHEN t::time >= TIME '08:30:00'
                THEN t::date + TIME '08:30:00'
            ELSE
                (t::date - 1) + TIME '20:30:00'
        END
    ) AT TIME ZONE 'Asia/Kolkata'
    FROM ist;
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

        ('rate-5first','Rating','First 5Γÿà Review','Earn your first perfect rating.'),
        ('rate-45','Rating','4.5+ Rated','Consistently excellent service.'),
        ('rate-48','Rating','4.8+ Rated','Near-perfect performance.'),
        ('rate-50','Rating','Perfect 5.0 Rating','The gold standard.'),

        ('rel-90','Reliability','Reliable Professional','Reliability score ΓëÑ 90.'),
        ('rel-95','Reliability','Trusted Professional','Reliability score ΓëÑ 95.'),
        ('rel-100','Reliability','Perfect Reliability','Reliability score of 100.'),

        ('act-25','Activity','Active Professional','Activity score ΓëÑ 25.'),
        ('act-50','Activity','Super Active','Activity score ΓëÑ 50.'),
        ('act-75','Activity','Workaholic','Activity score ΓëÑ 75.'),

        ('wsc-40','Professional Score','Bronze Professional','Professional score ΓëÑ 40.'),
        ('wsc-60','Professional Score','Silver Professional','Professional score ΓëÑ 60.'),
        ('wsc-80','Professional Score','Gold Professional','Professional score ΓëÑ 80.'),
        ('wsc-95','Professional Score','Platinum Professional','Professional score ΓëÑ 95.')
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

    NEW.preference_fee := 0;
    NEW.worker_share_snapshot := public.get_setting_num(
                CASE WHEN NEW.is_emergency IS TRUE THEN 'worker_share_emergency'
                     ELSE 'worker_share_normal' END, 0.60
            );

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
              AND (r.preferred_worker_id IS NULL OR r.preferred_worker_id = NEW.worker_id)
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

        SELECT r.preference_fee INTO STRICT NEW.preference_fee
        FROM public.quotes q
        JOIN public.service_requests r ON r.id = q.request_id
        WHERE q.id::text = v_quote_id;

        NEW.worker_earning := ROUND(
            NEW.base_price *
            NEW.worker_share_snapshot
        ) + ROUND(NEW.preference_fee * 0.30);

    ELSE

        -- Preserve legacy catalog-based booking validation.
        NEW.worker_earning := ROUND(NEW.base_price * NEW.worker_share_snapshot);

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
              AND public.worker_shift_eligible(w, NEW.is_emergency)
        ) THEN
            RAISE EXCEPTION
                'No available worker exists for this service role';
        END IF;

    END IF;


    -- Validate payment method for all booking creation paths.
    IF COALESCE(NEW.pass_used, false) THEN
        IF NEW.payment_method IS DISTINCT FROM 'Service Pass' THEN
            RAISE EXCEPTION 'Invalid QuickPass payment method';
        END IF;
    ELSE
        IF NEW.payment_method IS NULL
           OR NEW.payment_method NOT IN ('cash', 'gpay') THEN
            RAISE EXCEPTION 'Invalid payment method';
        END IF;
    END IF;

    -- Serialize benefit usage for the customer.

    PERFORM 1
    FROM users
    WHERE id = NEW.user_id
    FOR UPDATE;

    IF NEW.preference_fee > 0 AND COALESCE(NEW.pass_used, false) THEN
        RAISE EXCEPTION 'Preference fee cannot be covered by QuickPass';
    END IF;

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
          AND status NOT IN ('Cancelled', 'Rejected')
          AND NOT COALESCE(pass_consumed, false)
          AND NOT COALESCE(pass_visit_consumed, false);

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

        -- No separate platform fee for new bookings.
        v_fee := 0;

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

        IF NEW.preference_fee > 0 AND v_discount > NEW.base_price + v_fee THEN
            RAISE EXCEPTION 'QuickCoins cannot cover the preference fee';
        END IF;

        NEW.discount_amount := v_discount;

        v_expected_price := GREATEST(
            0,
            NEW.base_price + v_fee - v_discount + NEW.preference_fee
        );

        IF NEW.price IS DISTINCT FROM v_expected_price THEN
            RAISE EXCEPTION
                'Price does not match required service price and benefits';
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

        IF NEW.preference_fee > 0 THEN
            v_milestone := LEAST(
                v_milestone,
                GREATEST(0, NEW.price - NEW.preference_fee)
            );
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

CREATE OR REPLACE FUNCTION public.exclude_ineligible_emergency_shifts()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
    IF NEW.verification_status IS DISTINCT FROM 'approved'

       OR (
           NEW.banned_until IS NOT NULL
           AND NEW.banned_until > now()
       )

       OR NEW.emergency_available IS NOT TRUE

       OR COALESCE(lower(trim(NEW.skill)), '')
          NOT IN ('electrician', 'plumber', 'locksmith', 'appliance repair', 'househelp', 'cleaner')

    THEN

        UPDATE public.emergency_shift_history
        SET
            tracking_complete = false,
            potential_violation = false,
            exclusion_reason =
                'Worker became ineligible during the shift'
        WHERE worker_id = NEW.id
          AND status = 'active'
          AND shift_start <= now()
          AND shift_end > now();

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

CREATE OR REPLACE FUNCTION public.finalize_emergency_shift_history()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_shift record;
    v_available numeric;
    v_unavailable numeric;
    v_first_event record;
    v_invalid_sequence boolean;
    v_reason text;
BEGIN

    FOR v_shift IN
        SELECT *
        FROM public.emergency_shift_history
        WHERE status = 'active'
          AND shift_end <= now()
        ORDER BY shift_start
        FOR UPDATE
    LOOP

        v_reason := NULL;

        IF NOT v_shift.tracking_complete
           OR v_shift.tracking_started_at IS NULL
        THEN

            v_reason := COALESCE(
                v_shift.exclusion_reason,
                'Incomplete tracking'
            );

        ELSE

            SELECT id, event_type, event_time
            INTO v_first_event
            FROM public.emergency_activity_logs
            WHERE shift_id = v_shift.id
              AND event_type IN (
                  'automatic_on',
                  'automatic_off',
                  'manual_on',
                  'manual_off'
              )
            ORDER BY event_time, id
            LIMIT 1;

            IF NOT FOUND THEN

                v_reason := 'No availability events recorded';

            ELSIF v_first_event.event_type
                IS DISTINCT FROM 'automatic_on'

                OR v_first_event.event_time < v_shift.shift_start

                OR v_first_event.event_time >
                    v_shift.shift_start + interval '1 minute'
            THEN

                v_reason := 'Initial automatic activation missing';

            END IF;

        END IF;

        IF v_reason IS NULL THEN

            WITH states AS (
                SELECT
                    event_type IN (
                        'automatic_on',
                        'manual_on'
                    ) AS online,

                    LAG(
                        event_type IN (
                            'automatic_on',
                            'manual_on'
                        )
                    ) OVER (
                        ORDER BY event_time, id
                    ) AS previous_online

                FROM public.emergency_activity_logs

                WHERE shift_id = v_shift.id
                  AND event_type IN (
                      'automatic_on',
                      'automatic_off',
                      'manual_on',
                      'manual_off'
                  )
                  AND event_time < v_shift.shift_end
            )
            SELECT EXISTS (
                SELECT 1
                FROM states
                WHERE online = previous_online
            )
            INTO v_invalid_sequence;

            IF v_invalid_sequence THEN
                v_reason := 'Inconsistent availability event sequence';
            END IF;

        END IF;

        IF v_reason IS NOT NULL THEN

            UPDATE public.emergency_shift_history
            SET
                status = 'excluded',
                tracking_complete = false,
                potential_violation = false,
                exclusion_reason = v_reason,
                finalized_at = now()
            WHERE id = v_shift.id;

        ELSE

            WITH events AS (
                SELECT
                    id,
                    event_type,

                    CASE
                        WHEN id = v_first_event.id
                        THEN v_shift.shift_start
                        ELSE event_time
                    END AS effective_time

                FROM public.emergency_activity_logs

                WHERE shift_id = v_shift.id
                  AND event_type IN (
                      'automatic_on',
                      'automatic_off',
                      'manual_on',
                      'manual_off'
                  )
                  AND event_time >= v_shift.shift_start
                  AND event_time < v_shift.shift_end
            ),

            intervals AS (
                SELECT
                    event_type,
                    effective_time,

                    LEAD(
                        effective_time,
                        1,
                        v_shift.shift_end
                    ) OVER (
                        ORDER BY effective_time, id
                    ) AS next_event_time

                FROM events
            )

            SELECT COALESCE(
                SUM(
                    CASE
                        WHEN event_type IN (
                            'automatic_on',
                            'manual_on'
                        )
                        THEN EXTRACT(
                            EPOCH FROM (
                                next_event_time - effective_time
                            )
                        )
                        ELSE 0
                    END
                ),
                0
            )
            INTO v_available
            FROM intervals;

            v_available :=
                LEAST(43200, GREATEST(0, v_available));

            v_unavailable := 43200 - v_available;

            UPDATE public.emergency_shift_history
            SET
                available_seconds =
                    43200 - FLOOR(v_unavailable)::integer,

                unavailable_seconds =
                    FLOOR(v_unavailable)::integer,

                availability_percentage =
                    ROUND(v_available / 43200 * 100, 2),

                potential_violation =
                    FLOOR(v_unavailable) > 21600,

                status = 'completed',
                finalized_at = now()

            WHERE id = v_shift.id;

        END IF;

        INSERT INTO public.emergency_activity_logs (
            shift_id,
            event_type,
            event_source,
            event_time
        )
        VALUES (
            v_shift.id,
            'shift_ended',
            'system',
            v_shift.shift_end
        );

    END LOOP;
END;
$function$;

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
       OR NOT public.worker_currently_available(v_worker)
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
          public.worker_shift_eligible(v_worker, b.is_emergency)
      )
      AND b.customer_lat IS NOT NULL
      AND b.customer_lng IS NOT NULL
      AND public.is_worker_location_fresh(
                v_worker.current_lat,
                v_worker.current_lng,
                v_worker.location_updated_at
            )
      AND _haversine_km(
          v_worker.current_lat,
          v_worker.current_lng,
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
            w.current_lat,
            w.current_lng
        ) AS km
    ) d

    WHERE auth.uid() IS NOT NULL

      AND w.id <> auth.uid()

      AND w.verification_status = 'approved'

      AND public.worker_shift_eligible(w, p_emergency_only)

      AND (
          w.banned_until IS NULL
          OR w.banned_until <= now()
      )

      AND lower(w.skill) = lower(p_role)

      AND (
          p_emergency_only IS NOT TRUE
          OR w.emergency_available IS TRUE
      )

      AND public.is_worker_location_fresh(
                w.current_lat,
                w.current_lng,
                w.location_updated_at
            )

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
            WHEN NOT public.is_worker_location_fresh(
                w.current_lat,
                w.current_lng,
                w.location_updated_at
            )
              OR r.customer_lat IS NULL
              OR r.customer_lng IS NULL
            THEN NULL::numeric

            ELSE ROUND(
                public._haversine_km(
                    w.current_lat,
                    w.current_lng,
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
        w.current_lat::double precision,
        w.current_lng::double precision,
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
      AND public.is_worker_location_fresh(
                w.current_lat,
                w.current_lng,
                w.location_updated_at
            )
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
        public.worker_currently_available(w), public.worker_shift_eligible(w, true),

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
              public.worker_currently_available(w)
              AND w.verification_status = 'approved'
              AND (
                  w.banned_until IS NULL
                  OR w.banned_until <= now()
              )
          )
      );

$function$;

CREATE OR REPLACE FUNCTION public.get_customer_worker_stats(p_worker_ids uuid[])
 RETURNS TABLE(worker_id uuid, rating numeric, completed_jobs integer, review_count integer, worker_score numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$

    SELECT
        w.id,
        s.rating,
        s.completed_jobs,
        r.review_count,
        s.worker_score

    FROM public.get_customer_worker_profiles(
        p_worker_ids,
        NULL::text,
        false
    ) AS w

    CROSS JOIN LATERAL
        public.get_worker_stats(w.id) AS s

    CROSS JOIN LATERAL (
        SELECT count(*)::integer AS review_count
        FROM public.bookings AS b
        WHERE b.worker_id = w.id
          AND b.rated = true
          AND b.review_rating > 0
    ) AS r

    WHERE auth.uid() IS NOT NULL
      AND p_worker_ids IS NOT NULL
      AND w.id = ANY(p_worker_ids);

$function$;

CREATE OR REPLACE FUNCTION public.get_emergency_disciplinary_state(p_worker_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE

    v_last record;
    v_count integer := 0;
    v_clean_shifts integer := 0;
    v_pending integer := 0;

    v_revoked boolean;
    v_banned_until timestamptz;
    v_first_pending timestamptz;

BEGIN

    IF auth.uid() IS NULL
       OR (
           auth.uid() IS DISTINCT FROM p_worker_id
           AND NOT public.is_admin()
       )
    THEN
        RAISE EXCEPTION 'Access denied';
    END IF;


    SELECT emergency_revoked, banned_until
    INTO v_revoked, v_banned_until
    FROM public.workers
    WHERE id = p_worker_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Worker not found';
    END IF;


    -- Most recent confirmed violation

    SELECT
        d.violation_number,
        d.action_taken,
        d.reviewed_at,
        h.shift_start

    INTO v_last

    FROM public.emergency_disciplinary_records d

    JOIN public.emergency_shift_history h
        ON h.id = d.shift_id

    WHERE d.worker_id = p_worker_id
      AND d.decision = 'confirmed'

      AND h.shift_start >= COALESCE(
          (
              SELECT MAX(r.reinstated_at)
              FROM public.emergency_reinstatement_history r
              WHERE r.worker_id = p_worker_id
          ),
          '-infinity'::timestamptz
      )

    ORDER BY h.shift_start DESC

    LIMIT 1;


    -- Pending disciplinary reviews

    SELECT
        COUNT(*)::integer,
        MIN(h.shift_start)

    INTO v_pending, v_first_pending

    FROM public.emergency_shift_history h

    WHERE h.worker_id = p_worker_id
      AND h.status = 'completed'
      AND h.tracking_complete IS TRUE
      AND h.potential_violation IS TRUE

      AND NOT EXISTS (
          SELECT 1
          FROM public.emergency_disciplinary_records d
          WHERE d.shift_id = h.id
      );


    -- Count eligible clean shifts

    IF v_last.shift_start IS NOT NULL THEN

        v_count := v_last.violation_number;

        SELECT COUNT(*)::integer

        INTO v_clean_shifts

        FROM public.emergency_shift_history h

        WHERE h.worker_id = p_worker_id
          AND h.shift_start > v_last.shift_start
          AND h.status = 'completed'
          AND h.tracking_complete IS TRUE
          AND h.potential_violation IS FALSE

          AND (
              v_first_pending IS NULL
              OR h.shift_start < v_first_pending
          );


        IF v_clean_shifts >= 30
           AND v_revoked IS FALSE
        THEN
            v_count := 0;
        END IF;

    END IF;


    RETURN jsonb_build_object(

        'worker_id', p_worker_id,

        'active_violations', v_count,

        'clean_shifts', LEAST(v_clean_shifts, 30),

        'reset_target', 30,

        'pending_reviews', v_pending,

        'emergency_revoked', v_revoked,

        'banned_until', v_banned_until,

        'currently_banned',
            COALESCE(v_banned_until > now(), false),

        'last_action', v_last.action_taken,

        'last_reviewed_at', v_last.reviewed_at,

        'next_action',

            CASE
                WHEN v_revoked THEN 'none'
                WHEN v_count = 0 THEN 'warning'
                WHEN v_count = 1 THEN 'ban_12h'
                WHEN v_count = 2 THEN 'ban_72h_final_warning'
                ELSE 'emergency_revoked'
            END

    );

END;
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
        w.current_lat::double precision,
        w.current_lng::double precision,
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

      AND public.is_worker_location_fresh(
                w.current_lat,
                w.current_lng,
                w.location_updated_at
            )

      AND r.customer_lat BETWEEN -90 AND 90
      AND r.customer_lng BETWEEN -180 AND 180;

$function$;

CREATE OR REPLACE FUNCTION public.get_setting_num(p_key text, p_default numeric)
 RETURNS numeric
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$ select coalesce((select value from public.app_settings where key = p_key), p_default) $function$;

CREATE OR REPLACE FUNCTION public.get_worker_booking_customer_contacts(p_customer_ids uuid[])
 RETURNS TABLE(id uuid, phone text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$

    SELECT
        u.id,
        u.phone
    FROM public.users AS u
    WHERE auth.uid() IS NOT NULL
      AND u.id = ANY(p_customer_ids)
      AND EXISTS (
          SELECT 1
          FROM public.bookings AS b
          WHERE b.user_id = u.id
            AND b.worker_id = auth.uid()
            AND b.status IN (
                'Accepted',
                'Scheduled',
                'Confirmed',
                'Worker on Way',
                'Arrived'
            )
      );

$function$;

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
            WHEN public.is_worker_location_fresh(
                w.current_lat,
                w.current_lng,
                w.location_updated_at
            )
             AND r.customer_lat IS NOT NULL
             AND r.customer_lng IS NOT NULL
            THEN ROUND(
                public._haversine_km(
                    w.current_lat,
                    w.current_lng,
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
      AND (r.preferred_worker_id IS NULL OR r.preferred_worker_id = auth.uid())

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
              AND public.worker_shift_eligible(w, r.is_emergency)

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

              AND public.is_worker_location_fresh(
                w.current_lat,
                w.current_lng,
                w.location_updated_at
            )
              AND r.customer_lat IS NOT NULL
              AND r.customer_lng IS NOT NULL

              AND public._haversine_km(
                  w.current_lat,
                  w.current_lng,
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
 SET search_path TO 'pg_catalog', 'public', 'pg_temp'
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
  -- Accepting a booking does NOT move this number ΓÇö only completion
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
 SET search_path TO 'pg_catalog', 'public', 'pg_temp'
AS $function$
  SELECT wid AS worker_id, gs.*
  FROM unnest(p_worker_ids) AS wid
  CROSS JOIN LATERAL get_worker_stats(wid) AS gs;
$function$;

CREATE OR REPLACE FUNCTION public.guard_booking_lifecycle_update()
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

    IF NEW.status IS DISTINCT FROM OLD.status
       OR NEW.w_status IS DISTINCT FROM OLD.w_status
       OR NEW.date IS DISTINCT FROM OLD.date
       OR NEW.time IS DISTINCT FROM OLD.time
       OR NEW.scheduled_date IS DISTINCT FROM OLD.scheduled_date
       OR NEW.scheduled_time IS DISTINCT FROM OLD.scheduled_time
       OR NEW.is_advance IS DISTINCT FROM OLD.is_advance
       OR NEW.created_at IS DISTINCT FROM OLD.created_at
       OR NEW.accepted_at IS DISTINCT FROM OLD.accepted_at
       OR NEW.on_way_at IS DISTINCT FROM OLD.on_way_at
       OR NEW.arrived_at IS DISTINCT FROM OLD.arrived_at
       OR NEW.started_at IS DISTINCT FROM OLD.started_at
       OR NEW.completed_at IS DISTINCT FROM OLD.completed_at
       OR NEW.is_no_show IS DISTINCT FROM OLD.is_no_show
    THEN
        RAISE EXCEPTION
            'Booking lifecycle fields require an authorized backend operation';
    END IF;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.guard_booking_recurrence()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
BEGIN
    IF current_user IN ('anon', 'authenticated')
       AND NOT public.is_admin()
       AND (
           NEW.recurrence IS DISTINCT FROM OLD.recurrence
           OR NEW.recurrence_parent_id
              IS DISTINCT FROM OLD.recurrence_parent_id
       ) THEN
        RAISE EXCEPTION
            'Recurring booking fields are protected';
    END IF;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.guard_booking_review_update()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
BEGIN
    IF current_user IN ('anon', 'authenticated')
       AND NOT public.is_admin()
    THEN
        IF NEW.rated IS DISTINCT FROM OLD.rated
           OR NEW.review_rating IS DISTINCT FROM OLD.review_rating
           OR NEW.review_comment IS DISTINCT FROM OLD.review_comment
           OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at
        THEN
            RAISE EXCEPTION
                'Reviews must be submitted through the review function';
        END IF;
    END IF;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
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
 SET search_path TO ''
AS $function$
DECLARE
    neg_tags text[] := ARRAY[
        'late', 'rude', 'unprofessional',
        'poor_quality', 'overcharged', 'untidy'
    ];

    new_streak integer;
    bonus_amount numeric := 100;
BEGIN
    IF NEW.worker_id IS NULL THEN
        RETURN NEW;
    END IF;

    IF NEW.rating IS NULL
       OR NEW.rating < 4
       OR NEW.rating > 5
       OR COALESCE(NEW.tags && neg_tags, false)
    THEN
        UPDATE public.workers
        SET positive_streak = 0
        WHERE id = NEW.worker_id;

    ELSE
        UPDATE public.workers
        SET positive_streak = COALESCE(positive_streak, 0) + 1
        WHERE id = NEW.worker_id
        RETURNING positive_streak INTO new_streak;

        IF new_streak IS NOT NULL
           AND new_streak % 5 = 0
        THEN
            UPDATE public.workers
            SET bonus_balance =
                COALESCE(bonus_balance, 0) + bonus_amount
            WHERE id = NEW.worker_id;

            INSERT INTO public.worker_bonuses (
                worker_id,
                amount,
                streak_at_award
            )
            VALUES (
                NEW.worker_id,
                bonus_amount,
                new_streak
            );
        END IF;
    END IF;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.initialize_emergency_shift_history()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_shift timestamptz :=
        public.current_availability_shift();

    v_now timestamptz := clock_timestamp();
BEGIN
    IF NOT public.is_emergency_hours() THEN
        RETURN;
    END IF;

    WITH new_shifts AS (
        INSERT INTO public.emergency_shift_history (
            worker_id,
            shift_start,
            shift_end,
            tracking_started_at,
            tracking_complete,
            status,
            exclusion_reason
        )
        SELECT
            w.id,
            v_shift,
            v_shift + interval '12 hours',
            v_now,
            v_now <= v_shift + interval '1 minute',
            'active',

            CASE
                WHEN v_now > v_shift + interval '1 minute'
                THEN 'Partial shift or delayed initialization'
                ELSE NULL
            END

        FROM public.workers w

        WHERE w.emergency_available IS TRUE
          AND lower(trim(w.skill)) IN ('electrician', 'plumber', 'locksmith', 'appliance repair', 'househelp', 'cleaner')
          AND w.verification_status = 'approved'
          AND (
              w.banned_until IS NULL
              OR w.banned_until <= now()
          )

        ON CONFLICT (worker_id, shift_start)
        DO NOTHING

        RETURNING id
    )
    INSERT INTO public.emergency_activity_logs (
        shift_id,
        event_type,
        event_source,
        event_time
    )
    SELECT id, 'shift_started', 'system', v_now
    FROM new_shifts;
END;
$function$;

CREATE OR REPLACE FUNCTION public.is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT COALESCE((auth.jwt()->>'aal') = 'aal2', false)
     AND EXISTS (
       SELECT 1
       FROM public.admins a
       WHERE a.auth_user_id = auth.uid()
         AND a.is_active
     )
     AND EXISTS (
       SELECT 1
       FROM auth.mfa_factors f
       WHERE f.user_id = auth.uid()
         AND f.status::text = 'verified'
         AND f.factor_type::text = 'totp'
     );
$function$;

CREATE OR REPLACE FUNCTION public.is_emergency_hours()
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
    SELECT
        (now() AT TIME ZONE 'Asia/Kolkata')::time
            >= TIME '20:30:00'
        OR
        (now() AT TIME ZONE 'Asia/Kolkata')::time
            < TIME '08:30:00';
$function$;

CREATE OR REPLACE FUNCTION public.is_request_owner(p_request_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$ SELECT EXISTS (SELECT 1 FROM service_requests WHERE id = p_request_id AND user_id = auth.uid()); $function$;

CREATE OR REPLACE FUNCTION public.is_worker_location_fresh(p_lat double precision, p_lng double precision, p_updated_at timestamp with time zone)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
    SELECT COALESCE(
        p_lat BETWEEN -90 AND 90
        AND p_lng BETWEEN -180 AND 180
        AND p_updated_at >= now() - interval '2 minutes'
        AND p_updated_at <= now(),
        false
    );
$function$;

CREATE OR REPLACE FUNCTION public.log_emergency_toggle_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_shift_id uuid;
    v_event_type text;
    v_event_source text;
    v_event_time timestamptz := clock_timestamp();
BEGIN
    IF NEW.emergency_online
        IS NOT DISTINCT FROM OLD.emergency_online
    THEN
        RETURN NEW;
    END IF;

    IF auth.uid() = NEW.id THEN
        v_event_source := 'worker';

        v_event_type := CASE
            WHEN NEW.emergency_online THEN 'manual_on'
            ELSE 'manual_off'
        END;
    ELSE
        v_event_source := 'system';

        v_event_type := CASE
            WHEN NEW.emergency_online THEN 'automatic_on'
            ELSE 'automatic_off'
        END;
    END IF;

    SELECT id INTO v_shift_id
    FROM public.emergency_shift_history
    WHERE worker_id = NEW.id
      AND status = 'active'
      AND shift_start <= v_event_time
      AND (
          shift_end > v_event_time
          OR (
              v_event_type = 'automatic_off'
              AND shift_start = OLD.availability_shift_start
          )
      )
    ORDER BY shift_start DESC
    LIMIT 1;

    IF v_shift_id IS NULL THEN
        RETURN NEW;
    END IF;

    INSERT INTO public.emergency_activity_logs (
        shift_id,
        event_type,
        event_source,
        event_time
    )
    VALUES (
        v_shift_id,
        v_event_type,
        v_event_source,
        v_event_time
    );

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.monitor_emergency_worker_reachability()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_worker record;
    v_status text;
    v_now timestamptz := clock_timestamp();
BEGIN
    IF NOT public.is_emergency_hours() THEN
        RETURN;
    END IF;

    FOR v_worker IN
        SELECT
            h.id AS shift_id,
            h.last_reachability_status,
            w.location_updated_at
        FROM public.emergency_shift_history h
        JOIN public.workers w ON w.id = h.worker_id
        WHERE h.status = 'active'
          AND h.shift_start <= v_now
          AND h.shift_end > v_now
          AND w.emergency_online IS TRUE
          AND w.emergency_available IS TRUE
          AND w.verification_status = 'approved'
          AND lower(trim(w.skill)) IN ('electrician', 'plumber', 'locksmith', 'appliance repair', 'househelp', 'cleaner')
          AND (
              w.banned_until IS NULL
              OR w.banned_until <= v_now
          )
        FOR UPDATE OF h
    LOOP

        v_status := CASE
            WHEN v_worker.location_updated_at
                 >= v_now - interval '2 minutes'
            THEN 'reachable'
            ELSE 'unreachable'
        END;

        IF v_worker.last_reachability_status
            IS DISTINCT FROM v_status
        THEN

            INSERT INTO public.emergency_activity_logs (
                shift_id,
                event_type,
                event_source,
                event_time
            )
            VALUES (
                v_worker.shift_id,

                CASE
                    WHEN v_status = 'reachable'
                    THEN 'gps_reachable'
                    ELSE 'gps_unreachable'
                END,

                'connectivity',
                v_now
            );

        END IF;

        UPDATE public.emergency_shift_history
        SET
            last_reachability_status = v_status,
            last_reachability_checked_at = v_now
        WHERE id = v_worker.shift_id;

    END LOOP;

    UPDATE public.emergency_shift_history h
    SET last_reachability_status = NULL
    FROM public.workers w
    WHERE w.id = h.worker_id
      AND h.status = 'active'
      AND w.emergency_online IS NOT TRUE
      AND h.last_reachability_status IS NOT NULL;

END;
$function$;

CREATE OR REPLACE FUNCTION public.normalize_phone(p text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select regexp_replace(coalesce(p,''), '[^0-9]', '', 'g')
$function$;

CREATE OR REPLACE FUNCTION public.post_request(p_category text, p_description text, p_date text, p_time text, p_address text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_is_emergency boolean DEFAULT false, p_payment_method text DEFAULT NULL::text, p_recurrence text DEFAULT NULL::text)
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

    IF p_is_emergency IS TRUE
       AND COALESCE(lower(trim(p_category)), '') NOT IN ('electrician', 'plumber', 'locksmith', 'appliance repair', 'househelp', 'cleaner') THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This category is unavailable during emergency hours'
        );
    END IF;

    IF p_customer_lat IS NULL
       OR p_customer_lng IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Please confirm your location on the map'
        );
    END IF;


    IF p_recurrence IS NOT NULL
       AND (
           p_recurrence NOT IN ('weekly', 'monthly')
           OR p_is_emergency IS TRUE
       ) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Invalid recurring service preference'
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
            payment_method,
            recurrence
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
            p_payment_method,
            p_recurrence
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

CREATE OR REPLACE FUNCTION public.preserve_active_worker_ban()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN

    -- Protect disciplinary expiry from direct client changes.

    IF current_user IN ('anon', 'authenticated')
       AND NEW.emergency_disciplinary_banned_until
           IS DISTINCT FROM
           OLD.emergency_disciplinary_banned_until
    THEN
        RAISE EXCEPTION
            'Disciplinary ban expiry cannot be modified directly';
    END IF;


    -- Preserve longer existing bans.

    IF OLD.banned_until > now()
       AND NEW.banned_until IS NOT NULL
       AND NEW.banned_until < OLD.banned_until
    THEN

        NEW.banned_until := OLD.banned_until;

        NEW.last_ban_duration_label :=
            OLD.last_ban_duration_label;

    END IF;


    -- Manual unban must not remove an active disciplinary ban.

    IF NEW.emergency_disciplinary_banned_until > now()
    THEN

        NEW.banned_until := GREATEST(
            NEW.banned_until,
            NEW.emergency_disciplinary_banned_until
        );

        IF NEW.banned_until =
           NEW.emergency_disciplinary_banned_until
        THEN

            NEW.last_ban_duration_label :=
                'Emergency disciplinary suspension';

        END IF;

    END IF;


    IF NEW.banned_until > now() THEN

        NEW.is_available := false;
        NEW.emergency_online := false;

    END IF;

    RETURN NEW;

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
       OR NEW.preference_fee IS DISTINCT FROM OLD.preference_fee
       OR NEW.base_price IS DISTINCT FROM OLD.base_price
       OR NEW.price IS DISTINCT FROM OLD.price
       OR NEW.worker_earning IS DISTINCT FROM OLD.worker_earning
       OR NEW.worker_share_snapshot IS DISTINCT FROM OLD.worker_share_snapshot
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

CREATE OR REPLACE FUNCTION public.protect_initial_disciplinary_ban()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN

    IF current_user IN ('anon', 'authenticated')
    THEN

        NEW.emergency_disciplinary_banned_until :=
            NULL;

    END IF;

    RETURN NEW;

END;
$function$;

CREATE OR REPLACE FUNCTION public.protect_quickcoins_reward_fields()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
    IF current_user IN ('anon', 'authenticated') THEN

        IF TG_OP = 'INSERT' THEN
            IF NEW.quickcoins_reward_amount IS NOT NULL
               OR NEW.quickcoins_notified_at IS NOT NULL THEN
                RAISE EXCEPTION
                    'QuickCoins reward fields are protected';
            END IF;

        ELSIF
            NEW.quickcoins_reward_amount
                IS DISTINCT FROM OLD.quickcoins_reward_amount
            OR NEW.quickcoins_notified_at
                IS DISTINCT FROM OLD.quickcoins_notified_at
        THEN
            RAISE EXCEPTION
                'QuickCoins reward fields are protected';
        END IF;

    END IF;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.protect_worker_current_location()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
    IF current_user IN ('anon', 'authenticated') THEN

        IF TG_OP = 'INSERT' THEN
            IF NEW.current_lat IS NOT NULL
                OR NEW.current_lng IS NOT NULL
                OR NEW.location_updated_at IS NOT NULL
            THEN
                RAISE EXCEPTION
                    'Current location must be updated through the location RPC'
                    USING ERRCODE = '42501';
            END IF;

        ELSIF TG_OP = 'UPDATE' THEN
            IF NEW.current_lat IS DISTINCT FROM OLD.current_lat
                OR NEW.current_lng IS DISTINCT FROM OLD.current_lng
                OR NEW.location_updated_at
                    IS DISTINCT FROM OLD.location_updated_at
            THEN
                RAISE EXCEPTION
                    'Current location must be updated through the location RPC'
                    USING ERRCODE = '42501';
            END IF;
        END IF;

    END IF;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.protect_worker_emergency_revocation()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN

    IF current_user IN ('anon', 'authenticated') THEN

        IF TG_OP = 'INSERT' THEN

            NEW.emergency_revoked := false;

        ELSIF NEW.emergency_revoked
            IS DISTINCT FROM OLD.emergency_revoked
        THEN

            RAISE EXCEPTION
                'Emergency revocation status can only be changed through authorised backend functions';

        END IF;

    END IF;


    IF NEW.emergency_revoked IS TRUE THEN

        IF NEW.emergency_available IS TRUE
           OR NEW.emergency_online IS TRUE
        THEN

            RAISE EXCEPTION
                'Emergency service eligibility has been revoked';

        END IF;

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

CREATE OR REPLACE FUNCTION public.protect_worker_shift_fields()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
    IF current_user NOT IN ('anon', 'authenticated') THEN
        RETURN NEW;
    END IF;

    IF TG_OP = 'INSERT' THEN
        NEW.emergency_online := false;
        NEW.is_available := false;
        NEW.availability_shift_start := NULL;
        RETURN NEW;
    END IF;

    IF public.is_admin() THEN
        RETURN NEW;
    END IF;

    IF NEW.availability_shift_start
        IS DISTINCT FROM OLD.availability_shift_start

        OR NEW.emergency_online
        IS DISTINCT FROM OLD.emergency_online

        OR NEW.is_available
        IS DISTINCT FROM OLD.is_available

        OR NEW.emergency_available
        IS DISTINCT FROM OLD.emergency_available
    THEN
        RAISE EXCEPTION
            'Availability fields must be updated through authorised backend functions';
    END IF;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.qf_guard_booking_history_hide()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
    IF NEW.hidden_by_user IS DISTINCT FROM OLD.hidden_by_user THEN

        IF auth.uid() IS NOT NULL
           AND auth.uid() IS DISTINCT FROM OLD.user_id THEN
            RAISE EXCEPTION 'Only the customer can change booking history visibility';
        END IF;

        IF NEW.hidden_by_user IS TRUE
           AND (
               OLD.status IN ('Cancelled', 'Rejected')
               OR (
                   OLD.status = 'Completed'
                   AND OLD.rated IS TRUE
               )
           ) IS NOT TRUE THEN
            RAISE EXCEPTION 'Active or unrated bookings cannot be hidden';
        END IF;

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

CREATE OR REPLACE FUNCTION public.record_emergency_activity(p_worker_id uuid, p_event_type text, p_event_source text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_shift_id uuid;
BEGIN
    IF NOT public.is_emergency_hours() THEN
        RETURN;
    END IF;

    SELECT id INTO v_shift_id
    FROM public.emergency_shift_history
    WHERE worker_id = p_worker_id
      AND shift_start = public.current_availability_shift()
      AND status = 'active';

    IF v_shift_id IS NULL THEN
        RETURN;
    END IF;

    INSERT INTO public.emergency_activity_logs (
        shift_id,
        event_type,
        event_source,
        event_time
    )
    VALUES (
        v_shift_id,
        p_event_type,
        p_event_source,
        clock_timestamp()
    );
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

CREATE OR REPLACE FUNCTION public.record_worker_session_activity(p_event_type text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    IF p_event_type IS NULL
       OR p_event_type NOT IN ('login', 'logout')
    THEN
        RAISE EXCEPTION 'Invalid session event';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.workers
        WHERE id = auth.uid()
          AND emergency_available IS TRUE
    ) THEN
        RETURN;
    END IF;

    PERFORM public.record_emergency_activity(
        auth.uid(),
        p_event_type,
        'auth'
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.reinstate_emergency_eligibility(p_worker_id uuid, p_reason text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE

    v_worker public.workers%ROWTYPE;
    v_record_id uuid;

BEGIN

    IF auth.uid() IS NULL
       OR NOT public.is_admin()
    THEN
        RAISE EXCEPTION 'Admin access required';
    END IF;


    IF p_reason IS NULL
       OR char_length(btrim(p_reason))
          NOT BETWEEN 1 AND 1000
    THEN

        RAISE EXCEPTION
            'Reinstatement reason must contain 1 to 1000 characters';

    END IF;


    SELECT *
    INTO v_worker
    FROM public.workers
    WHERE id = p_worker_id
    FOR UPDATE;


    IF NOT FOUND THEN
        RAISE EXCEPTION 'Worker not found';
    END IF;


    IF v_worker.emergency_revoked IS NOT TRUE THEN

        RAISE EXCEPTION
            'Emergency eligibility is not revoked';

    END IF;


    IF v_worker.verification_status
        IS DISTINCT FROM 'approved'
    THEN

        RAISE EXCEPTION
            'Professional verification must be approved';

    END IF;


    IF EXISTS (

        SELECT 1
        FROM public.emergency_shift_history h

        WHERE h.worker_id = p_worker_id
          AND h.status = 'completed'
          AND h.tracking_complete IS TRUE
          AND h.potential_violation IS TRUE

          AND NOT EXISTS (
              SELECT 1
              FROM public.emergency_disciplinary_records d
              WHERE d.shift_id = h.id
          )

    )
    THEN

        RAISE EXCEPTION
            'Resolve pending emergency reviews before reinstatement';

    END IF;


    INSERT INTO public.emergency_reinstatement_history (

        worker_id,
        reinstated_by,
        reason,
        reinstated_at

    )

    VALUES (

        p_worker_id,
        auth.uid(),
        btrim(p_reason),
        clock_timestamp()

    )

    RETURNING id INTO v_record_id;


    UPDATE public.workers

    SET

        emergency_revoked = false,
        emergency_available = false,
        emergency_online = false

    WHERE id = p_worker_id;


    RETURN jsonb_build_object(

        'success', true,

        'worker_id', p_worker_id,

        'reinstatement_id', v_record_id,

        'emergency_revoked', false,

        'active_violations', 0,

        'next_action', 'warning'

    );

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

CREATE OR REPLACE FUNCTION public.review_emergency_violation(p_shift_id uuid, p_decision text, p_reason text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_shift public.emergency_shift_history%ROWTYPE;
    v_worker public.workers%ROWTYPE;

    v_worker_id uuid;
    v_last_shift timestamptz;
    v_clean_shifts integer := 0;
    v_count integer := 0;

    v_action text := 'none';
    v_ban_id uuid;
    v_record_id uuid;

    v_duration interval;
    v_duration_label text;
    v_banned_until timestamptz;

    v_now timestamptz := now();

BEGIN

    -- Admin-only operation

    IF auth.uid() IS NULL
       OR NOT public.is_admin()
    THEN
        RAISE EXCEPTION 'Admin access required';
    END IF;


    -- Validate review inputs

    IF p_decision IS NULL
       OR p_decision NOT IN ('confirmed', 'dismissed')
    THEN
        RAISE EXCEPTION 'Invalid review decision';
    END IF;

    IF p_reason IS NULL
       OR length(trim(p_reason)) = 0
       OR length(trim(p_reason)) > 1000
    THEN
        RAISE EXCEPTION
            'Review reason must contain 1 to 1000 characters';
    END IF;


    -- Identify professional

    SELECT worker_id
    INTO v_worker_id
    FROM public.emergency_shift_history
    WHERE id = p_shift_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Emergency shift not found';
    END IF;


    -- Serialize disciplinary actions per professional

    SELECT *
    INTO v_worker
    FROM public.workers
    WHERE id = v_worker_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Worker not found';
    END IF;


    SELECT *
    INTO v_shift
    FROM public.emergency_shift_history
    WHERE id = p_shift_id
    FOR UPDATE;


    -- Only genuine completed potential violations

    IF v_shift.status IS DISTINCT FROM 'completed'
       OR v_shift.tracking_complete IS NOT TRUE
       OR v_shift.potential_violation IS NOT TRUE
       OR v_shift.unavailable_seconds IS NULL
       OR v_shift.unavailable_seconds <= 21600
       OR v_shift.shift_end > v_now
    THEN
        RAISE EXCEPTION
            'This shift is not eligible for disciplinary review';
    END IF;


    -- Prevent duplicate decisions

    IF EXISTS (
        SELECT 1
        FROM public.emergency_disciplinary_records
        WHERE shift_id = p_shift_id
    )
    THEN
        RAISE EXCEPTION 'This shift has already been reviewed';
    END IF;


    -- Require older flagged shifts to be reviewed first

    IF EXISTS (
        SELECT 1
        FROM public.emergency_shift_history h
        WHERE h.worker_id = v_worker_id
          AND h.shift_start < v_shift.shift_start
          AND h.status = 'completed'
          AND h.tracking_complete IS TRUE
          AND h.potential_violation IS TRUE
          AND NOT EXISTS (
              SELECT 1
              FROM public.emergency_disciplinary_records d
              WHERE d.shift_id = h.id
          )
    )
    THEN
        RAISE EXCEPTION
            'Review older pending violations first';
    END IF;


    -- Prevent out-of-order disciplinary history

    IF EXISTS (
        SELECT 1
        FROM public.emergency_disciplinary_records d
        JOIN public.emergency_shift_history h
            ON h.id = d.shift_id
        WHERE d.worker_id = v_worker_id
          AND h.shift_start > v_shift.shift_start
    )
    THEN
        RAISE EXCEPTION
            'A newer shift has already been reviewed';
    END IF;


    -- Dismiss without punishment

    IF p_decision = 'dismissed' THEN

        INSERT INTO public.emergency_disciplinary_records (
            shift_id,
            worker_id,
            reviewed_by,
            decision,
            review_reason,
            unavailable_seconds,
            violation_number,
            action_taken
        )
        VALUES (
            p_shift_id,
            v_worker_id,
            auth.uid(),
            'dismissed',
            trim(p_reason),
            v_shift.unavailable_seconds,
            NULL,
            'none'
        )
        RETURNING id INTO v_record_id;

        RETURN jsonb_build_object(
            'success', true,
            'record_id', v_record_id,
            'decision', 'dismissed',
            'action_taken', 'none'
        );

    END IF;


    IF v_worker.emergency_revoked IS TRUE THEN
        RAISE EXCEPTION
            'Emergency eligibility is already revoked';
    END IF;



    IF EXISTS (

        SELECT 1
        FROM public.emergency_reinstatement_history r

        WHERE r.worker_id = v_worker_id
          AND r.reinstated_at > v_shift.shift_start

    )
    THEN

        RAISE EXCEPTION
            'This shift predates the latest reinstatement';

    END IF;


    -- Find previous confirmed violation

    SELECT
        d.violation_number,
        h.shift_start
    INTO
        v_count,
        v_last_shift
    FROM public.emergency_disciplinary_records d
    JOIN public.emergency_shift_history h
        ON h.id = d.shift_id
    WHERE d.worker_id = v_worker_id
      AND d.decision = 'confirmed'
      AND h.shift_start < v_shift.shift_start

      AND h.shift_start >= COALESCE(
          (
              SELECT MAX(r.reinstated_at)
              FROM public.emergency_reinstatement_history r
              WHERE r.worker_id = v_worker_id
          ),
          '-infinity'::timestamptz
      )
    ORDER BY h.shift_start DESC
    LIMIT 1;

    v_count := COALESCE(v_count, 0);


    -- Reset after 30 completed clean shifts

    IF v_last_shift IS NOT NULL THEN

        SELECT COUNT(*)::integer
        INTO v_clean_shifts
        FROM public.emergency_shift_history h
        WHERE h.worker_id = v_worker_id
          AND h.shift_start > v_last_shift
          AND h.shift_start < v_shift.shift_start
          AND h.status = 'completed'
          AND h.tracking_complete IS TRUE
          AND h.potential_violation IS FALSE;

        IF v_clean_shifts >= 30 THEN
            v_count := 0;
        END IF;

    END IF;


    v_count := v_count + 1;


    -- Determine punishment automatically

    CASE v_count

        WHEN 1 THEN
            v_action := 'warning';

        WHEN 2 THEN
            v_action := 'ban_12h';
            v_duration := interval '12 hours';
            v_duration_label := 'Emergency violation - 12 hours';

        WHEN 3 THEN
            v_action := 'ban_72h_final_warning';
            v_duration := interval '72 hours';
            v_duration_label := 'Emergency violation - 72 hours';

        WHEN 4 THEN
            v_action := 'emergency_revoked';

        ELSE
            RAISE EXCEPTION 'Invalid disciplinary level';

    END CASE;


    -- Apply temporary ban without shortening an existing ban

    IF v_count IN (2, 3) THEN

        v_banned_until := GREATEST(
            COALESCE(v_worker.banned_until, v_now),
            v_now + v_duration
        );

        UPDATE public.workers
        SET
            banned_until = v_banned_until,
            ban_count = ban_count + 1,
            last_ban_duration_label = v_duration_label,
            is_available = false,
            emergency_online = false
        WHERE id = v_worker_id;

        INSERT INTO public.worker_bans (
            worker_id,
            duration_label,
            banned_at,
            banned_until
        )
        VALUES (
            v_worker_id,
            v_duration_label,
            v_now,
            v_banned_until
        )
        RETURNING id INTO v_ban_id;

    END IF;


    -- Fourth violation: revoke emergency eligibility only

    IF v_count = 4 THEN

        UPDATE public.workers
        SET
            emergency_revoked = true,
            emergency_available = false,
            emergency_online = false
        WHERE id = v_worker_id;

    END IF;


    -- Store permanent disciplinary history

    INSERT INTO public.emergency_disciplinary_records (
        shift_id,
        worker_id,
        reviewed_by,
        decision,
        review_reason,
        unavailable_seconds,
        violation_number,
        action_taken,
        ban_id
    )
    VALUES (
        p_shift_id,
        v_worker_id,
        auth.uid(),
        'confirmed',
        trim(p_reason),
        v_shift.unavailable_seconds,
        v_count,
        v_action,
        v_ban_id
    )
    RETURNING id INTO v_record_id;


    RETURN jsonb_build_object(
        'success', true,
        'record_id', v_record_id,
        'decision', 'confirmed',
        'violation_number', v_count,
        'action_taken', v_action,
        'banned_until', v_banned_until,
        'emergency_revoked', v_count = 4
    );

END;
$function$;

CREATE OR REPLACE FUNCTION public.set_worker_availability(p_emergency boolean, p_online boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_worker public.workers%ROWTYPE;
    v_shift timestamptz := public.current_availability_shift();
    v_emergency boolean := public.is_emergency_hours();
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    IF p_emergency IS NULL OR p_online IS NULL THEN
        RAISE EXCEPTION 'Invalid availability status';
    END IF;

    SELECT *
    INTO v_worker
    FROM public.workers
    WHERE id = auth.uid()
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Worker not found';
    END IF;

    IF p_emergency IS DISTINCT FROM v_emergency THEN
        RAISE EXCEPTION 'This toggle is locked during the current shift';
    END IF;

    IF p_online THEN

        IF v_worker.verification_status
            IS DISTINCT FROM 'approved'
        THEN
            RAISE EXCEPTION 'Worker account is not approved';
        END IF;

        IF v_worker.banned_until > now() THEN
            RAISE EXCEPTION 'Worker account is suspended';
        END IF;

    END IF;

    IF p_emergency AND (
        v_worker.emergency_available IS NOT TRUE
        OR COALESCE(lower(trim(v_worker.skill)), '')
            NOT IN ('electrician', 'plumber', 'locksmith', 'appliance repair', 'househelp', 'cleaner')
    ) THEN
        RAISE EXCEPTION 'Not eligible for emergency services';
    END IF;

    UPDATE public.workers
    SET
        is_available = CASE
            WHEN p_emergency THEN false
            ELSE p_online
        END,

        emergency_online = CASE
            WHEN p_emergency THEN p_online
            ELSE false
        END,

        availability_shift_start = v_shift

    WHERE id = auth.uid()
    RETURNING * INTO v_worker;

    RETURN jsonb_build_object(
        'success', true,
        'is_available', v_worker.is_available,
        'emergency_online', v_worker.emergency_online,
        'emergency_available', v_worker.emergency_available,
        'availability_shift_start',
            v_worker.availability_shift_start,
        'emergency_hours', v_emergency
    );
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

CREATE OR REPLACE FUNCTION public.submit_booking_review(p_booking_id text, p_rating integer, p_comment text DEFAULT ''::text, p_tags text[] DEFAULT ARRAY[]::text[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
    v_booking public.bookings%ROWTYPE;
    v_comment text := btrim(COALESCE(p_comment, ''));
    v_tags text[] := COALESCE(p_tags, ARRAY[]::text[]);

    v_allowed_tags text[] := ARRAY[
        'well_mannered', 'punctual', 'professional',
        'well_spoken', 'skilled', 'clean_work',
        'good_value', 'friendly', 'late', 'rude',
        'unprofessional', 'poor_quality',
        'overcharged', 'untidy', 'other'
    ];
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Please sign in'
        );
    END IF;

    IF p_rating IS NULL OR p_rating NOT BETWEEN 1 AND 5 THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Rating must be between 1 and 5'
        );
    END IF;

    IF char_length(v_comment) > 2000 THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Review exceeds 2000 characters'
        );
    END IF;

    IF cardinality(v_tags) > 15 OR EXISTS (
        SELECT 1
        FROM unnest(v_tags) AS t(tag)
        WHERE tag IS NULL
           OR NOT (tag = ANY(v_allowed_tags))
    ) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Invalid review tags'
        );
    END IF;

    SELECT *
    INTO v_booking
    FROM public.bookings
    WHERE id = p_booking_id
      AND user_id = auth.uid()
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Booking not found'
        );
    END IF;

    IF v_booking.status IS DISTINCT FROM 'Completed'
       OR v_booking.worker_id IS NULL
    THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Only completed bookings can be reviewed'
        );
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.reviews
        WHERE booking_id = p_booking_id
    ) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This booking has already been reviewed'
        );
    END IF;

    INSERT INTO public.reviews (
        booking_id,
        user_id,
        worker_id,
        rating,
        comment,
        tags,
        created_at
    )
    VALUES (
        p_booking_id,
        auth.uid(),
        v_booking.worker_id,
        p_rating,
        v_comment,
        v_tags,
        now()
    );

    UPDATE public.bookings
    SET rated = true,
        review_rating = p_rating,
        review_comment = v_comment,
        reviewed_at = now()
    WHERE id = p_booking_id;

    RETURN jsonb_build_object('success', true);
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

    IF v_req.preferred_worker_id IS NOT NULL AND v_req.preferred_worker_id <> auth.uid() THEN
        RETURN jsonb_build_object('success', false, 'error', 'This request is reserved for another professional');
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

        IF NOT public.worker_shift_eligible(v_worker, v_req.is_emergency) THEN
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
    IF NOT public.is_worker_location_fresh(
                v_worker.current_lat,
                v_worker.current_lng,
                v_worker.location_updated_at
            )
       OR v_req.customer_lat IS NULL
       OR v_req.customer_lng IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Required location information is missing or outdated'
        );
    END IF;

    v_distance := public._haversine_km(
        v_worker.current_lat,
        v_worker.current_lng,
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

CREATE OR REPLACE FUNCTION public.sync_emergency_availability_tracking()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
    PERFORM public.initialize_emergency_shift_history();

    PERFORM public.sync_worker_availability_shifts();

    PERFORM public.monitor_emergency_worker_reachability();

    PERFORM public.finalize_emergency_shift_history();
END;
$function$;

CREATE OR REPLACE FUNCTION public.sync_emergency_disciplinary_ban()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE

    v_expiry timestamptz;

BEGIN

    IF NEW.decision <> 'confirmed' THEN
        RETURN NEW;
    END IF;


    v_expiry := CASE NEW.action_taken

        WHEN 'ban_12h'
        THEN NEW.reviewed_at + interval '12 hours'

        WHEN 'ban_72h_final_warning'
        THEN NEW.reviewed_at + interval '72 hours'

        ELSE NULL

    END;


    IF v_expiry IS NOT NULL THEN

        UPDATE public.workers

        SET emergency_disciplinary_banned_until =
            GREATEST(
                emergency_disciplinary_banned_until,
                v_expiry
            )

        WHERE id = NEW.worker_id;

    END IF;

    RETURN NEW;

END;
$function$;

CREATE OR REPLACE FUNCTION public.sync_worker_availability_shifts()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_shift timestamptz := public.current_availability_shift();
    v_emergency boolean := public.is_emergency_hours();
BEGIN
    UPDATE public.workers
    SET
        is_available = false,

        emergency_online = (
            v_emergency
            AND emergency_available IS TRUE
            AND lower(trim(skill)) IN ('electrician', 'plumber', 'locksmith', 'appliance repair', 'househelp', 'cleaner')
            AND verification_status = 'approved'
            AND (
                banned_until IS NULL
                OR banned_until <= now()
            )
        ) IS TRUE,

        availability_shift_start = v_shift

    WHERE availability_shift_start IS DISTINCT FROM v_shift;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_worker_location(p_lat double precision, p_lng double precision)
 RETURNS timestamp with time zone
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_worker_id uuid := auth.uid();
    v_updated_at timestamptz;
BEGIN
    IF v_worker_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required'
            USING ERRCODE = '42501';
    END IF;

    IF p_lat IS NULL
        OR p_lng IS NULL
        OR NOT (p_lat BETWEEN -90 AND 90)
        OR NOT (p_lng BETWEEN -180 AND 180)
    THEN
        RAISE EXCEPTION 'Invalid GPS coordinates'
            USING ERRCODE = '22023';
    END IF;

    UPDATE public.workers
    SET
        current_lat = p_lat,
        current_lng = p_lng,
        location_updated_at = clock_timestamp()
    WHERE id = v_worker_id
      AND verification_status = 'approved'
      AND (
          banned_until IS NULL
          OR banned_until <= now()
      )
    RETURNING location_updated_at
    INTO v_updated_at;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Worker is not eligible to update location'
            USING ERRCODE = '42501';
    END IF;

    RETURN v_updated_at;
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
          AND public.worker_currently_available(w)

          -- Matching service category.
          AND lower(trim(w.skill)) =
              lower(trim(p_category))

          -- Exclude suspended professionals.
          AND (
              w.banned_until IS NULL
              OR w.banned_until <= now()
          )

          -- Valid location information.
          AND public.is_worker_location_fresh(
                w.current_lat,
                w.current_lng,
                w.location_updated_at
            )
          AND p_lat IS NOT NULL
          AND p_lng IS NOT NULL

          -- Existing service radius restriction.
          AND public._haversine_km(
              w.current_lat,
              w.current_lng,
              p_lat,
              p_lng
          ) <= LEAST(
              COALESCE(w.radius, 0),
              10
          )
    );

$function$;

CREATE OR REPLACE FUNCTION public.worker_currently_available(p_worker workers)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
    SELECT public.worker_shift_eligible(
        p_worker,
        public.is_emergency_hours()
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
              AND public.worker_shift_eligible(w, v_req.is_emergency)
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
              AND public.is_worker_location_fresh(
                w.current_lat,
                w.current_lng,
                w.location_updated_at
            )
              AND v_req.customer_lat IS NOT NULL
              AND v_req.customer_lng IS NOT NULL
              AND public._haversine_km(
                  w.current_lat,
                  w.current_lng,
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

CREATE OR REPLACE FUNCTION public.worker_shift_eligible(p_worker workers, p_is_emergency boolean)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
    SELECT COALESCE(
        p_worker.verification_status = 'approved'

        AND (
            p_worker.banned_until IS NULL
            OR p_worker.banned_until <= now()
        )

        AND CASE
            WHEN p_is_emergency IS TRUE THEN

                public.is_emergency_hours()

                AND p_worker.emergency_available IS TRUE

                AND lower(trim(p_worker.skill))
                    IN ('electrician', 'plumber', 'locksmith', 'appliance repair', 'househelp', 'cleaner')

                AND CASE
                    WHEN p_worker.availability_shift_start
                        IS DISTINCT FROM
                        public.current_availability_shift()
                    THEN true
                    ELSE p_worker.emergency_online IS TRUE
                END

            ELSE

                NOT public.is_emergency_hours()

                AND p_worker.availability_shift_start
                    IS NOT DISTINCT FROM
                    public.current_availability_shift()

                AND p_worker.is_available IS TRUE

        END,
        false
    );
$function$;

ALTER FUNCTION public._haversine_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public._haversine_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public._haversine_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision) TO PUBLIC;
GRANT EXECUTE ON FUNCTION public._haversine_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision) TO postgres;
GRANT EXECUTE ON FUNCTION public._haversine_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision) TO anon;
GRANT EXECUTE ON FUNCTION public._haversine_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision) TO authenticated;
GRANT EXECUTE ON FUNCTION public._haversine_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision) TO service_role;

ALTER FUNCTION public.accept_booking(p_booking_id text) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.accept_booking(p_booking_id text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.accept_booking(p_booking_id text) TO postgres;
GRANT EXECUTE ON FUNCTION public.accept_booking(p_booking_id text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.accept_booking(p_booking_id text) TO service_role;

ALTER FUNCTION public.accept_quote(p_quote_id uuid, p_expected_amount integer) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.accept_quote(p_quote_id uuid, p_expected_amount integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.accept_quote(p_quote_id uuid, p_expected_amount integer) TO postgres;
GRANT EXECUTE ON FUNCTION public.accept_quote(p_quote_id uuid, p_expected_amount integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.accept_quote(p_quote_id uuid, p_expected_amount integer) TO service_role;

ALTER FUNCTION public.acknowledge_quickcoins_reward(p_booking_id text) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.acknowledge_quickcoins_reward(p_booking_id text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.acknowledge_quickcoins_reward(p_booking_id text) TO postgres;
GRANT EXECUTE ON FUNCTION public.acknowledge_quickcoins_reward(p_booking_id text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.acknowledge_quickcoins_reward(p_booking_id text) TO service_role;

ALTER FUNCTION public.activate_pass(p_campaign_id bigint) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.activate_pass(p_campaign_id bigint) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.activate_pass(p_campaign_id bigint) TO postgres;
GRANT EXECUTE ON FUNCTION public.activate_pass(p_campaign_id bigint) TO authenticated;
GRANT EXECUTE ON FUNCTION public.activate_pass(p_campaign_id bigint) TO service_role;

ALTER FUNCTION public.award_quickcoins(p_booking_id text) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.award_quickcoins(p_booking_id text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.award_quickcoins(p_booking_id text) TO postgres;
GRANT EXECUTE ON FUNCTION public.award_quickcoins(p_booking_id text) TO service_role;

ALTER FUNCTION public.can_read_quote_history(p_quote_id uuid) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.can_read_quote_history(p_quote_id uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.can_read_quote_history(p_quote_id uuid) TO postgres;
GRANT EXECUTE ON FUNCTION public.can_read_quote_history(p_quote_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_read_quote_history(p_quote_id uuid) TO service_role;

ALTER FUNCTION public.can_read_request_translation(p_request_id uuid, p_lang text) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.can_read_request_translation(p_request_id uuid, p_lang text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.can_read_request_translation(p_request_id uuid, p_lang text) TO postgres;
GRANT EXECUTE ON FUNCTION public.can_read_request_translation(p_request_id uuid, p_lang text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_read_request_translation(p_request_id uuid, p_lang text) TO service_role;

ALTER FUNCTION public.cancel_accepted_booking(p_booking_id text) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.cancel_accepted_booking(p_booking_id text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.cancel_accepted_booking(p_booking_id text) TO postgres;
GRANT EXECUTE ON FUNCTION public.cancel_accepted_booking(p_booking_id text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_accepted_booking(p_booking_id text) TO service_role;

ALTER FUNCTION public.cancel_booking_by_customer(p_booking_id text) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.cancel_booking_by_customer(p_booking_id text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.cancel_booking_by_customer(p_booking_id text) TO postgres;
GRANT EXECUTE ON FUNCTION public.cancel_booking_by_customer(p_booking_id text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_booking_by_customer(p_booking_id text) TO service_role;

ALTER FUNCTION public.cancel_request(p_request_id uuid) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.cancel_request(p_request_id uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.cancel_request(p_request_id uuid) TO postgres;
GRANT EXECUTE ON FUNCTION public.cancel_request(p_request_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_request(p_request_id uuid) TO service_role;

ALTER FUNCTION public.check_booking_otp_attempt(p_booking_id text, p_otp_type text, p_correct boolean) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.check_booking_otp_attempt(p_booking_id text, p_otp_type text, p_correct boolean) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.check_booking_otp_attempt(p_booking_id text, p_otp_type text, p_correct boolean) TO postgres;
GRANT EXECUTE ON FUNCTION public.check_booking_otp_attempt(p_booking_id text, p_otp_type text, p_correct boolean) TO service_role;

ALTER FUNCTION public.confirm_quote_booking(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.confirm_quote_booking(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.confirm_quote_booking(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer) TO postgres;
GRANT EXECUTE ON FUNCTION public.confirm_quote_booking(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_quote_booking(p_quote_id uuid, p_expected_amount integer, p_payment_method text, p_expected_total integer, p_pass_id bigint, p_coins_redeemed integer) TO service_role;

ALTER FUNCTION public.consume_pass_on_completion() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.consume_pass_on_completion() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.consume_pass_on_completion() TO postgres;
GRANT EXECUTE ON FUNCTION public.consume_pass_on_completion() TO service_role;

ALTER FUNCTION public.consume_pass_visit(p_booking_id text) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.consume_pass_visit(p_booking_id text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.consume_pass_visit(p_booking_id text) TO postgres;
GRANT EXECUTE ON FUNCTION public.consume_pass_visit(p_booking_id text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.consume_pass_visit(p_booking_id text) TO service_role;

ALTER FUNCTION public.counter_quote(p_quote_id uuid, p_offer integer, p_expected_amount integer) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.counter_quote(p_quote_id uuid, p_offer integer, p_expected_amount integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.counter_quote(p_quote_id uuid, p_offer integer, p_expected_amount integer) TO postgres;
GRANT EXECUTE ON FUNCTION public.counter_quote(p_quote_id uuid, p_offer integer, p_expected_amount integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.counter_quote(p_quote_id uuid, p_offer integer, p_expected_amount integer) TO service_role;

ALTER FUNCTION public.create_booking(p_id text, p_worker_id uuid, p_worker_role text, p_worker_emoji text, p_item_name text, p_is_emergency boolean, p_is_advance boolean, p_date text, p_time text, p_address text, p_notes text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_payment_method text, p_pass_id bigint, p_price integer, p_base_price integer, p_coins_redeemed integer, p_quantity integer, p_job_size text) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.create_booking(p_id text, p_worker_id uuid, p_worker_role text, p_worker_emoji text, p_item_name text, p_is_emergency boolean, p_is_advance boolean, p_date text, p_time text, p_address text, p_notes text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_payment_method text, p_pass_id bigint, p_price integer, p_base_price integer, p_coins_redeemed integer, p_quantity integer, p_job_size text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_booking(p_id text, p_worker_id uuid, p_worker_role text, p_worker_emoji text, p_item_name text, p_is_emergency boolean, p_is_advance boolean, p_date text, p_time text, p_address text, p_notes text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_payment_method text, p_pass_id bigint, p_price integer, p_base_price integer, p_coins_redeemed integer, p_quantity integer, p_job_size text) TO postgres;
GRANT EXECUTE ON FUNCTION public.create_booking(p_id text, p_worker_id uuid, p_worker_role text, p_worker_emoji text, p_item_name text, p_is_emergency boolean, p_is_advance boolean, p_date text, p_time text, p_address text, p_notes text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_payment_method text, p_pass_id bigint, p_price integer, p_base_price integer, p_coins_redeemed integer, p_quantity integer, p_job_size text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_booking(p_id text, p_worker_id uuid, p_worker_role text, p_worker_emoji text, p_item_name text, p_is_emergency boolean, p_is_advance boolean, p_date text, p_time text, p_address text, p_notes text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_payment_method text, p_pass_id bigint, p_price integer, p_base_price integer, p_coins_redeemed integer, p_quantity integer, p_job_size text) TO service_role;

ALTER FUNCTION public.create_next_recurring_request() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.create_next_recurring_request() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_next_recurring_request() TO postgres;
GRANT EXECUTE ON FUNCTION public.create_next_recurring_request() TO service_role;

ALTER FUNCTION public.credit_quickcoins_on_completion() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.credit_quickcoins_on_completion() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.credit_quickcoins_on_completion() TO postgres;
GRANT EXECUTE ON FUNCTION public.credit_quickcoins_on_completion() TO service_role;

ALTER FUNCTION public.current_availability_shift() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.current_availability_shift() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.current_availability_shift() TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_availability_shift() TO postgres;
GRANT EXECUTE ON FUNCTION public.current_availability_shift() TO anon;
GRANT EXECUTE ON FUNCTION public.current_availability_shift() TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_availability_shift() TO service_role;

ALTER FUNCTION public.customer_decline_quote(p_quote_id uuid) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.customer_decline_quote(p_quote_id uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.customer_decline_quote(p_quote_id uuid) TO postgres;
GRANT EXECUTE ON FUNCTION public.customer_decline_quote(p_quote_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.customer_decline_quote(p_quote_id uuid) TO service_role;

ALTER FUNCTION public.enforce_achievement_catalog() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.enforce_achievement_catalog() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.enforce_achievement_catalog() TO postgres;
GRANT EXECUTE ON FUNCTION public.enforce_achievement_catalog() TO service_role;

ALTER FUNCTION public.enforce_booking_insert_integrity() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.enforce_booking_insert_integrity() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.enforce_booking_insert_integrity() TO postgres;
GRANT EXECUTE ON FUNCTION public.enforce_booking_insert_integrity() TO service_role;

ALTER FUNCTION public.enforce_booking_insert_via_rpc() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.enforce_booking_insert_via_rpc() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.enforce_booking_insert_via_rpc() TO postgres;
GRANT EXECUTE ON FUNCTION public.enforce_booking_insert_via_rpc() TO service_role;

ALTER FUNCTION public.enforce_booking_update_boundaries() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.enforce_booking_update_boundaries() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.enforce_booking_update_boundaries() TO postgres;
GRANT EXECUTE ON FUNCTION public.enforce_booking_update_boundaries() TO service_role;

ALTER FUNCTION public.enforce_quote_price_limits() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.enforce_quote_price_limits() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.enforce_quote_price_limits() TO postgres;
GRANT EXECUTE ON FUNCTION public.enforce_quote_price_limits() TO service_role;

ALTER FUNCTION public.exclude_ineligible_emergency_shifts() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.exclude_ineligible_emergency_shifts() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.exclude_ineligible_emergency_shifts() TO postgres;
GRANT EXECUTE ON FUNCTION public.exclude_ineligible_emergency_shifts() TO service_role;

ALTER FUNCTION public.expected_base_price(p_skill text, p_service text, p_qty integer, p_emergency boolean, p_size text) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.expected_base_price(p_skill text, p_service text, p_qty integer, p_emergency boolean, p_size text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.expected_base_price(p_skill text, p_service text, p_qty integer, p_emergency boolean, p_size text) TO postgres;
GRANT EXECUTE ON FUNCTION public.expected_base_price(p_skill text, p_service text, p_qty integer, p_emergency boolean, p_size text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.expected_base_price(p_skill text, p_service text, p_qty integer, p_emergency boolean, p_size text) TO service_role;

ALTER FUNCTION public.finalize_emergency_shift_history() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.finalize_emergency_shift_history() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.finalize_emergency_shift_history() TO postgres;
GRANT EXECUTE ON FUNCTION public.finalize_emergency_shift_history() TO service_role;

ALTER FUNCTION public.get_available_jobs() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.get_available_jobs() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_available_jobs() TO postgres;
GRANT EXECUTE ON FUNCTION public.get_available_jobs() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_available_jobs() TO service_role;

ALTER FUNCTION public.get_customer_area_worker_distances(p_area_id bigint, p_role text, p_emergency_only boolean) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.get_customer_area_worker_distances(p_area_id bigint, p_role text, p_emergency_only boolean) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_customer_area_worker_distances(p_area_id bigint, p_role text, p_emergency_only boolean) TO postgres;
GRANT EXECUTE ON FUNCTION public.get_customer_area_worker_distances(p_area_id bigint, p_role text, p_emergency_only boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_customer_area_worker_distances(p_area_id bigint, p_role text, p_emergency_only boolean) TO service_role;

ALTER FUNCTION public.get_customer_quote_distances() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.get_customer_quote_distances() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_customer_quote_distances() TO postgres;
GRANT EXECUTE ON FUNCTION public.get_customer_quote_distances() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_customer_quote_distances() TO service_role;

ALTER FUNCTION public.get_customer_quote_route_points(p_quote_id uuid) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.get_customer_quote_route_points(p_quote_id uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_customer_quote_route_points(p_quote_id uuid) TO postgres;
GRANT EXECUTE ON FUNCTION public.get_customer_quote_route_points(p_quote_id uuid) TO service_role;

ALTER FUNCTION public.get_customer_requests() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.get_customer_requests() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_customer_requests() TO postgres;
GRANT EXECUTE ON FUNCTION public.get_customer_requests() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_customer_requests() TO service_role;

ALTER FUNCTION public.get_customer_worker_profiles(p_worker_ids uuid[], p_role text, p_available_only boolean) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.get_customer_worker_profiles(p_worker_ids uuid[], p_role text, p_available_only boolean) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_customer_worker_profiles(p_worker_ids uuid[], p_role text, p_available_only boolean) TO postgres;
GRANT EXECUTE ON FUNCTION public.get_customer_worker_profiles(p_worker_ids uuid[], p_role text, p_available_only boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_customer_worker_profiles(p_worker_ids uuid[], p_role text, p_available_only boolean) TO service_role;

ALTER FUNCTION public.get_customer_worker_stats(p_worker_ids uuid[]) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.get_customer_worker_stats(p_worker_ids uuid[]) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_customer_worker_stats(p_worker_ids uuid[]) TO postgres;
GRANT EXECUTE ON FUNCTION public.get_customer_worker_stats(p_worker_ids uuid[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_customer_worker_stats(p_worker_ids uuid[]) TO service_role;

ALTER FUNCTION public.get_emergency_disciplinary_state(p_worker_id uuid) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.get_emergency_disciplinary_state(p_worker_id uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_emergency_disciplinary_state(p_worker_id uuid) TO postgres;
GRANT EXECUTE ON FUNCTION public.get_emergency_disciplinary_state(p_worker_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_emergency_disciplinary_state(p_worker_id uuid) TO service_role;

ALTER FUNCTION public.get_my_booking_otps() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.get_my_booking_otps() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_my_booking_otps() TO postgres;
GRANT EXECUTE ON FUNCTION public.get_my_booking_otps() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_booking_otps() TO service_role;

ALTER FUNCTION public.get_private_quote_route_points(p_quote_id uuid, p_customer_id uuid) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.get_private_quote_route_points(p_quote_id uuid, p_customer_id uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_private_quote_route_points(p_quote_id uuid, p_customer_id uuid) TO postgres;
GRANT EXECUTE ON FUNCTION public.get_private_quote_route_points(p_quote_id uuid, p_customer_id uuid) TO service_role;

ALTER FUNCTION public.get_setting_num(p_key text, p_default numeric) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.get_setting_num(p_key text, p_default numeric) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_setting_num(p_key text, p_default numeric) TO postgres;
GRANT EXECUTE ON FUNCTION public.get_setting_num(p_key text, p_default numeric) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_setting_num(p_key text, p_default numeric) TO service_role;

ALTER FUNCTION public.get_worker_booking_customer_contacts(p_customer_ids uuid[]) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.get_worker_booking_customer_contacts(p_customer_ids uuid[]) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_worker_booking_customer_contacts(p_customer_ids uuid[]) TO postgres;
GRANT EXECUTE ON FUNCTION public.get_worker_booking_customer_contacts(p_customer_ids uuid[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_worker_booking_customer_contacts(p_customer_ids uuid[]) TO service_role;

ALTER FUNCTION public.get_worker_positive_tags() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.get_worker_positive_tags() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_worker_positive_tags() TO postgres;
GRANT EXECUTE ON FUNCTION public.get_worker_positive_tags() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_worker_positive_tags() TO service_role;

ALTER FUNCTION public.get_worker_requests() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.get_worker_requests() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_worker_requests() TO postgres;
GRANT EXECUTE ON FUNCTION public.get_worker_requests() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_worker_requests() TO service_role;

ALTER FUNCTION public.get_worker_stats(p_worker_id uuid) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.get_worker_stats(p_worker_id uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_worker_stats(p_worker_id uuid) TO postgres;
GRANT EXECUTE ON FUNCTION public.get_worker_stats(p_worker_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_worker_stats(p_worker_id uuid) TO service_role;

ALTER FUNCTION public.get_worker_stats_bulk(p_worker_ids uuid[]) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.get_worker_stats_bulk(p_worker_ids uuid[]) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_worker_stats_bulk(p_worker_ids uuid[]) TO postgres;
GRANT EXECUTE ON FUNCTION public.get_worker_stats_bulk(p_worker_ids uuid[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_worker_stats_bulk(p_worker_ids uuid[]) TO service_role;

ALTER FUNCTION public.guard_booking_lifecycle_update() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.guard_booking_lifecycle_update() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.guard_booking_lifecycle_update() TO postgres;
GRANT EXECUTE ON FUNCTION public.guard_booking_lifecycle_update() TO service_role;

ALTER FUNCTION public.guard_booking_recurrence() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.guard_booking_recurrence() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.guard_booking_recurrence() TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.guard_booking_recurrence() TO postgres;
GRANT EXECUTE ON FUNCTION public.guard_booking_recurrence() TO anon;
GRANT EXECUTE ON FUNCTION public.guard_booking_recurrence() TO authenticated;
GRANT EXECUTE ON FUNCTION public.guard_booking_recurrence() TO service_role;

ALTER FUNCTION public.guard_booking_review_update() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.guard_booking_review_update() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.guard_booking_review_update() TO postgres;
GRANT EXECUTE ON FUNCTION public.guard_booking_review_update() TO service_role;

ALTER FUNCTION public.handle_new_user() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO postgres;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;

ALTER FUNCTION public.handle_review_streak() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.handle_review_streak() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.handle_review_streak() TO postgres;
GRANT EXECUTE ON FUNCTION public.handle_review_streak() TO service_role;

ALTER FUNCTION public.initialize_emergency_shift_history() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.initialize_emergency_shift_history() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.initialize_emergency_shift_history() TO postgres;
GRANT EXECUTE ON FUNCTION public.initialize_emergency_shift_history() TO service_role;

ALTER FUNCTION public.is_admin() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.is_admin() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_admin() TO postgres;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO service_role;

ALTER FUNCTION public.is_emergency_hours() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.is_emergency_hours() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_emergency_hours() TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_emergency_hours() TO postgres;
GRANT EXECUTE ON FUNCTION public.is_emergency_hours() TO anon;
GRANT EXECUTE ON FUNCTION public.is_emergency_hours() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_emergency_hours() TO service_role;

ALTER FUNCTION public.is_request_owner(p_request_id uuid) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.is_request_owner(p_request_id uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_request_owner(p_request_id uuid) TO postgres;
GRANT EXECUTE ON FUNCTION public.is_request_owner(p_request_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_request_owner(p_request_id uuid) TO service_role;

ALTER FUNCTION public.is_worker_location_fresh(p_lat double precision, p_lng double precision, p_updated_at timestamp with time zone) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.is_worker_location_fresh(p_lat double precision, p_lng double precision, p_updated_at timestamp with time zone) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_worker_location_fresh(p_lat double precision, p_lng double precision, p_updated_at timestamp with time zone) TO postgres;
GRANT EXECUTE ON FUNCTION public.is_worker_location_fresh(p_lat double precision, p_lng double precision, p_updated_at timestamp with time zone) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_worker_location_fresh(p_lat double precision, p_lng double precision, p_updated_at timestamp with time zone) TO service_role;

ALTER FUNCTION public.log_emergency_toggle_change() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.log_emergency_toggle_change() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.log_emergency_toggle_change() TO postgres;
GRANT EXECUTE ON FUNCTION public.log_emergency_toggle_change() TO service_role;

ALTER FUNCTION public.monitor_emergency_worker_reachability() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.monitor_emergency_worker_reachability() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.monitor_emergency_worker_reachability() TO postgres;
GRANT EXECUTE ON FUNCTION public.monitor_emergency_worker_reachability() TO service_role;

ALTER FUNCTION public.normalize_phone(p text) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.normalize_phone(p text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.normalize_phone(p text) TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.normalize_phone(p text) TO postgres;
GRANT EXECUTE ON FUNCTION public.normalize_phone(p text) TO anon;
GRANT EXECUTE ON FUNCTION public.normalize_phone(p text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.normalize_phone(p text) TO service_role;

ALTER FUNCTION public.post_request(p_category text, p_description text, p_date text, p_time text, p_address text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_is_emergency boolean, p_payment_method text, p_recurrence text) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.post_request(p_category text, p_description text, p_date text, p_time text, p_address text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_is_emergency boolean, p_payment_method text, p_recurrence text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.post_request(p_category text, p_description text, p_date text, p_time text, p_address text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_is_emergency boolean, p_payment_method text, p_recurrence text) TO postgres;
GRANT EXECUTE ON FUNCTION public.post_request(p_category text, p_description text, p_date text, p_time text, p_address text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_is_emergency boolean, p_payment_method text, p_recurrence text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.post_request(p_category text, p_description text, p_date text, p_time text, p_address text, p_area_id bigint, p_customer_lat double precision, p_customer_lng double precision, p_is_emergency boolean, p_payment_method text, p_recurrence text) TO service_role;

ALTER FUNCTION public.preserve_active_worker_ban() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.preserve_active_worker_ban() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.preserve_active_worker_ban() TO postgres;
GRANT EXECUTE ON FUNCTION public.preserve_active_worker_ban() TO service_role;

ALTER FUNCTION public.prevent_admin_role_on_insert() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.prevent_admin_role_on_insert() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.prevent_admin_role_on_insert() TO postgres;
GRANT EXECUTE ON FUNCTION public.prevent_admin_role_on_insert() TO service_role;

ALTER FUNCTION public.prevent_cross_role_phone_reuse() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.prevent_cross_role_phone_reuse() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.prevent_cross_role_phone_reuse() TO postgres;
GRANT EXECUTE ON FUNCTION public.prevent_cross_role_phone_reuse() TO service_role;

ALTER FUNCTION public.prevent_direct_pass_tampering() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.prevent_direct_pass_tampering() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.prevent_direct_pass_tampering() TO postgres;
GRANT EXECUTE ON FUNCTION public.prevent_direct_pass_tampering() TO service_role;

ALTER FUNCTION public.prevent_past_scheduled_date() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.prevent_past_scheduled_date() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.prevent_past_scheduled_date() TO postgres;
GRANT EXECUTE ON FUNCTION public.prevent_past_scheduled_date() TO service_role;

ALTER FUNCTION public.prevent_quickcoins_tampering() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.prevent_quickcoins_tampering() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.prevent_quickcoins_tampering() TO postgres;
GRANT EXECUTE ON FUNCTION public.prevent_quickcoins_tampering() TO service_role;

ALTER FUNCTION public.prevent_role_self_escalation() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.prevent_role_self_escalation() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.prevent_role_self_escalation() TO postgres;
GRANT EXECUTE ON FUNCTION public.prevent_role_self_escalation() TO service_role;

ALTER FUNCTION public.prevent_worker_stat_tampering() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.prevent_worker_stat_tampering() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.prevent_worker_stat_tampering() TO postgres;
GRANT EXECUTE ON FUNCTION public.prevent_worker_stat_tampering() TO service_role;

ALTER FUNCTION public.protect_booking_immutable_fields() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.protect_booking_immutable_fields() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.protect_booking_immutable_fields() TO postgres;
GRANT EXECUTE ON FUNCTION public.protect_booking_immutable_fields() TO service_role;

ALTER FUNCTION public.protect_initial_disciplinary_ban() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.protect_initial_disciplinary_ban() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.protect_initial_disciplinary_ban() TO postgres;
GRANT EXECUTE ON FUNCTION public.protect_initial_disciplinary_ban() TO service_role;

ALTER FUNCTION public.protect_quickcoins_reward_fields() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.protect_quickcoins_reward_fields() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.protect_quickcoins_reward_fields() TO postgres;
GRANT EXECUTE ON FUNCTION public.protect_quickcoins_reward_fields() TO service_role;

ALTER FUNCTION public.protect_worker_current_location() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.protect_worker_current_location() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.protect_worker_current_location() TO postgres;
GRANT EXECUTE ON FUNCTION public.protect_worker_current_location() TO service_role;

ALTER FUNCTION public.protect_worker_emergency_revocation() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.protect_worker_emergency_revocation() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.protect_worker_emergency_revocation() TO postgres;
GRANT EXECUTE ON FUNCTION public.protect_worker_emergency_revocation() TO service_role;

ALTER FUNCTION public.protect_worker_initial_stats() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.protect_worker_initial_stats() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.protect_worker_initial_stats() TO postgres;
GRANT EXECUTE ON FUNCTION public.protect_worker_initial_stats() TO service_role;

ALTER FUNCTION public.protect_worker_sensitive_columns() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.protect_worker_sensitive_columns() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.protect_worker_sensitive_columns() TO postgres;
GRANT EXECUTE ON FUNCTION public.protect_worker_sensitive_columns() TO service_role;

ALTER FUNCTION public.protect_worker_shift_fields() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.protect_worker_shift_fields() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.protect_worker_shift_fields() TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.protect_worker_shift_fields() TO postgres;
GRANT EXECUTE ON FUNCTION public.protect_worker_shift_fields() TO anon;
GRANT EXECUTE ON FUNCTION public.protect_worker_shift_fields() TO authenticated;
GRANT EXECUTE ON FUNCTION public.protect_worker_shift_fields() TO service_role;

ALTER FUNCTION public.qf_guard_booking_history_hide() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.qf_guard_booking_history_hide() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_guard_booking_history_hide() TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.qf_guard_booking_history_hide() TO postgres;
GRANT EXECUTE ON FUNCTION public.qf_guard_booking_history_hide() TO anon;
GRANT EXECUTE ON FUNCTION public.qf_guard_booking_history_hide() TO authenticated;
GRANT EXECUTE ON FUNCTION public.qf_guard_booking_history_hide() TO service_role;

ALTER FUNCTION public.quickcoins_redemption_value(p_coins integer) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.quickcoins_redemption_value(p_coins integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.quickcoins_redemption_value(p_coins integer) TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.quickcoins_redemption_value(p_coins integer) TO postgres;
GRANT EXECUTE ON FUNCTION public.quickcoins_redemption_value(p_coins integer) TO anon;
GRANT EXECUTE ON FUNCTION public.quickcoins_redemption_value(p_coins integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.quickcoins_redemption_value(p_coins integer) TO service_role;

ALTER FUNCTION public.record_emergency_activity(p_worker_id uuid, p_event_type text, p_event_source text) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.record_emergency_activity(p_worker_id uuid, p_event_type text, p_event_source text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.record_emergency_activity(p_worker_id uuid, p_event_type text, p_event_source text) TO postgres;
GRANT EXECUTE ON FUNCTION public.record_emergency_activity(p_worker_id uuid, p_event_type text, p_event_source text) TO service_role;

ALTER FUNCTION public.record_quote_negotiation() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.record_quote_negotiation() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.record_quote_negotiation() TO postgres;
GRANT EXECUTE ON FUNCTION public.record_quote_negotiation() TO service_role;

ALTER FUNCTION public.record_worker_session_activity(p_event_type text) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.record_worker_session_activity(p_event_type text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.record_worker_session_activity(p_event_type text) TO postgres;
GRANT EXECUTE ON FUNCTION public.record_worker_session_activity(p_event_type text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_worker_session_activity(p_event_type text) TO service_role;

ALTER FUNCTION public.reinstate_emergency_eligibility(p_worker_id uuid, p_reason text) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.reinstate_emergency_eligibility(p_worker_id uuid, p_reason text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reinstate_emergency_eligibility(p_worker_id uuid, p_reason text) TO postgres;
GRANT EXECUTE ON FUNCTION public.reinstate_emergency_eligibility(p_worker_id uuid, p_reason text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reinstate_emergency_eligibility(p_worker_id uuid, p_reason text) TO service_role;

ALTER FUNCTION public.reject_booking(p_booking_id text) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.reject_booking(p_booking_id text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reject_booking(p_booking_id text) TO postgres;
GRANT EXECUTE ON FUNCTION public.reject_booking(p_booking_id text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reject_booking(p_booking_id text) TO service_role;

ALTER FUNCTION public.review_emergency_violation(p_shift_id uuid, p_decision text, p_reason text) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.review_emergency_violation(p_shift_id uuid, p_decision text, p_reason text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.review_emergency_violation(p_shift_id uuid, p_decision text, p_reason text) TO postgres;
GRANT EXECUTE ON FUNCTION public.review_emergency_violation(p_shift_id uuid, p_decision text, p_reason text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.review_emergency_violation(p_shift_id uuid, p_decision text, p_reason text) TO service_role;

ALTER FUNCTION public.set_worker_availability(p_emergency boolean, p_online boolean) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.set_worker_availability(p_emergency boolean, p_online boolean) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.set_worker_availability(p_emergency boolean, p_online boolean) TO postgres;
GRANT EXECUTE ON FUNCTION public.set_worker_availability(p_emergency boolean, p_online boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_worker_availability(p_emergency boolean, p_online boolean) TO service_role;

ALTER FUNCTION public.store_booking_private_otps() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.store_booking_private_otps() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.store_booking_private_otps() TO postgres;
GRANT EXECUTE ON FUNCTION public.store_booking_private_otps() TO service_role;

ALTER FUNCTION public.submit_booking_review(p_booking_id text, p_rating integer, p_comment text, p_tags text[]) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.submit_booking_review(p_booking_id text, p_rating integer, p_comment text, p_tags text[]) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.submit_booking_review(p_booking_id text, p_rating integer, p_comment text, p_tags text[]) TO postgres;
GRANT EXECUTE ON FUNCTION public.submit_booking_review(p_booking_id text, p_rating integer, p_comment text, p_tags text[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_booking_review(p_booking_id text, p_rating integer, p_comment text, p_tags text[]) TO service_role;

ALTER FUNCTION public.submit_quote(p_request_id uuid, p_amount integer) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.submit_quote(p_request_id uuid, p_amount integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.submit_quote(p_request_id uuid, p_amount integer) TO postgres;
GRANT EXECUTE ON FUNCTION public.submit_quote(p_request_id uuid, p_amount integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_quote(p_request_id uuid, p_amount integer) TO service_role;

ALTER FUNCTION public.sync_emergency_availability_tracking() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.sync_emergency_availability_tracking() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.sync_emergency_availability_tracking() TO postgres;
GRANT EXECUTE ON FUNCTION public.sync_emergency_availability_tracking() TO service_role;

ALTER FUNCTION public.sync_emergency_disciplinary_ban() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.sync_emergency_disciplinary_ban() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.sync_emergency_disciplinary_ban() TO postgres;
GRANT EXECUTE ON FUNCTION public.sync_emergency_disciplinary_ban() TO service_role;

ALTER FUNCTION public.sync_worker_availability_shifts() OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.sync_worker_availability_shifts() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.sync_worker_availability_shifts() TO postgres;
GRANT EXECUTE ON FUNCTION public.sync_worker_availability_shifts() TO service_role;

ALTER FUNCTION public.update_worker_location(p_lat double precision, p_lng double precision) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.update_worker_location(p_lat double precision, p_lng double precision) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.update_worker_location(p_lat double precision, p_lng double precision) TO postgres;
GRANT EXECUTE ON FUNCTION public.update_worker_location(p_lat double precision, p_lng double precision) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_worker_location(p_lat double precision, p_lng double precision) TO service_role;

ALTER FUNCTION public.verify_arrival_otp(p_booking_id text, p_entered_otp text) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.verify_arrival_otp(p_booking_id text, p_entered_otp text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.verify_arrival_otp(p_booking_id text, p_entered_otp text) TO postgres;
GRANT EXECUTE ON FUNCTION public.verify_arrival_otp(p_booking_id text, p_entered_otp text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_arrival_otp(p_booking_id text, p_entered_otp text) TO service_role;

ALTER FUNCTION public.verify_arrival_otp_customer(p_booking_id text, p_entered_otp text) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.verify_arrival_otp_customer(p_booking_id text, p_entered_otp text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.verify_arrival_otp_customer(p_booking_id text, p_entered_otp text) TO postgres;
GRANT EXECUTE ON FUNCTION public.verify_arrival_otp_customer(p_booking_id text, p_entered_otp text) TO service_role;

ALTER FUNCTION public.verify_completion_otp(p_booking_id text, p_entered_otp text) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.verify_completion_otp(p_booking_id text, p_entered_otp text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.verify_completion_otp(p_booking_id text, p_entered_otp text) TO postgres;
GRANT EXECUTE ON FUNCTION public.verify_completion_otp(p_booking_id text, p_entered_otp text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_completion_otp(p_booking_id text, p_entered_otp text) TO service_role;

ALTER FUNCTION public.verify_completion_otp_customer(p_booking_id text, p_entered_otp text) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.verify_completion_otp_customer(p_booking_id text, p_entered_otp text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.verify_completion_otp_customer(p_booking_id text, p_entered_otp text) TO postgres;
GRANT EXECUTE ON FUNCTION public.verify_completion_otp_customer(p_booking_id text, p_entered_otp text) TO service_role;

ALTER FUNCTION public.withdraw_quote(p_quote_id uuid) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.withdraw_quote(p_quote_id uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.withdraw_quote(p_quote_id uuid) TO postgres;
GRANT EXECUTE ON FUNCTION public.withdraw_quote(p_quote_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.withdraw_quote(p_quote_id uuid) TO service_role;

ALTER FUNCTION public.worker_can_see_request(p_category text, p_lat double precision, p_lng double precision) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.worker_can_see_request(p_category text, p_lat double precision, p_lng double precision) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.worker_can_see_request(p_category text, p_lat double precision, p_lng double precision) TO postgres;
GRANT EXECUTE ON FUNCTION public.worker_can_see_request(p_category text, p_lat double precision, p_lng double precision) TO authenticated;
GRANT EXECUTE ON FUNCTION public.worker_can_see_request(p_category text, p_lat double precision, p_lng double precision) TO service_role;

ALTER FUNCTION public.worker_currently_available(p_worker workers) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.worker_currently_available(p_worker workers) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.worker_currently_available(p_worker workers) TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.worker_currently_available(p_worker workers) TO postgres;
GRANT EXECUTE ON FUNCTION public.worker_currently_available(p_worker workers) TO anon;
GRANT EXECUTE ON FUNCTION public.worker_currently_available(p_worker workers) TO authenticated;
GRANT EXECUTE ON FUNCTION public.worker_currently_available(p_worker workers) TO service_role;

ALTER FUNCTION public.worker_has_quoted(p_request_id uuid) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.worker_has_quoted(p_request_id uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.worker_has_quoted(p_request_id uuid) TO postgres;
GRANT EXECUTE ON FUNCTION public.worker_has_quoted(p_request_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.worker_has_quoted(p_request_id uuid) TO service_role;

ALTER FUNCTION public.worker_matches_category(p_category text) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.worker_matches_category(p_category text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.worker_matches_category(p_category text) TO postgres;
GRANT EXECUTE ON FUNCTION public.worker_matches_category(p_category text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.worker_matches_category(p_category text) TO service_role;

ALTER FUNCTION public.worker_respond_quote(p_quote_id uuid, p_action text, p_expected_offer integer, p_new_amount integer) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.worker_respond_quote(p_quote_id uuid, p_action text, p_expected_offer integer, p_new_amount integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.worker_respond_quote(p_quote_id uuid, p_action text, p_expected_offer integer, p_new_amount integer) TO postgres;
GRANT EXECUTE ON FUNCTION public.worker_respond_quote(p_quote_id uuid, p_action text, p_expected_offer integer, p_new_amount integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.worker_respond_quote(p_quote_id uuid, p_action text, p_expected_offer integer, p_new_amount integer) TO service_role;

ALTER FUNCTION public.worker_shift_eligible(p_worker workers, p_is_emergency boolean) OWNER TO postgres;
REVOKE ALL PRIVILEGES ON FUNCTION public.worker_shift_eligible(p_worker workers, p_is_emergency boolean) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.worker_shift_eligible(p_worker workers, p_is_emergency boolean) TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.worker_shift_eligible(p_worker workers, p_is_emergency boolean) TO postgres;
GRANT EXECUTE ON FUNCTION public.worker_shift_eligible(p_worker workers, p_is_emergency boolean) TO anon;
GRANT EXECUTE ON FUNCTION public.worker_shift_eligible(p_worker workers, p_is_emergency boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.worker_shift_eligible(p_worker workers, p_is_emergency boolean) TO service_role;

CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user();

CREATE TRIGGER trg_create_next_recurring_request AFTER UPDATE OF status ON public.bookings FOR EACH ROW WHEN (((old.status IS DISTINCT FROM new.status) AND (new.status = 'Completed'::text))) EXECUTE FUNCTION create_next_recurring_request();

CREATE TRIGGER trg_enforce_booking_insert_integrity BEFORE INSERT ON public.bookings FOR EACH ROW EXECUTE FUNCTION enforce_booking_insert_integrity();

CREATE TRIGGER trg_enforce_booking_insert_via_rpc BEFORE INSERT ON public.bookings FOR EACH ROW EXECUTE FUNCTION enforce_booking_insert_via_rpc();

CREATE TRIGGER trg_enforce_booking_update_boundaries BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION enforce_booking_update_boundaries();

CREATE TRIGGER trg_guard_booking_lifecycle BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION guard_booking_lifecycle_update();

CREATE TRIGGER trg_guard_booking_recurrence BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION guard_booking_recurrence();

CREATE TRIGGER trg_guard_booking_review BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION guard_booking_review_update();

CREATE TRIGGER trg_prevent_past_scheduled_date BEFORE INSERT ON public.bookings FOR EACH ROW EXECUTE FUNCTION prevent_past_scheduled_date();

CREATE TRIGGER trg_protect_booking_immutable_fields BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION protect_booking_immutable_fields();

CREATE TRIGGER trg_protect_quickcoins_reward_fields BEFORE INSERT OR UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION protect_quickcoins_reward_fields();

CREATE TRIGGER trg_qf_guard_booking_history_hide BEFORE UPDATE OF hidden_by_user ON public.bookings FOR EACH ROW EXECUTE FUNCTION qf_guard_booking_history_hide();

CREATE TRIGGER trg_zz_credit_quickcoins_on_completion BEFORE UPDATE OF status ON public.bookings FOR EACH ROW WHEN (((old.status IS DISTINCT FROM new.status) AND (new.status = 'Completed'::text))) EXECUTE FUNCTION credit_quickcoins_on_completion();

CREATE TRIGGER trg_zz_store_booking_private_otps BEFORE INSERT ON public.bookings FOR EACH ROW EXECUTE FUNCTION store_booking_private_otps();

CREATE TRIGGER trg_zzz_consume_pass_on_completion BEFORE UPDATE OF status ON public.bookings FOR EACH ROW WHEN (((old.status IS DISTINCT FROM new.status) AND (new.status = 'Completed'::text))) EXECUTE FUNCTION consume_pass_on_completion();

CREATE TRIGGER trg_sync_emergency_disciplinary_ban AFTER INSERT ON public.emergency_disciplinary_records FOR EACH ROW EXECUTE FUNCTION sync_emergency_disciplinary_ban();

CREATE TRIGGER trg_enforce_quote_price_limits BEFORE UPDATE ON public.quotes FOR EACH ROW EXECUTE FUNCTION enforce_quote_price_limits();

CREATE TRIGGER trg_record_quote_negotiation AFTER INSERT OR UPDATE ON public.quotes FOR EACH ROW EXECUTE FUNCTION record_quote_negotiation();

CREATE TRIGGER trg_review_streak AFTER INSERT ON public.reviews FOR EACH ROW EXECUTE FUNCTION handle_review_streak();

CREATE TRIGGER trg_prevent_past_scheduled_date_sr BEFORE INSERT ON public.service_requests FOR EACH ROW EXECUTE FUNCTION prevent_past_scheduled_date();

CREATE TRIGGER trg_prevent_direct_pass_tampering BEFORE UPDATE ON public.user_passes FOR EACH ROW EXECUTE FUNCTION prevent_direct_pass_tampering();

CREATE TRIGGER trg_prevent_admin_role_on_insert BEFORE INSERT ON public.users FOR EACH ROW EXECUTE FUNCTION prevent_admin_role_on_insert();

CREATE TRIGGER trg_prevent_cross_role_phone_users BEFORE INSERT OR UPDATE OF phone ON public.users FOR EACH ROW EXECUTE FUNCTION prevent_cross_role_phone_reuse();

CREATE TRIGGER trg_prevent_quickcoins_tampering BEFORE INSERT OR UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION prevent_quickcoins_tampering();

CREATE TRIGGER trg_prevent_role_self_escalation BEFORE UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION prevent_role_self_escalation();

CREATE TRIGGER trg_enforce_achievement_catalog BEFORE INSERT ON public.worker_achievements FOR EACH ROW EXECUTE FUNCTION enforce_achievement_catalog();

CREATE TRIGGER trg_exclude_ineligible_emergency_shifts AFTER UPDATE OF verification_status, banned_until, emergency_available, skill ON public.workers FOR EACH ROW EXECUTE FUNCTION exclude_ineligible_emergency_shifts();

CREATE TRIGGER trg_log_emergency_toggle_change AFTER UPDATE OF emergency_online ON public.workers FOR EACH ROW WHEN ((old.emergency_online IS DISTINCT FROM new.emergency_online)) EXECUTE FUNCTION log_emergency_toggle_change();

CREATE TRIGGER trg_preserve_active_worker_ban BEFORE UPDATE OF banned_until, emergency_disciplinary_banned_until ON public.workers FOR EACH ROW EXECUTE FUNCTION preserve_active_worker_ban();

CREATE TRIGGER trg_prevent_cross_role_phone_workers BEFORE INSERT OR UPDATE OF phone ON public.workers FOR EACH ROW EXECUTE FUNCTION prevent_cross_role_phone_reuse();

CREATE TRIGGER trg_prevent_worker_stat_tampering BEFORE UPDATE ON public.workers FOR EACH ROW EXECUTE FUNCTION prevent_worker_stat_tampering();

CREATE TRIGGER trg_protect_initial_disciplinary_ban BEFORE INSERT ON public.workers FOR EACH ROW EXECUTE FUNCTION protect_initial_disciplinary_ban();

CREATE TRIGGER trg_protect_worker_current_location BEFORE INSERT OR UPDATE ON public.workers FOR EACH ROW EXECUTE FUNCTION protect_worker_current_location();

CREATE TRIGGER trg_protect_worker_emergency_revocation BEFORE INSERT OR UPDATE ON public.workers FOR EACH ROW EXECUTE FUNCTION protect_worker_emergency_revocation();

CREATE TRIGGER trg_protect_worker_initial_stats BEFORE INSERT ON public.workers FOR EACH ROW EXECUTE FUNCTION protect_worker_initial_stats();

CREATE TRIGGER trg_protect_worker_sensitive_columns BEFORE INSERT OR UPDATE ON public.workers FOR EACH ROW EXECUTE FUNCTION protect_worker_sensitive_columns();

CREATE TRIGGER trg_protect_worker_shift_fields BEFORE INSERT OR UPDATE ON public.workers FOR EACH ROW EXECUTE FUNCTION protect_worker_shift_fields();

-- POLICIES AND PERMISSIONS

CREATE POLICY "Admins can read their own row" ON public.admins AS PERMISSIVE FOR SELECT TO authenticated USING ((auth_user_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY app_settings_admin_write ON public.app_settings AS PERMISSIVE FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY app_settings_read ON public.app_settings AS PERMISSIVE FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow public read areas" ON public.areas AS PERMISSIVE FOR SELECT TO PUBLIC USING (true);

CREATE POLICY "Customers can update their own bookings" ON public.bookings AS PERMISSIVE FOR UPDATE TO authenticated USING ((auth.uid() = user_id)) WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Workers can update assigned bookings" ON public.bookings AS PERMISSIVE FOR UPDATE TO authenticated USING ((auth.uid() = worker_id)) WITH CHECK ((auth.uid() = worker_id));

CREATE POLICY admins_can_select_all_bookings ON public.bookings AS PERMISSIVE FOR SELECT TO authenticated USING (( SELECT is_admin() AS is_admin));

CREATE POLICY bookings_update ON public.bookings AS PERMISSIVE FOR UPDATE TO PUBLIC USING (((auth.uid() = user_id) OR (auth.uid() = worker_id)));

CREATE POLICY bookings_user_insert ON public.bookings AS PERMISSIVE FOR INSERT TO PUBLIC WITH CHECK (((auth.uid() = user_id) AND (status = 'Pending'::text) AND (current_setting('quickfix.trusted_write'::text, true) = 'true'::text)));

CREATE POLICY bookings_user_read ON public.bookings AS PERMISSIVE FOR SELECT TO PUBLIC USING ((auth.uid() = user_id));

CREATE POLICY bookings_worker_read ON public.bookings AS PERMISSIVE FOR SELECT TO PUBLIC USING ((auth.uid() = worker_id));

CREATE POLICY "worker update own booking location" ON public.bookings AS PERMISSIVE FOR UPDATE TO PUBLIC USING (((auth.uid())::text = (worker_id)::text));

CREATE POLICY "Active admins can delete campaigns" ON public.campaigns AS PERMISSIVE FOR DELETE TO authenticated USING (( SELECT is_admin() AS is_admin));

CREATE POLICY "Active admins can insert campaigns" ON public.campaigns AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (( SELECT is_admin() AS is_admin));

CREATE POLICY "Active admins can update campaigns" ON public.campaigns AS PERMISSIVE FOR UPDATE TO authenticated USING (( SELECT is_admin() AS is_admin)) WITH CHECK (( SELECT is_admin() AS is_admin));

CREATE POLICY "Active admins can view campaigns" ON public.campaigns AS PERMISSIVE FOR SELECT TO authenticated USING (( SELECT is_admin() AS is_admin));

CREATE POLICY "Admins can delete campaigns" ON public.campaigns AS PERMISSIVE FOR DELETE TO authenticated USING (( SELECT is_admin() AS is_admin));

CREATE POLICY "Admins can insert campaigns" ON public.campaigns AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (( SELECT is_admin() AS is_admin));

CREATE POLICY "Admins can update campaigns" ON public.campaigns AS PERMISSIVE FOR UPDATE TO authenticated USING (( SELECT is_admin() AS is_admin)) WITH CHECK (( SELECT is_admin() AS is_admin));

CREATE POLICY "Admins manage campaigns" ON public.campaigns AS PERMISSIVE FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY "Anyone can read active campaigns" ON public.campaigns AS PERMISSIVE FOR SELECT TO PUBLIC USING ((status = 'active'::text));

CREATE POLICY qf_customers_read_owned_pass_campaigns ON public.campaigns AS PERMISSIVE FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM user_passes up
  WHERE ((up.campaign_id = campaigns.id) AND (up.user_id = auth.uid())))));

CREATE POLICY admins_can_select_all_disputes ON public.disputes AS PERMISSIVE FOR SELECT TO authenticated USING (( SELECT is_admin() AS is_admin));

CREATE POLICY admins_can_update_disputes ON public.disputes AS PERMISSIVE FOR UPDATE TO authenticated USING (( SELECT is_admin() AS is_admin)) WITH CHECK (( SELECT is_admin() AS is_admin));

CREATE POLICY users_can_insert_own_disputes ON public.disputes AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((auth.uid() = user_id) AND (status = 'open'::text) AND (admin_note IS NULL) AND (resolved_at IS NULL) AND (EXISTS ( SELECT 1
   FROM bookings b
  WHERE ((b.id = disputes.booking_id) AND (b.user_id = auth.uid()) AND (NOT (b.worker_id IS DISTINCT FROM disputes.worker_id)))))));

CREATE POLICY users_can_select_own_disputes ON public.disputes AS PERMISSIVE FOR SELECT TO PUBLIC USING ((auth.uid() = user_id));

CREATE POLICY emergency_activity_admin_read ON public.emergency_activity_logs AS PERMISSIVE FOR SELECT TO authenticated USING (is_admin());

CREATE POLICY emergency_disciplinary_admin_read ON public.emergency_disciplinary_records AS PERMISSIVE FOR SELECT TO authenticated USING (is_admin());

CREATE POLICY emergency_disciplinary_worker_read ON public.emergency_disciplinary_records AS PERMISSIVE FOR SELECT TO authenticated USING ((worker_id = auth.uid()));

CREATE POLICY emergency_reinstatement_admin_read ON public.emergency_reinstatement_history AS PERMISSIVE FOR SELECT TO authenticated USING (is_admin());

CREATE POLICY emergency_shift_admin_read ON public.emergency_shift_history AS PERMISSIVE FOR SELECT TO authenticated USING (is_admin());

CREATE POLICY negotiation_history_read ON public.quote_negotiation_history AS PERMISSIVE FOR SELECT TO authenticated USING (can_read_quote_history(quote_id));

CREATE POLICY quotes_read ON public.quotes AS PERMISSIVE FOR SELECT TO authenticated USING (((worker_id = auth.uid()) OR is_request_owner(request_id) OR is_admin()));

CREATE POLICY rt_read ON public.request_translations AS PERMISSIVE FOR SELECT TO authenticated USING (can_read_request_translation(request_id, lang));

CREATE POLICY reviews_insert ON public.reviews AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (false);

CREATE POLICY reviews_read ON public.reviews AS PERMISSIVE FOR SELECT TO authenticated USING (((auth.uid() = user_id) OR (auth.uid() = worker_id) OR is_admin()));

CREATE POLICY reviews_select_own_or_admin ON public.reviews AS PERMISSIVE FOR SELECT TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) OR ( SELECT is_admin() AS is_admin)));

CREATE POLICY service_catalog_admin_write ON public.service_catalog AS PERMISSIVE FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY service_catalog_read ON public.service_catalog AS PERMISSIVE FOR SELECT TO authenticated USING (true);

CREATE POLICY sr_read ON public.service_requests AS PERMISSIVE FOR SELECT TO authenticated USING (((user_id = auth.uid()) OR is_admin()));

CREATE POLICY "Active admins can view all user passes" ON public.user_passes AS PERMISSIVE FOR SELECT TO authenticated USING (( SELECT is_admin() AS is_admin));

CREATE POLICY "Admins read all passes" ON public.user_passes AS PERMISSIVE FOR SELECT TO authenticated USING (is_admin());

CREATE POLICY "Prevent direct inserts - use activate_pass RPC" ON public.user_passes AS PERMISSIVE FOR INSERT TO PUBLIC WITH CHECK (false);

CREATE POLICY "Users can update their own passes" ON public.user_passes AS PERMISSIVE FOR UPDATE TO PUBLIC USING ((auth.uid() = user_id)) WITH CHECK ((auth.uid() = user_id));

CREATE POLICY "Users can view own passes" ON public.user_passes AS PERMISSIVE FOR SELECT TO PUBLIC USING ((auth.uid() = user_id));

CREATE POLICY "Users can view their own passes" ON public.user_passes AS PERMISSIVE FOR SELECT TO authenticated USING ((auth.uid() = user_id));

CREATE POLICY "Active admins can view all users" ON public.users AS PERMISSIVE FOR SELECT TO authenticated USING (( SELECT is_admin() AS is_admin));

CREATE POLICY "Admins read all users" ON public.users AS PERMISSIVE FOR SELECT TO authenticated USING (is_admin());

CREATE POLICY "Users can insert own row" ON public.users AS PERMISSIVE FOR INSERT TO PUBLIC WITH CHECK (((auth.uid() = id) AND (role = 'user'::text)));

CREATE POLICY "Users can read own row" ON public.users AS PERMISSIVE FOR SELECT TO PUBLIC USING ((auth.uid() = id));

CREATE POLICY "Users can update own row" ON public.users AS PERMISSIVE FOR UPDATE TO PUBLIC USING ((auth.uid() = id)) WITH CHECK ((auth.uid() = id));

CREATE POLICY admins_can_select_all_users ON public.users AS PERMISSIVE FOR SELECT TO authenticated USING (( SELECT is_admin() AS is_admin));

CREATE POLICY worker_achievements_insert ON public.worker_achievements AS PERMISSIVE FOR INSERT TO PUBLIC WITH CHECK ((auth.uid() = worker_id));

CREATE POLICY worker_achievements_select ON public.worker_achievements AS PERMISSIVE FOR SELECT TO authenticated USING (true);

CREATE POLICY admins_can_insert_worker_bans ON public.worker_bans AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (( SELECT is_admin() AS is_admin));

CREATE POLICY admins_can_select_worker_bans ON public.worker_bans AS PERMISSIVE FOR SELECT TO authenticated USING (( SELECT is_admin() AS is_admin));

CREATE POLICY admins_can_select_worker_bonuses ON public.worker_bonuses AS PERMISSIVE FOR SELECT TO authenticated USING (( SELECT is_admin() AS is_admin));

CREATE POLICY workers_can_select_own_bonuses ON public.worker_bonuses AS PERMISSIVE FOR SELECT TO PUBLIC USING ((auth.uid() = worker_id));

CREATE POLICY admins_can_update_any_worker ON public.workers AS PERMISSIVE FOR UPDATE TO authenticated USING (( SELECT is_admin() AS is_admin)) WITH CHECK (( SELECT is_admin() AS is_admin));

CREATE POLICY admins_can_update_worker_verification ON public.workers AS PERMISSIVE FOR UPDATE TO authenticated USING (( SELECT is_admin() AS is_admin)) WITH CHECK (( SELECT is_admin() AS is_admin));

CREATE POLICY workers_own_insert ON public.workers AS PERMISSIVE FOR INSERT TO PUBLIC WITH CHECK ((auth.uid() = id));

CREATE POLICY workers_read_own_or_admin ON public.workers AS PERMISSIVE FOR SELECT TO authenticated USING (((auth.uid() = id) OR is_admin()));

CREATE POLICY workers_update ON public.workers AS PERMISSIVE FOR UPDATE TO PUBLIC USING ((auth.uid() = id)) WITH CHECK ((auth.uid() = id));

REVOKE ALL PRIVILEGES ON TABLE public.admins FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.admins TO postgres;
GRANT INSERT ON TABLE public.admins TO postgres;
GRANT MAINTAIN ON TABLE public.admins TO postgres;
GRANT REFERENCES ON TABLE public.admins TO postgres;
GRANT SELECT ON TABLE public.admins TO postgres;
GRANT TRIGGER ON TABLE public.admins TO postgres;
GRANT TRUNCATE ON TABLE public.admins TO postgres;
GRANT UPDATE ON TABLE public.admins TO postgres;
GRANT MAINTAIN ON TABLE public.admins TO anon;
GRANT MAINTAIN ON TABLE public.admins TO authenticated;
GRANT SELECT ON TABLE public.admins TO authenticated;
GRANT DELETE ON TABLE public.admins TO service_role;
GRANT INSERT ON TABLE public.admins TO service_role;
GRANT MAINTAIN ON TABLE public.admins TO service_role;
GRANT REFERENCES ON TABLE public.admins TO service_role;
GRANT SELECT ON TABLE public.admins TO service_role;
GRANT TRIGGER ON TABLE public.admins TO service_role;
GRANT TRUNCATE ON TABLE public.admins TO service_role;
GRANT UPDATE ON TABLE public.admins TO service_role;

REVOKE ALL PRIVILEGES ON SEQUENCE public.admins_id_seq FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON SEQUENCE public.admins_id_seq TO postgres;
GRANT UPDATE ON SEQUENCE public.admins_id_seq TO postgres;
GRANT USAGE ON SEQUENCE public.admins_id_seq TO postgres;
GRANT SELECT ON SEQUENCE public.admins_id_seq TO anon;
GRANT UPDATE ON SEQUENCE public.admins_id_seq TO anon;
GRANT USAGE ON SEQUENCE public.admins_id_seq TO anon;
GRANT SELECT ON SEQUENCE public.admins_id_seq TO authenticated;
GRANT UPDATE ON SEQUENCE public.admins_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE public.admins_id_seq TO authenticated;
GRANT SELECT ON SEQUENCE public.admins_id_seq TO service_role;
GRANT UPDATE ON SEQUENCE public.admins_id_seq TO service_role;
GRANT USAGE ON SEQUENCE public.admins_id_seq TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.app_settings FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.app_settings TO postgres;
GRANT INSERT ON TABLE public.app_settings TO postgres;
GRANT MAINTAIN ON TABLE public.app_settings TO postgres;
GRANT REFERENCES ON TABLE public.app_settings TO postgres;
GRANT SELECT ON TABLE public.app_settings TO postgres;
GRANT TRIGGER ON TABLE public.app_settings TO postgres;
GRANT TRUNCATE ON TABLE public.app_settings TO postgres;
GRANT UPDATE ON TABLE public.app_settings TO postgres;
GRANT MAINTAIN ON TABLE public.app_settings TO anon;
GRANT DELETE ON TABLE public.app_settings TO authenticated;
GRANT INSERT ON TABLE public.app_settings TO authenticated;
GRANT MAINTAIN ON TABLE public.app_settings TO authenticated;
GRANT SELECT ON TABLE public.app_settings TO authenticated;
GRANT UPDATE ON TABLE public.app_settings TO authenticated;
GRANT DELETE ON TABLE public.app_settings TO service_role;
GRANT INSERT ON TABLE public.app_settings TO service_role;
GRANT MAINTAIN ON TABLE public.app_settings TO service_role;
GRANT REFERENCES ON TABLE public.app_settings TO service_role;
GRANT SELECT ON TABLE public.app_settings TO service_role;
GRANT TRIGGER ON TABLE public.app_settings TO service_role;
GRANT TRUNCATE ON TABLE public.app_settings TO service_role;
GRANT UPDATE ON TABLE public.app_settings TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.areas FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.areas TO postgres;
GRANT INSERT ON TABLE public.areas TO postgres;
GRANT MAINTAIN ON TABLE public.areas TO postgres;
GRANT REFERENCES ON TABLE public.areas TO postgres;
GRANT SELECT ON TABLE public.areas TO postgres;
GRANT TRIGGER ON TABLE public.areas TO postgres;
GRANT TRUNCATE ON TABLE public.areas TO postgres;
GRANT UPDATE ON TABLE public.areas TO postgres;
GRANT MAINTAIN ON TABLE public.areas TO anon;
GRANT SELECT ON TABLE public.areas TO anon;
GRANT MAINTAIN ON TABLE public.areas TO authenticated;
GRANT SELECT ON TABLE public.areas TO authenticated;
GRANT DELETE ON TABLE public.areas TO service_role;
GRANT INSERT ON TABLE public.areas TO service_role;
GRANT MAINTAIN ON TABLE public.areas TO service_role;
GRANT REFERENCES ON TABLE public.areas TO service_role;
GRANT SELECT ON TABLE public.areas TO service_role;
GRANT TRIGGER ON TABLE public.areas TO service_role;
GRANT TRUNCATE ON TABLE public.areas TO service_role;
GRANT UPDATE ON TABLE public.areas TO service_role;

REVOKE ALL PRIVILEGES ON SEQUENCE public.areas_id_seq FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON SEQUENCE public.areas_id_seq TO postgres;
GRANT UPDATE ON SEQUENCE public.areas_id_seq TO postgres;
GRANT USAGE ON SEQUENCE public.areas_id_seq TO postgres;
GRANT SELECT ON SEQUENCE public.areas_id_seq TO anon;
GRANT UPDATE ON SEQUENCE public.areas_id_seq TO anon;
GRANT USAGE ON SEQUENCE public.areas_id_seq TO anon;
GRANT SELECT ON SEQUENCE public.areas_id_seq TO authenticated;
GRANT UPDATE ON SEQUENCE public.areas_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE public.areas_id_seq TO authenticated;
GRANT SELECT ON SEQUENCE public.areas_id_seq TO service_role;
GRANT UPDATE ON SEQUENCE public.areas_id_seq TO service_role;
GRANT USAGE ON SEQUENCE public.areas_id_seq TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.booking_otp_attempts FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.booking_otp_attempts TO postgres;
GRANT INSERT ON TABLE public.booking_otp_attempts TO postgres;
GRANT MAINTAIN ON TABLE public.booking_otp_attempts TO postgres;
GRANT REFERENCES ON TABLE public.booking_otp_attempts TO postgres;
GRANT SELECT ON TABLE public.booking_otp_attempts TO postgres;
GRANT TRIGGER ON TABLE public.booking_otp_attempts TO postgres;
GRANT TRUNCATE ON TABLE public.booking_otp_attempts TO postgres;
GRANT UPDATE ON TABLE public.booking_otp_attempts TO postgres;
GRANT DELETE ON TABLE public.booking_otp_attempts TO service_role;
GRANT INSERT ON TABLE public.booking_otp_attempts TO service_role;
GRANT MAINTAIN ON TABLE public.booking_otp_attempts TO service_role;
GRANT REFERENCES ON TABLE public.booking_otp_attempts TO service_role;
GRANT SELECT ON TABLE public.booking_otp_attempts TO service_role;
GRANT TRIGGER ON TABLE public.booking_otp_attempts TO service_role;
GRANT TRUNCATE ON TABLE public.booking_otp_attempts TO service_role;
GRANT UPDATE ON TABLE public.booking_otp_attempts TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.booking_private_otps FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.booking_private_otps TO postgres;
GRANT INSERT ON TABLE public.booking_private_otps TO postgres;
GRANT MAINTAIN ON TABLE public.booking_private_otps TO postgres;
GRANT REFERENCES ON TABLE public.booking_private_otps TO postgres;
GRANT SELECT ON TABLE public.booking_private_otps TO postgres;
GRANT TRIGGER ON TABLE public.booking_private_otps TO postgres;
GRANT TRUNCATE ON TABLE public.booking_private_otps TO postgres;
GRANT UPDATE ON TABLE public.booking_private_otps TO postgres;
GRANT DELETE ON TABLE public.booking_private_otps TO service_role;
GRANT INSERT ON TABLE public.booking_private_otps TO service_role;
GRANT MAINTAIN ON TABLE public.booking_private_otps TO service_role;
GRANT REFERENCES ON TABLE public.booking_private_otps TO service_role;
GRANT SELECT ON TABLE public.booking_private_otps TO service_role;
GRANT TRIGGER ON TABLE public.booking_private_otps TO service_role;
GRANT TRUNCATE ON TABLE public.booking_private_otps TO service_role;
GRANT UPDATE ON TABLE public.booking_private_otps TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.bookings FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.bookings TO postgres;
GRANT INSERT ON TABLE public.bookings TO postgres;
GRANT MAINTAIN ON TABLE public.bookings TO postgres;
GRANT REFERENCES ON TABLE public.bookings TO postgres;
GRANT SELECT ON TABLE public.bookings TO postgres;
GRANT TRIGGER ON TABLE public.bookings TO postgres;
GRANT TRUNCATE ON TABLE public.bookings TO postgres;
GRANT UPDATE ON TABLE public.bookings TO postgres;
GRANT MAINTAIN ON TABLE public.bookings TO anon;
GRANT MAINTAIN ON TABLE public.bookings TO authenticated;
GRANT SELECT ON TABLE public.bookings TO authenticated;
GRANT UPDATE ON TABLE public.bookings TO authenticated;
GRANT DELETE ON TABLE public.bookings TO service_role;
GRANT INSERT ON TABLE public.bookings TO service_role;
GRANT MAINTAIN ON TABLE public.bookings TO service_role;
GRANT REFERENCES ON TABLE public.bookings TO service_role;
GRANT SELECT ON TABLE public.bookings TO service_role;
GRANT TRIGGER ON TABLE public.bookings TO service_role;
GRANT TRUNCATE ON TABLE public.bookings TO service_role;
GRANT UPDATE ON TABLE public.bookings TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.campaigns FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.campaigns TO postgres;
GRANT INSERT ON TABLE public.campaigns TO postgres;
GRANT MAINTAIN ON TABLE public.campaigns TO postgres;
GRANT REFERENCES ON TABLE public.campaigns TO postgres;
GRANT SELECT ON TABLE public.campaigns TO postgres;
GRANT TRIGGER ON TABLE public.campaigns TO postgres;
GRANT TRUNCATE ON TABLE public.campaigns TO postgres;
GRANT UPDATE ON TABLE public.campaigns TO postgres;
GRANT MAINTAIN ON TABLE public.campaigns TO anon;
GRANT SELECT ON TABLE public.campaigns TO anon;
GRANT DELETE ON TABLE public.campaigns TO authenticated;
GRANT INSERT ON TABLE public.campaigns TO authenticated;
GRANT MAINTAIN ON TABLE public.campaigns TO authenticated;
GRANT SELECT ON TABLE public.campaigns TO authenticated;
GRANT UPDATE ON TABLE public.campaigns TO authenticated;
GRANT DELETE ON TABLE public.campaigns TO service_role;
GRANT INSERT ON TABLE public.campaigns TO service_role;
GRANT MAINTAIN ON TABLE public.campaigns TO service_role;
GRANT REFERENCES ON TABLE public.campaigns TO service_role;
GRANT SELECT ON TABLE public.campaigns TO service_role;
GRANT TRIGGER ON TABLE public.campaigns TO service_role;
GRANT TRUNCATE ON TABLE public.campaigns TO service_role;
GRANT UPDATE ON TABLE public.campaigns TO service_role;

REVOKE ALL PRIVILEGES ON SEQUENCE public.campaigns_id_seq FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON SEQUENCE public.campaigns_id_seq TO postgres;
GRANT UPDATE ON SEQUENCE public.campaigns_id_seq TO postgres;
GRANT USAGE ON SEQUENCE public.campaigns_id_seq TO postgres;
GRANT SELECT ON SEQUENCE public.campaigns_id_seq TO anon;
GRANT UPDATE ON SEQUENCE public.campaigns_id_seq TO anon;
GRANT USAGE ON SEQUENCE public.campaigns_id_seq TO anon;
GRANT SELECT ON SEQUENCE public.campaigns_id_seq TO authenticated;
GRANT UPDATE ON SEQUENCE public.campaigns_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE public.campaigns_id_seq TO authenticated;
GRANT SELECT ON SEQUENCE public.campaigns_id_seq TO service_role;
GRANT UPDATE ON SEQUENCE public.campaigns_id_seq TO service_role;
GRANT USAGE ON SEQUENCE public.campaigns_id_seq TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.disputes FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.disputes TO postgres;
GRANT INSERT ON TABLE public.disputes TO postgres;
GRANT MAINTAIN ON TABLE public.disputes TO postgres;
GRANT REFERENCES ON TABLE public.disputes TO postgres;
GRANT SELECT ON TABLE public.disputes TO postgres;
GRANT TRIGGER ON TABLE public.disputes TO postgres;
GRANT TRUNCATE ON TABLE public.disputes TO postgres;
GRANT UPDATE ON TABLE public.disputes TO postgres;
GRANT MAINTAIN ON TABLE public.disputes TO anon;
GRANT DELETE ON TABLE public.disputes TO authenticated;
GRANT MAINTAIN ON TABLE public.disputes TO authenticated;
GRANT SELECT ON TABLE public.disputes TO authenticated;
GRANT UPDATE ON TABLE public.disputes TO authenticated;
GRANT DELETE ON TABLE public.disputes TO service_role;
GRANT INSERT ON TABLE public.disputes TO service_role;
GRANT MAINTAIN ON TABLE public.disputes TO service_role;
GRANT REFERENCES ON TABLE public.disputes TO service_role;
GRANT SELECT ON TABLE public.disputes TO service_role;
GRANT TRIGGER ON TABLE public.disputes TO service_role;
GRANT TRUNCATE ON TABLE public.disputes TO service_role;
GRANT UPDATE ON TABLE public.disputes TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.emergency_activity_logs FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.emergency_activity_logs TO postgres;
GRANT INSERT ON TABLE public.emergency_activity_logs TO postgres;
GRANT MAINTAIN ON TABLE public.emergency_activity_logs TO postgres;
GRANT REFERENCES ON TABLE public.emergency_activity_logs TO postgres;
GRANT SELECT ON TABLE public.emergency_activity_logs TO postgres;
GRANT TRIGGER ON TABLE public.emergency_activity_logs TO postgres;
GRANT TRUNCATE ON TABLE public.emergency_activity_logs TO postgres;
GRANT UPDATE ON TABLE public.emergency_activity_logs TO postgres;
GRANT SELECT ON TABLE public.emergency_activity_logs TO authenticated;
GRANT DELETE ON TABLE public.emergency_activity_logs TO service_role;
GRANT INSERT ON TABLE public.emergency_activity_logs TO service_role;
GRANT MAINTAIN ON TABLE public.emergency_activity_logs TO service_role;
GRANT REFERENCES ON TABLE public.emergency_activity_logs TO service_role;
GRANT SELECT ON TABLE public.emergency_activity_logs TO service_role;
GRANT TRIGGER ON TABLE public.emergency_activity_logs TO service_role;
GRANT TRUNCATE ON TABLE public.emergency_activity_logs TO service_role;
GRANT UPDATE ON TABLE public.emergency_activity_logs TO service_role;

REVOKE ALL PRIVILEGES ON SEQUENCE public.emergency_activity_logs_id_seq FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON SEQUENCE public.emergency_activity_logs_id_seq TO postgres;
GRANT UPDATE ON SEQUENCE public.emergency_activity_logs_id_seq TO postgres;
GRANT USAGE ON SEQUENCE public.emergency_activity_logs_id_seq TO postgres;
GRANT SELECT ON SEQUENCE public.emergency_activity_logs_id_seq TO anon;
GRANT UPDATE ON SEQUENCE public.emergency_activity_logs_id_seq TO anon;
GRANT USAGE ON SEQUENCE public.emergency_activity_logs_id_seq TO anon;
GRANT SELECT ON SEQUENCE public.emergency_activity_logs_id_seq TO authenticated;
GRANT UPDATE ON SEQUENCE public.emergency_activity_logs_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE public.emergency_activity_logs_id_seq TO authenticated;
GRANT SELECT ON SEQUENCE public.emergency_activity_logs_id_seq TO service_role;
GRANT UPDATE ON SEQUENCE public.emergency_activity_logs_id_seq TO service_role;
GRANT USAGE ON SEQUENCE public.emergency_activity_logs_id_seq TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.emergency_disciplinary_records FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.emergency_disciplinary_records TO postgres;
GRANT INSERT ON TABLE public.emergency_disciplinary_records TO postgres;
GRANT MAINTAIN ON TABLE public.emergency_disciplinary_records TO postgres;
GRANT REFERENCES ON TABLE public.emergency_disciplinary_records TO postgres;
GRANT SELECT ON TABLE public.emergency_disciplinary_records TO postgres;
GRANT TRIGGER ON TABLE public.emergency_disciplinary_records TO postgres;
GRANT TRUNCATE ON TABLE public.emergency_disciplinary_records TO postgres;
GRANT UPDATE ON TABLE public.emergency_disciplinary_records TO postgres;
GRANT SELECT ON TABLE public.emergency_disciplinary_records TO authenticated;
GRANT DELETE ON TABLE public.emergency_disciplinary_records TO service_role;
GRANT INSERT ON TABLE public.emergency_disciplinary_records TO service_role;
GRANT MAINTAIN ON TABLE public.emergency_disciplinary_records TO service_role;
GRANT REFERENCES ON TABLE public.emergency_disciplinary_records TO service_role;
GRANT SELECT ON TABLE public.emergency_disciplinary_records TO service_role;
GRANT TRIGGER ON TABLE public.emergency_disciplinary_records TO service_role;
GRANT TRUNCATE ON TABLE public.emergency_disciplinary_records TO service_role;
GRANT UPDATE ON TABLE public.emergency_disciplinary_records TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.emergency_reinstatement_history FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.emergency_reinstatement_history TO postgres;
GRANT INSERT ON TABLE public.emergency_reinstatement_history TO postgres;
GRANT MAINTAIN ON TABLE public.emergency_reinstatement_history TO postgres;
GRANT REFERENCES ON TABLE public.emergency_reinstatement_history TO postgres;
GRANT SELECT ON TABLE public.emergency_reinstatement_history TO postgres;
GRANT TRIGGER ON TABLE public.emergency_reinstatement_history TO postgres;
GRANT TRUNCATE ON TABLE public.emergency_reinstatement_history TO postgres;
GRANT UPDATE ON TABLE public.emergency_reinstatement_history TO postgres;
GRANT SELECT ON TABLE public.emergency_reinstatement_history TO authenticated;
GRANT DELETE ON TABLE public.emergency_reinstatement_history TO service_role;
GRANT INSERT ON TABLE public.emergency_reinstatement_history TO service_role;
GRANT MAINTAIN ON TABLE public.emergency_reinstatement_history TO service_role;
GRANT REFERENCES ON TABLE public.emergency_reinstatement_history TO service_role;
GRANT SELECT ON TABLE public.emergency_reinstatement_history TO service_role;
GRANT TRIGGER ON TABLE public.emergency_reinstatement_history TO service_role;
GRANT TRUNCATE ON TABLE public.emergency_reinstatement_history TO service_role;
GRANT UPDATE ON TABLE public.emergency_reinstatement_history TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.emergency_shift_history FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.emergency_shift_history TO postgres;
GRANT INSERT ON TABLE public.emergency_shift_history TO postgres;
GRANT MAINTAIN ON TABLE public.emergency_shift_history TO postgres;
GRANT REFERENCES ON TABLE public.emergency_shift_history TO postgres;
GRANT SELECT ON TABLE public.emergency_shift_history TO postgres;
GRANT TRIGGER ON TABLE public.emergency_shift_history TO postgres;
GRANT TRUNCATE ON TABLE public.emergency_shift_history TO postgres;
GRANT UPDATE ON TABLE public.emergency_shift_history TO postgres;
GRANT SELECT ON TABLE public.emergency_shift_history TO authenticated;
GRANT DELETE ON TABLE public.emergency_shift_history TO service_role;
GRANT INSERT ON TABLE public.emergency_shift_history TO service_role;
GRANT MAINTAIN ON TABLE public.emergency_shift_history TO service_role;
GRANT REFERENCES ON TABLE public.emergency_shift_history TO service_role;
GRANT SELECT ON TABLE public.emergency_shift_history TO service_role;
GRANT TRIGGER ON TABLE public.emergency_shift_history TO service_role;
GRANT TRUNCATE ON TABLE public.emergency_shift_history TO service_role;
GRANT UPDATE ON TABLE public.emergency_shift_history TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.quote_negotiation_history FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.quote_negotiation_history TO postgres;
GRANT INSERT ON TABLE public.quote_negotiation_history TO postgres;
GRANT MAINTAIN ON TABLE public.quote_negotiation_history TO postgres;
GRANT REFERENCES ON TABLE public.quote_negotiation_history TO postgres;
GRANT SELECT ON TABLE public.quote_negotiation_history TO postgres;
GRANT TRIGGER ON TABLE public.quote_negotiation_history TO postgres;
GRANT TRUNCATE ON TABLE public.quote_negotiation_history TO postgres;
GRANT UPDATE ON TABLE public.quote_negotiation_history TO postgres;
GRANT SELECT ON TABLE public.quote_negotiation_history TO authenticated;
GRANT DELETE ON TABLE public.quote_negotiation_history TO service_role;
GRANT INSERT ON TABLE public.quote_negotiation_history TO service_role;
GRANT MAINTAIN ON TABLE public.quote_negotiation_history TO service_role;
GRANT REFERENCES ON TABLE public.quote_negotiation_history TO service_role;
GRANT SELECT ON TABLE public.quote_negotiation_history TO service_role;
GRANT TRIGGER ON TABLE public.quote_negotiation_history TO service_role;
GRANT TRUNCATE ON TABLE public.quote_negotiation_history TO service_role;
GRANT UPDATE ON TABLE public.quote_negotiation_history TO service_role;

REVOKE ALL PRIVILEGES ON SEQUENCE public.quote_negotiation_history_id_seq FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON SEQUENCE public.quote_negotiation_history_id_seq TO postgres;
GRANT UPDATE ON SEQUENCE public.quote_negotiation_history_id_seq TO postgres;
GRANT USAGE ON SEQUENCE public.quote_negotiation_history_id_seq TO postgres;
GRANT SELECT ON SEQUENCE public.quote_negotiation_history_id_seq TO anon;
GRANT UPDATE ON SEQUENCE public.quote_negotiation_history_id_seq TO anon;
GRANT USAGE ON SEQUENCE public.quote_negotiation_history_id_seq TO anon;
GRANT SELECT ON SEQUENCE public.quote_negotiation_history_id_seq TO authenticated;
GRANT UPDATE ON SEQUENCE public.quote_negotiation_history_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE public.quote_negotiation_history_id_seq TO authenticated;
GRANT SELECT ON SEQUENCE public.quote_negotiation_history_id_seq TO service_role;
GRANT UPDATE ON SEQUENCE public.quote_negotiation_history_id_seq TO service_role;
GRANT USAGE ON SEQUENCE public.quote_negotiation_history_id_seq TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.quotes FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.quotes TO postgres;
GRANT INSERT ON TABLE public.quotes TO postgres;
GRANT MAINTAIN ON TABLE public.quotes TO postgres;
GRANT REFERENCES ON TABLE public.quotes TO postgres;
GRANT SELECT ON TABLE public.quotes TO postgres;
GRANT TRIGGER ON TABLE public.quotes TO postgres;
GRANT TRUNCATE ON TABLE public.quotes TO postgres;
GRANT UPDATE ON TABLE public.quotes TO postgres;
GRANT MAINTAIN ON TABLE public.quotes TO anon;
GRANT MAINTAIN ON TABLE public.quotes TO authenticated;
GRANT SELECT ON TABLE public.quotes TO authenticated;
GRANT DELETE ON TABLE public.quotes TO service_role;
GRANT INSERT ON TABLE public.quotes TO service_role;
GRANT MAINTAIN ON TABLE public.quotes TO service_role;
GRANT REFERENCES ON TABLE public.quotes TO service_role;
GRANT SELECT ON TABLE public.quotes TO service_role;
GRANT TRIGGER ON TABLE public.quotes TO service_role;
GRANT TRUNCATE ON TABLE public.quotes TO service_role;
GRANT UPDATE ON TABLE public.quotes TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.request_translations FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.request_translations TO postgres;
GRANT INSERT ON TABLE public.request_translations TO postgres;
GRANT MAINTAIN ON TABLE public.request_translations TO postgres;
GRANT REFERENCES ON TABLE public.request_translations TO postgres;
GRANT SELECT ON TABLE public.request_translations TO postgres;
GRANT TRIGGER ON TABLE public.request_translations TO postgres;
GRANT TRUNCATE ON TABLE public.request_translations TO postgres;
GRANT UPDATE ON TABLE public.request_translations TO postgres;
GRANT MAINTAIN ON TABLE public.request_translations TO anon;
GRANT MAINTAIN ON TABLE public.request_translations TO authenticated;
GRANT SELECT ON TABLE public.request_translations TO authenticated;
GRANT DELETE ON TABLE public.request_translations TO service_role;
GRANT INSERT ON TABLE public.request_translations TO service_role;
GRANT MAINTAIN ON TABLE public.request_translations TO service_role;
GRANT REFERENCES ON TABLE public.request_translations TO service_role;
GRANT SELECT ON TABLE public.request_translations TO service_role;
GRANT TRIGGER ON TABLE public.request_translations TO service_role;
GRANT TRUNCATE ON TABLE public.request_translations TO service_role;
GRANT UPDATE ON TABLE public.request_translations TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.reviews FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.reviews TO postgres;
GRANT INSERT ON TABLE public.reviews TO postgres;
GRANT MAINTAIN ON TABLE public.reviews TO postgres;
GRANT REFERENCES ON TABLE public.reviews TO postgres;
GRANT SELECT ON TABLE public.reviews TO postgres;
GRANT TRIGGER ON TABLE public.reviews TO postgres;
GRANT TRUNCATE ON TABLE public.reviews TO postgres;
GRANT UPDATE ON TABLE public.reviews TO postgres;
GRANT MAINTAIN ON TABLE public.reviews TO anon;
GRANT MAINTAIN ON TABLE public.reviews TO authenticated;
GRANT SELECT ON TABLE public.reviews TO authenticated;
GRANT DELETE ON TABLE public.reviews TO service_role;
GRANT INSERT ON TABLE public.reviews TO service_role;
GRANT MAINTAIN ON TABLE public.reviews TO service_role;
GRANT REFERENCES ON TABLE public.reviews TO service_role;
GRANT SELECT ON TABLE public.reviews TO service_role;
GRANT TRIGGER ON TABLE public.reviews TO service_role;
GRANT TRUNCATE ON TABLE public.reviews TO service_role;
GRANT UPDATE ON TABLE public.reviews TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.service_catalog FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.service_catalog TO postgres;
GRANT INSERT ON TABLE public.service_catalog TO postgres;
GRANT MAINTAIN ON TABLE public.service_catalog TO postgres;
GRANT REFERENCES ON TABLE public.service_catalog TO postgres;
GRANT SELECT ON TABLE public.service_catalog TO postgres;
GRANT TRIGGER ON TABLE public.service_catalog TO postgres;
GRANT TRUNCATE ON TABLE public.service_catalog TO postgres;
GRANT UPDATE ON TABLE public.service_catalog TO postgres;
GRANT MAINTAIN ON TABLE public.service_catalog TO anon;
GRANT DELETE ON TABLE public.service_catalog TO authenticated;
GRANT INSERT ON TABLE public.service_catalog TO authenticated;
GRANT MAINTAIN ON TABLE public.service_catalog TO authenticated;
GRANT SELECT ON TABLE public.service_catalog TO authenticated;
GRANT UPDATE ON TABLE public.service_catalog TO authenticated;
GRANT DELETE ON TABLE public.service_catalog TO service_role;
GRANT INSERT ON TABLE public.service_catalog TO service_role;
GRANT MAINTAIN ON TABLE public.service_catalog TO service_role;
GRANT REFERENCES ON TABLE public.service_catalog TO service_role;
GRANT SELECT ON TABLE public.service_catalog TO service_role;
GRANT TRIGGER ON TABLE public.service_catalog TO service_role;
GRANT TRUNCATE ON TABLE public.service_catalog TO service_role;
GRANT UPDATE ON TABLE public.service_catalog TO service_role;

REVOKE ALL PRIVILEGES ON SEQUENCE public.service_catalog_id_seq FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON SEQUENCE public.service_catalog_id_seq TO postgres;
GRANT UPDATE ON SEQUENCE public.service_catalog_id_seq TO postgres;
GRANT USAGE ON SEQUENCE public.service_catalog_id_seq TO postgres;
GRANT SELECT ON SEQUENCE public.service_catalog_id_seq TO anon;
GRANT UPDATE ON SEQUENCE public.service_catalog_id_seq TO anon;
GRANT USAGE ON SEQUENCE public.service_catalog_id_seq TO anon;
GRANT SELECT ON SEQUENCE public.service_catalog_id_seq TO authenticated;
GRANT UPDATE ON SEQUENCE public.service_catalog_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE public.service_catalog_id_seq TO authenticated;
GRANT SELECT ON SEQUENCE public.service_catalog_id_seq TO service_role;
GRANT UPDATE ON SEQUENCE public.service_catalog_id_seq TO service_role;
GRANT USAGE ON SEQUENCE public.service_catalog_id_seq TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.service_catalog_old_backup FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.service_catalog_old_backup TO postgres;
GRANT INSERT ON TABLE public.service_catalog_old_backup TO postgres;
GRANT MAINTAIN ON TABLE public.service_catalog_old_backup TO postgres;
GRANT REFERENCES ON TABLE public.service_catalog_old_backup TO postgres;
GRANT SELECT ON TABLE public.service_catalog_old_backup TO postgres;
GRANT TRIGGER ON TABLE public.service_catalog_old_backup TO postgres;
GRANT TRUNCATE ON TABLE public.service_catalog_old_backup TO postgres;
GRANT UPDATE ON TABLE public.service_catalog_old_backup TO postgres;
GRANT DELETE ON TABLE public.service_catalog_old_backup TO service_role;
GRANT INSERT ON TABLE public.service_catalog_old_backup TO service_role;
GRANT MAINTAIN ON TABLE public.service_catalog_old_backup TO service_role;
GRANT REFERENCES ON TABLE public.service_catalog_old_backup TO service_role;
GRANT SELECT ON TABLE public.service_catalog_old_backup TO service_role;
GRANT TRIGGER ON TABLE public.service_catalog_old_backup TO service_role;
GRANT TRUNCATE ON TABLE public.service_catalog_old_backup TO service_role;
GRANT UPDATE ON TABLE public.service_catalog_old_backup TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.service_requests FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.service_requests TO postgres;
GRANT INSERT ON TABLE public.service_requests TO postgres;
GRANT MAINTAIN ON TABLE public.service_requests TO postgres;
GRANT REFERENCES ON TABLE public.service_requests TO postgres;
GRANT SELECT ON TABLE public.service_requests TO postgres;
GRANT TRIGGER ON TABLE public.service_requests TO postgres;
GRANT TRUNCATE ON TABLE public.service_requests TO postgres;
GRANT UPDATE ON TABLE public.service_requests TO postgres;
GRANT MAINTAIN ON TABLE public.service_requests TO anon;
GRANT MAINTAIN ON TABLE public.service_requests TO authenticated;
GRANT SELECT ON TABLE public.service_requests TO authenticated;
GRANT DELETE ON TABLE public.service_requests TO service_role;
GRANT INSERT ON TABLE public.service_requests TO service_role;
GRANT MAINTAIN ON TABLE public.service_requests TO service_role;
GRANT REFERENCES ON TABLE public.service_requests TO service_role;
GRANT SELECT ON TABLE public.service_requests TO service_role;
GRANT TRIGGER ON TABLE public.service_requests TO service_role;
GRANT TRUNCATE ON TABLE public.service_requests TO service_role;
GRANT UPDATE ON TABLE public.service_requests TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.user_passes FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.user_passes TO postgres;
GRANT INSERT ON TABLE public.user_passes TO postgres;
GRANT MAINTAIN ON TABLE public.user_passes TO postgres;
GRANT REFERENCES ON TABLE public.user_passes TO postgres;
GRANT SELECT ON TABLE public.user_passes TO postgres;
GRANT TRIGGER ON TABLE public.user_passes TO postgres;
GRANT TRUNCATE ON TABLE public.user_passes TO postgres;
GRANT UPDATE ON TABLE public.user_passes TO postgres;
GRANT MAINTAIN ON TABLE public.user_passes TO anon;
GRANT DELETE ON TABLE public.user_passes TO authenticated;
GRANT INSERT ON TABLE public.user_passes TO authenticated;
GRANT MAINTAIN ON TABLE public.user_passes TO authenticated;
GRANT SELECT ON TABLE public.user_passes TO authenticated;
GRANT UPDATE ON TABLE public.user_passes TO authenticated;
GRANT DELETE ON TABLE public.user_passes TO service_role;
GRANT INSERT ON TABLE public.user_passes TO service_role;
GRANT MAINTAIN ON TABLE public.user_passes TO service_role;
GRANT REFERENCES ON TABLE public.user_passes TO service_role;
GRANT SELECT ON TABLE public.user_passes TO service_role;
GRANT TRIGGER ON TABLE public.user_passes TO service_role;
GRANT TRUNCATE ON TABLE public.user_passes TO service_role;
GRANT UPDATE ON TABLE public.user_passes TO service_role;

REVOKE ALL PRIVILEGES ON SEQUENCE public.user_passes_id_seq FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON SEQUENCE public.user_passes_id_seq TO postgres;
GRANT UPDATE ON SEQUENCE public.user_passes_id_seq TO postgres;
GRANT USAGE ON SEQUENCE public.user_passes_id_seq TO postgres;
GRANT SELECT ON SEQUENCE public.user_passes_id_seq TO anon;
GRANT UPDATE ON SEQUENCE public.user_passes_id_seq TO anon;
GRANT USAGE ON SEQUENCE public.user_passes_id_seq TO anon;
GRANT SELECT ON SEQUENCE public.user_passes_id_seq TO authenticated;
GRANT UPDATE ON SEQUENCE public.user_passes_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE public.user_passes_id_seq TO authenticated;
GRANT SELECT ON SEQUENCE public.user_passes_id_seq TO service_role;
GRANT UPDATE ON SEQUENCE public.user_passes_id_seq TO service_role;
GRANT USAGE ON SEQUENCE public.user_passes_id_seq TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.users FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.users TO postgres;
GRANT INSERT ON TABLE public.users TO postgres;
GRANT MAINTAIN ON TABLE public.users TO postgres;
GRANT REFERENCES ON TABLE public.users TO postgres;
GRANT SELECT ON TABLE public.users TO postgres;
GRANT TRIGGER ON TABLE public.users TO postgres;
GRANT TRUNCATE ON TABLE public.users TO postgres;
GRANT UPDATE ON TABLE public.users TO postgres;
GRANT MAINTAIN ON TABLE public.users TO anon;
GRANT DELETE ON TABLE public.users TO authenticated;
GRANT INSERT ON TABLE public.users TO authenticated;
GRANT MAINTAIN ON TABLE public.users TO authenticated;
GRANT SELECT ON TABLE public.users TO authenticated;
GRANT UPDATE ON TABLE public.users TO authenticated;
GRANT DELETE ON TABLE public.users TO service_role;
GRANT INSERT ON TABLE public.users TO service_role;
GRANT MAINTAIN ON TABLE public.users TO service_role;
GRANT REFERENCES ON TABLE public.users TO service_role;
GRANT SELECT ON TABLE public.users TO service_role;
GRANT TRIGGER ON TABLE public.users TO service_role;
GRANT TRUNCATE ON TABLE public.users TO service_role;
GRANT UPDATE ON TABLE public.users TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.worker_achievements FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.worker_achievements TO postgres;
GRANT INSERT ON TABLE public.worker_achievements TO postgres;
GRANT MAINTAIN ON TABLE public.worker_achievements TO postgres;
GRANT REFERENCES ON TABLE public.worker_achievements TO postgres;
GRANT SELECT ON TABLE public.worker_achievements TO postgres;
GRANT TRIGGER ON TABLE public.worker_achievements TO postgres;
GRANT TRUNCATE ON TABLE public.worker_achievements TO postgres;
GRANT UPDATE ON TABLE public.worker_achievements TO postgres;
GRANT MAINTAIN ON TABLE public.worker_achievements TO anon;
GRANT DELETE ON TABLE public.worker_achievements TO authenticated;
GRANT INSERT ON TABLE public.worker_achievements TO authenticated;
GRANT MAINTAIN ON TABLE public.worker_achievements TO authenticated;
GRANT SELECT ON TABLE public.worker_achievements TO authenticated;
GRANT UPDATE ON TABLE public.worker_achievements TO authenticated;
GRANT DELETE ON TABLE public.worker_achievements TO service_role;
GRANT INSERT ON TABLE public.worker_achievements TO service_role;
GRANT MAINTAIN ON TABLE public.worker_achievements TO service_role;
GRANT REFERENCES ON TABLE public.worker_achievements TO service_role;
GRANT SELECT ON TABLE public.worker_achievements TO service_role;
GRANT TRIGGER ON TABLE public.worker_achievements TO service_role;
GRANT TRUNCATE ON TABLE public.worker_achievements TO service_role;
GRANT UPDATE ON TABLE public.worker_achievements TO service_role;

REVOKE ALL PRIVILEGES ON SEQUENCE public.worker_achievements_id_seq FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON SEQUENCE public.worker_achievements_id_seq TO postgres;
GRANT UPDATE ON SEQUENCE public.worker_achievements_id_seq TO postgres;
GRANT USAGE ON SEQUENCE public.worker_achievements_id_seq TO postgres;
GRANT SELECT ON SEQUENCE public.worker_achievements_id_seq TO anon;
GRANT UPDATE ON SEQUENCE public.worker_achievements_id_seq TO anon;
GRANT USAGE ON SEQUENCE public.worker_achievements_id_seq TO anon;
GRANT SELECT ON SEQUENCE public.worker_achievements_id_seq TO authenticated;
GRANT UPDATE ON SEQUENCE public.worker_achievements_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE public.worker_achievements_id_seq TO authenticated;
GRANT SELECT ON SEQUENCE public.worker_achievements_id_seq TO service_role;
GRANT UPDATE ON SEQUENCE public.worker_achievements_id_seq TO service_role;
GRANT USAGE ON SEQUENCE public.worker_achievements_id_seq TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.worker_bans FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.worker_bans TO postgres;
GRANT INSERT ON TABLE public.worker_bans TO postgres;
GRANT MAINTAIN ON TABLE public.worker_bans TO postgres;
GRANT REFERENCES ON TABLE public.worker_bans TO postgres;
GRANT SELECT ON TABLE public.worker_bans TO postgres;
GRANT TRIGGER ON TABLE public.worker_bans TO postgres;
GRANT TRUNCATE ON TABLE public.worker_bans TO postgres;
GRANT UPDATE ON TABLE public.worker_bans TO postgres;
GRANT MAINTAIN ON TABLE public.worker_bans TO anon;
GRANT DELETE ON TABLE public.worker_bans TO authenticated;
GRANT INSERT ON TABLE public.worker_bans TO authenticated;
GRANT MAINTAIN ON TABLE public.worker_bans TO authenticated;
GRANT SELECT ON TABLE public.worker_bans TO authenticated;
GRANT UPDATE ON TABLE public.worker_bans TO authenticated;
GRANT DELETE ON TABLE public.worker_bans TO service_role;
GRANT INSERT ON TABLE public.worker_bans TO service_role;
GRANT MAINTAIN ON TABLE public.worker_bans TO service_role;
GRANT REFERENCES ON TABLE public.worker_bans TO service_role;
GRANT SELECT ON TABLE public.worker_bans TO service_role;
GRANT TRIGGER ON TABLE public.worker_bans TO service_role;
GRANT TRUNCATE ON TABLE public.worker_bans TO service_role;
GRANT UPDATE ON TABLE public.worker_bans TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.worker_bonuses FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.worker_bonuses TO postgres;
GRANT INSERT ON TABLE public.worker_bonuses TO postgres;
GRANT MAINTAIN ON TABLE public.worker_bonuses TO postgres;
GRANT REFERENCES ON TABLE public.worker_bonuses TO postgres;
GRANT SELECT ON TABLE public.worker_bonuses TO postgres;
GRANT TRIGGER ON TABLE public.worker_bonuses TO postgres;
GRANT TRUNCATE ON TABLE public.worker_bonuses TO postgres;
GRANT UPDATE ON TABLE public.worker_bonuses TO postgres;
GRANT MAINTAIN ON TABLE public.worker_bonuses TO anon;
GRANT MAINTAIN ON TABLE public.worker_bonuses TO authenticated;
GRANT SELECT ON TABLE public.worker_bonuses TO authenticated;
GRANT DELETE ON TABLE public.worker_bonuses TO service_role;
GRANT INSERT ON TABLE public.worker_bonuses TO service_role;
GRANT MAINTAIN ON TABLE public.worker_bonuses TO service_role;
GRANT REFERENCES ON TABLE public.worker_bonuses TO service_role;
GRANT SELECT ON TABLE public.worker_bonuses TO service_role;
GRANT TRIGGER ON TABLE public.worker_bonuses TO service_role;
GRANT TRUNCATE ON TABLE public.worker_bonuses TO service_role;
GRANT UPDATE ON TABLE public.worker_bonuses TO service_role;

REVOKE ALL PRIVILEGES ON TABLE public.workers FROM PUBLIC, anon, authenticated, service_role;
GRANT DELETE ON TABLE public.workers TO postgres;
GRANT INSERT ON TABLE public.workers TO postgres;
GRANT MAINTAIN ON TABLE public.workers TO postgres;
GRANT REFERENCES ON TABLE public.workers TO postgres;
GRANT SELECT ON TABLE public.workers TO postgres;
GRANT TRIGGER ON TABLE public.workers TO postgres;
GRANT TRUNCATE ON TABLE public.workers TO postgres;
GRANT UPDATE ON TABLE public.workers TO postgres;
GRANT MAINTAIN ON TABLE public.workers TO anon;
GRANT DELETE ON TABLE public.workers TO authenticated;
GRANT INSERT ON TABLE public.workers TO authenticated;
GRANT MAINTAIN ON TABLE public.workers TO authenticated;
GRANT SELECT ON TABLE public.workers TO authenticated;
GRANT UPDATE ON TABLE public.workers TO authenticated;
GRANT DELETE ON TABLE public.workers TO service_role;
GRANT INSERT ON TABLE public.workers TO service_role;
GRANT MAINTAIN ON TABLE public.workers TO service_role;
GRANT REFERENCES ON TABLE public.workers TO service_role;
GRANT SELECT ON TABLE public.workers TO service_role;
GRANT TRIGGER ON TABLE public.workers TO service_role;
GRANT TRUNCATE ON TABLE public.workers TO service_role;
GRANT UPDATE ON TABLE public.workers TO service_role;

GRANT INSERT (booking_id) ON TABLE public.disputes TO authenticated;

GRANT INSERT (description) ON TABLE public.disputes TO authenticated;

GRANT INSERT (reason) ON TABLE public.disputes TO authenticated;

GRANT INSERT (user_id) ON TABLE public.disputes TO authenticated;

GRANT INSERT (worker_id) ON TABLE public.disputes TO authenticated;

GRANT SELECT (area) ON TABLE public.workers TO authenticated;

GRANT SELECT (bio) ON TABLE public.workers TO authenticated;

GRANT SELECT (emergency_available) ON TABLE public.workers TO authenticated;

GRANT SELECT (exp) ON TABLE public.workers TO authenticated;

GRANT SELECT (id) ON TABLE public.workers TO authenticated;

GRANT SELECT (is_available) ON TABLE public.workers TO authenticated;

GRANT SELECT (lat) ON TABLE public.workers TO authenticated;

GRANT SELECT (lng) ON TABLE public.workers TO authenticated;

GRANT SELECT (name) ON TABLE public.workers TO authenticated;

GRANT SELECT (price) ON TABLE public.workers TO authenticated;

GRANT SELECT (profile_photo_url) ON TABLE public.workers TO authenticated;

GRANT SELECT (radius) ON TABLE public.workers TO authenticated;

GRANT SELECT (rating) ON TABLE public.workers TO authenticated;

GRANT SELECT (skill) ON TABLE public.workers TO authenticated;

GRANT SELECT (total_jobs) ON TABLE public.workers TO authenticated;

GRANT SELECT (worker_score) ON TABLE public.workers TO authenticated;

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

-- STORAGE

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES ('booking-photos', 'booking-photos', false, 5242880, '{image/jpeg,image/png}'::text[]);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES ('worker-documents', 'worker-documents', false, 5242880, '{image/jpeg,image/png}'::text[]);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES ('worker-photos', 'worker-photos', true, 5242880, '{image/jpeg,image/png}'::text[]);

CREATE POLICY admins_can_select_worker_documents ON storage.objects AS PERMISSIVE FOR SELECT TO authenticated USING (((bucket_id = 'worker-documents'::text) AND ( SELECT is_admin() AS is_admin)));

CREATE POLICY "allow_worker_photos_upload 15rstgp_0" ON storage.objects AS PERMISSIVE FOR UPDATE TO authenticated USING (((bucket_id = 'worker-documents'::text) AND (owner_id = (auth.uid())::text))) WITH CHECK (((bucket_id = 'worker-documents'::text) AND (owner_id = (auth.uid())::text) AND (name = ANY (ARRAY[(('worker_'::text || (auth.uid())::text) || '.jpg'::text), (('worker_'::text || (auth.uid())::text) || '.jpeg'::text), (('worker_'::text || (auth.uid())::text) || '.png'::text)]))));

CREATE POLICY "allow_worker_photos_upload 15rstgp_1" ON storage.objects AS PERMISSIVE FOR SELECT TO authenticated USING (((bucket_id = 'worker-documents'::text) AND ((owner_id = (auth.uid())::text) OR is_admin())));

CREATE POLICY "allow_worker_photos_upload v5d3u8_0" ON storage.objects AS PERMISSIVE FOR UPDATE TO authenticated USING (((bucket_id = 'worker-photos'::text) AND (owner_id = (auth.uid())::text))) WITH CHECK (((bucket_id = 'worker-photos'::text) AND (owner_id = (auth.uid())::text) AND (name = ANY (ARRAY[(('profile_'::text || (auth.uid())::text) || '.jpg'::text), (('profile_'::text || (auth.uid())::text) || '.jpeg'::text), (('profile_'::text || (auth.uid())::text) || '.png'::text)]))));

CREATE POLICY "allow_worker_photos_upload v5d3u8_1" ON storage.objects AS PERMISSIVE FOR SELECT TO PUBLIC USING ((bucket_id = 'worker-photos'::text));

CREATE POLICY "allow_worker_photos_upload v5d3u8_2" ON storage.objects AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((bucket_id = 'worker-photos'::text) AND (name = ANY (ARRAY[(('profile_'::text || (auth.uid())::text) || '.jpg'::text), (('profile_'::text || (auth.uid())::text) || '.jpeg'::text), (('profile_'::text || (auth.uid())::text) || '.png'::text)]))));

CREATE POLICY anyone_can_view_booking_photos ON storage.objects AS PERMISSIVE FOR SELECT TO authenticated USING (((bucket_id = 'booking-photos'::text) AND (( SELECT is_admin() AS is_admin) OR (EXISTS ( SELECT 1
   FROM bookings b
  WHERE ((b.id = split_part(objects.name, '_'::text, 2)) AND ((b.user_id = ( SELECT auth.uid() AS uid)) OR (b.worker_id = ( SELECT auth.uid() AS uid)))))))));

CREATE POLICY public_upload_worker_docs ON storage.objects AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((bucket_id = 'worker-documents'::text) AND (name = ANY (ARRAY[(('worker_'::text || (auth.uid())::text) || '.jpg'::text), (('worker_'::text || (auth.uid())::text) || '.jpeg'::text), (('worker_'::text || (auth.uid())::text) || '.png'::text)]))));

CREATE POLICY workers_can_upload_booking_photos ON storage.objects AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((bucket_id = 'booking-photos'::text) AND (name ~ '^(arrival|completion)_[A-Za-z0-9-]+_[0-9]+[.](jpg|jpeg|png)$'::text) AND (EXISTS ( SELECT 1
   FROM bookings b
  WHERE ((b.id = split_part(objects.name, '_'::text, 2)) AND (b.worker_id = ( SELECT auth.uid() AS uid)) AND (((split_part(objects.name, '_'::text, 1) = 'arrival'::text) AND (b.status = ANY (ARRAY['Arrived'::text, 'Completed'::text]))) OR ((split_part(objects.name, '_'::text, 1) = 'completion'::text) AND (b.status = 'Completed'::text))))))));


CREATE OR REPLACE FUNCTION public.enforce_exclusive_account_role()
RETURNS trigger
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_uid uuid;
BEGIN

    IF TG_TABLE_SCHEMA <> 'public'
       OR TG_TABLE_NAME NOT IN ('users', 'workers', 'admins')
    THEN
        RAISE EXCEPTION 'Invalid role protection trigger.';
    END IF;

    IF TG_TABLE_NAME = 'admins' THEN
        v_uid := NEW.auth_user_id;
    ELSE
        v_uid := NEW.id;
    END IF;

    IF TG_TABLE_NAME = 'users' THEN
        IF NEW.role IS DISTINCT FROM 'user' THEN
            RAISE EXCEPTION
                'Only customer profiles are allowed in users'
                USING ERRCODE = '23514';
        END IF;
    END IF;

    IF v_uid IS NULL THEN
        RETURN NEW;
    END IF;

    IF current_setting('transaction_isolation')
       <> 'read committed'
    THEN
        RAISE EXCEPTION
            'Role profile writes require READ COMMITTED isolation';
    END IF;

    PERFORM pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(
            'quickfix-exclusive-role:' || v_uid::text,
            0::bigint
        )
    );

    IF (
        TG_TABLE_NAME <> 'users'
        AND EXISTS (
            SELECT 1 FROM public.users
            WHERE id = v_uid
        )
    )
    OR (
        TG_TABLE_NAME <> 'workers'
        AND EXISTS (
            SELECT 1 FROM public.workers
            WHERE id = v_uid
        )
    )
    OR (
        TG_TABLE_NAME <> 'admins'
        AND EXISTS (
            SELECT 1 FROM public.admins
            WHERE auth_user_id = v_uid
        )
    )
    THEN
        RAISE EXCEPTION
            'Account already belongs to a different role'
            USING ERRCODE = '23514';
    END IF;

    RETURN NEW;
END;
$function$;

ALTER FUNCTION public.enforce_exclusive_account_role()
OWNER TO postgres;

REVOKE ALL PRIVILEGES
ON FUNCTION public.enforce_exclusive_account_role()
FROM PUBLIC, anon, authenticated, service_role;

DROP TRIGGER IF EXISTS qf_exclusive_user_role
ON public.users;

CREATE TRIGGER qf_exclusive_user_role
BEFORE INSERT OR UPDATE OF id, role
ON public.users
FOR EACH ROW
EXECUTE FUNCTION public.enforce_exclusive_account_role();

DROP TRIGGER IF EXISTS qf_exclusive_worker_role
ON public.workers;

CREATE TRIGGER qf_exclusive_worker_role
BEFORE INSERT OR UPDATE OF id
ON public.workers
FOR EACH ROW
EXECUTE FUNCTION public.enforce_exclusive_account_role();

DROP TRIGGER IF EXISTS qf_exclusive_admin_role
ON public.admins;

CREATE TRIGGER qf_exclusive_admin_role
BEFORE INSERT OR UPDATE OF auth_user_id
ON public.admins
FOR EACH ROW
EXECUTE FUNCTION public.enforce_exclusive_account_role();


ALTER TABLE public.service_requests
ADD CONSTRAINT service_requests_preference_check
CHECK (
    (preferred_worker_id IS NULL AND preference_fee=0)
    OR
    (preferred_worker_id IS NOT NULL AND preference_fee>0 AND recurrence IS NULL)
);

ALTER TABLE public.bookings
ADD CONSTRAINT bookings_preference_fee_check
CHECK (
    preference_fee>=0
    AND (
        preference_fee=0
        OR (
            NOT COALESCE(pass_used,false)
            AND price IS NOT NULL
            AND price>=preference_fee
        )
    )
);


CREATE OR REPLACE FUNCTION public.qf_preference_fee(
    p_category text,
    p_emergency boolean
)
RETURNS integer
LANGUAGE sql
STABLE
SET search_path TO 'public', 'pg_temp'
AS $function$
    SELECT round(
        (
            CASE lower(trim(p_category))
                WHEN 'househelp' THEN 50
                WHEN 'cleaner' THEN 50
                WHEN 'electrician' THEN 60
                WHEN 'plumber' THEN 60
                WHEN 'carpenter' THEN 60
                WHEN 'painter' THEN 60
                WHEN 'massage & wellness' THEN 60
                WHEN 'locksmith' THEN 70
                WHEN 'appliance repair' THEN 70
                WHEN 'mason' THEN 70
                WHEN 'pest control' THEN 70
                WHEN 'packers & movers' THEN 70
                ELSE NULL
            END
        ) *
        CASE
            WHEN p_emergency
            THEN public.get_setting_num('emergency_multiplier', 1.5)
            ELSE 1
        END
    )::integer;
$function$;

CREATE OR REPLACE FUNCTION public.get_preferred_booking_offer(
    p_booking_id text
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    b public.bookings%ROWTYPE;
    w public.workers%ROWTYPE;
    e boolean := public.is_emergency_hours();
    f integer;
BEGIN
    SELECT * INTO b
    FROM public.bookings
    WHERE id = p_booking_id
      AND user_id = auth.uid()
      AND status = 'Completed';

    IF NOT FOUND OR b.worker_id IS NULL OR auth.uid() IS NULL THEN
        RETURN jsonb_build_object(
            'success',false,
            'error','Completed booking not found'
        );
    END IF;

    f := public.qf_preference_fee(b.worker_role,e);

    SELECT * INTO w
    FROM public.workers
    WHERE id = b.worker_id;

    IF NOT FOUND
       OR f IS NULL
       OR f <= 0
       OR lower(trim(w.skill)) IS DISTINCT FROM lower(trim(b.worker_role))
       OR NOT public.worker_shift_eligible(w,e)
       OR NOT public.is_worker_location_fresh(
            w.current_lat,w.current_lng,w.location_updated_at
       )
       OR EXISTS (
            SELECT 1
            FROM public.bookings
            WHERE worker_id=w.id
              AND status IN ('Accepted','Worker on Way','Arrived')
       )
    THEN
        RETURN jsonb_build_object(
            'success',false,
            'category',b.worker_role,
            'error','Your previous professional is currently unavailable'
        );
    END IF;

    RETURN jsonb_build_object(
        'success',true,
        'category',b.worker_role,
        'worker_name',w.name,
        'worker_id',w.id,
        'preference_fee',f,
        'is_emergency',e
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.post_preferred_request(
    p_booking_id text,
    p_expected_fee integer,
    p_category text,
    p_description text,
    p_date text,
    p_time text,
    p_address text,
    p_area_id bigint,
    p_customer_lat double precision,
    p_customer_lng double precision,
    p_is_emergency boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    offer jsonb;
    result jsonb;
    w public.workers%ROWTYPE;
    r public.service_requests%ROWTYPE;
BEGIN
    offer := public.get_preferred_booking_offer(p_booking_id);

    IF offer->>'success' IS DISTINCT FROM 'true' THEN
        RETURN offer;
    END IF;

    IF p_category IS DISTINCT FROM offer->>'category'
       OR p_is_emergency IS DISTINCT FROM (offer->>'is_emergency')::boolean
       OR p_expected_fee IS DISTINCT FROM (offer->>'preference_fee')::integer
    THEN
        RETURN jsonb_build_object(
            'success',false,
            'error','Preference or service hours changed. Reopen the completed booking to review.'
        );
    END IF;

    SELECT * INTO w
    FROM public.workers
    WHERE id=(offer->>'worker_id')::uuid;

    IF NOT FOUND
       OR p_customer_lat IS NULL
       OR p_customer_lng IS NULL
       OR p_customer_lat NOT BETWEEN -90 AND 90
       OR p_customer_lng NOT BETWEEN -180 AND 180
       OR public._haversine_km(
           w.current_lat,w.current_lng,p_customer_lat,p_customer_lng
       ) IS NULL
       OR public._haversine_km(
           w.current_lat,w.current_lng,p_customer_lat,p_customer_lng
       ) > LEAST(COALESCE(w.radius,0),10)
    THEN
        RETURN jsonb_build_object(
            'success',false,
            'error','Your previous professional is outside your service radius. Choose any professional or try again later.'
        );
    END IF;

    result := public.post_request(
        p_category,
        p_description,
        p_date,
        p_time,
        p_address,
        p_area_id,
        p_customer_lat,
        p_customer_lng,
        p_is_emergency,
        NULL,
        NULL
    );

    IF result->>'success' IS DISTINCT FROM 'true' THEN
        RETURN result;
    END IF;

    UPDATE public.service_requests
    SET preferred_worker_id=w.id,
        preference_fee=(offer->>'preference_fee')::integer
    WHERE id=(result->>'id')::uuid
      AND user_id=auth.uid()
      AND status='open'
    RETURNING * INTO STRICT r;

    RETURN jsonb_build_object('success',true)||to_jsonb(r);
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_worker_requests_with_preference()
RETURNS TABLE(
    id uuid,
    category text,
    description_original text,
    description_lang text,
    area_id bigint,
    scheduled_date date,
    scheduled_time time without time zone,
    is_emergency boolean,
    status text,
    created_at timestamp with time zone,
    expires_at timestamp with time zone,
    distance_km numeric,
    preference_fee integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
    SELECT v.*, r.preference_fee
    FROM public.get_worker_requests() v
    JOIN public.service_requests r ON r.id=v.id
    ORDER BY v.created_at DESC;
$function$;


ALTER FUNCTION public.qf_preference_fee(text,boolean) OWNER TO postgres;

REVOKE ALL ON FUNCTION public.qf_preference_fee(text,boolean)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.qf_preference_fee(text,boolean)
TO postgres, service_role;


ALTER FUNCTION public.get_preferred_booking_offer(text) OWNER TO postgres;

REVOKE ALL ON FUNCTION public.get_preferred_booking_offer(text)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.get_preferred_booking_offer(text)
TO postgres, service_role, authenticated;


ALTER FUNCTION public.post_preferred_request(text,integer,text,text,text,text,text,bigint,double precision,double precision,boolean) OWNER TO postgres;

REVOKE ALL ON FUNCTION public.post_preferred_request(text,integer,text,text,text,text,text,bigint,double precision,double precision,boolean)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.post_preferred_request(text,integer,text,text,text,text,text,bigint,double precision,double precision,boolean)
TO postgres, service_role, authenticated;


ALTER FUNCTION public.get_worker_requests_with_preference() OWNER TO postgres;

REVOKE ALL ON FUNCTION public.get_worker_requests_with_preference()
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.get_worker_requests_with_preference()
TO postgres, service_role, authenticated;


INSERT INTO public.app_settings(key,value,description)
VALUES
    (
        'worker_share_normal',
        0.60,
        'Normal booking worker share (0.60 = 60%; QuickFix receives the remainder).'
    ),
    (
        'worker_share_emergency',
        0.60,
        'Emergency booking worker share (0.60 = 60%; QuickFix receives the remainder).'
    )
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.app_settings(key,value,description)
VALUES
    ('fee_pct',0,'Retired: no separate platform fee'),
    ('fee_min',0,'Retired: no separate platform fee'),
    ('fee_max',0,'Retired: no separate platform fee')
ON CONFLICT (key) DO UPDATE
SET value=0, description=EXCLUDED.description;

ALTER TABLE public.bookings
    ADD COLUMN worker_share_snapshot numeric;

ALTER TABLE public.bookings
    ADD CONSTRAINT bookings_worker_share_snapshot_check
    CHECK (worker_share_snapshot BETWEEN 0 AND 1);

ALTER TABLE public.app_settings
    ADD CONSTRAINT app_settings_task2_pricing_check
    CHECK (
        (
            key NOT IN (
                'worker_share_normal',
                'worker_share_emergency'
            )
            OR value BETWEEN 0 AND 1
        )
        AND (
            key NOT IN ('fee_pct','fee_min','fee_max')
            OR value = 0
        )
    );

COMMIT;

BEGIN;
DO $qf_preflight$
BEGIN
  IF regexp_replace((SELECT prosrc FROM pg_proc WHERE oid='public.enforce_booking_update_boundaries()'::regprocedure), '[[:space:]]+', '', 'g')
     IS DISTINCT FROM regexp_replace($qf_old$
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
$qf_old$, '[[:space:]]+', '', 'g') THEN
    RAISE EXCEPTION 'Source mismatch: enforce_booking_update_boundaries';
  END IF;
END;
$qf_preflight$;

ALTER TABLE public.bookings ADD COLUMN workload_multiplier_snapshot numeric;
ALTER TABLE public.bookings ADD COLUMN workload_revision jsonb;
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
    IF (NEW.price IS DISTINCT FROM OLD.price
       OR NEW.base_price IS DISTINCT FROM OLD.base_price
       OR NEW.worker_earning IS DISTINCT FROM OLD.worker_earning)
       AND NOT COALESCE(
         current_setting('quickfix.workload_approval', true) = 'true'
         AND OLD.workload_revision->>'state' = 'pending'
         AND NEW.workload_revision->>'state' = 'approved'
         AND OLD.workload_revision->>'id' = NEW.workload_revision->>'id',
         false
       ) THEN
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

CREATE OR REPLACE FUNCTION public.qf_workload_amounts(
  p_base integer, p_price integer, p_preference integer, p_discount integer,
  p_milestone integer, p_share numeric, p_multiplier numeric, p_extra integer
) RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path TO public, pg_temp AS $qf$
DECLARE
  v_base integer;
BEGIN
  IF p_base IS NULL OR p_price IS NULL OR p_preference IS NULL OR p_discount IS NULL
     OR p_milestone IS NULL OR p_share IS NULL OR p_multiplier IS NULL OR p_extra IS NULL
     OR p_base < 0 OR p_base > 1000000 OR p_preference < 0 OR p_discount < 0 OR p_milestone < 0
     OR p_share NOT BETWEEN 0 AND 1 OR p_multiplier NOT BETWEEN 1 AND 10
     OR p_extra NOT BETWEEN 1 AND 100000
     OR p_price <> greatest(0,p_base+p_preference-p_discount-p_milestone) THEN
    RAISE EXCEPTION 'Booking price or revision is not eligible';
  END IF;
  v_base := p_base + round(p_extra*p_multiplier)::integer;
  RETURN jsonb_build_object('new_base',v_base,
    'new_price',greatest(0,v_base+p_preference-p_discount-p_milestone),
    'new_earning',round(v_base*p_share)::integer+round(p_preference*0.30)::integer);
END;
$qf$;

CREATE OR REPLACE FUNCTION public.qf_guard_workload_revision()
RETURNS trigger LANGUAGE plpgsql SET search_path TO public, pg_temp AS $qf$
BEGIN
  IF TG_OP='INSERT' THEN
    NEW.workload_revision := NULL;
    NEW.workload_multiplier_snapshot := CASE WHEN NEW.is_emergency IS TRUE
      THEN public.get_setting_num('emergency_multiplier',1.5) ELSE 1 END;
    RETURN NEW;
  END IF;
  IF NEW.workload_multiplier_snapshot IS DISTINCT FROM OLD.workload_multiplier_snapshot THEN
    RAISE EXCEPTION 'Booking multiplier snapshot cannot change';
  END IF;
  IF NEW.workload_revision IS DISTINCT FROM OLD.workload_revision AND current_user <> 'postgres' THEN
    RAISE EXCEPTION 'Workload revisions require an authorized backend operation';
  END IF;
  IF OLD.workload_revision->>'state'='pending' AND NEW.status='Completed' THEN
    RAISE EXCEPTION 'Resolve the pending workload revision before completion';
  END IF;
  RETURN NEW;
END;
$qf$;

CREATE OR REPLACE FUNCTION public.qf_workload_revision(
  p_booking_id text, p_action text, p_revision_id uuid DEFAULT NULL,
  p_extra integer DEFAULT NULL, p_reason text DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO public, pg_temp AS $qf$
DECLARE
  b public.bookings%ROWTYPE;
  r jsonb;
  a jsonb;
  u uuid := auth.uid();
  old_flag text;
BEGIN
  IF u IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT * INTO b FROM public.bookings WHERE id=p_booking_id
    AND (user_id=u OR worker_id=u) FOR UPDATE;
  IF NOT FOUND OR b.status IS DISTINCT FROM 'Arrived' THEN
    RAISE EXCEPTION 'Booking unavailable for workload revision';
  END IF;
  IF p_action='propose' THEN
    IF u IS DISTINCT FROM b.worker_id OR b.workload_revision IS NOT NULL
       OR b.worker_role IS NULL OR b.worker_role NOT IN ('Househelp','Cleaner')
       OR b.pass_used IS TRUE OR b.pass_id IS NOT NULL
       OR b.payment_method IS NULL OR b.payment_method NOT IN ('cash','gpay')
       OR b.worker_share_snapshot IS NULL OR b.workload_multiplier_snapshot IS NULL
       OR b.worker_earning IS DISTINCT FROM
          (round(b.base_price*b.worker_share_snapshot)::integer+round(b.preference_fee*0.30)::integer)
       OR p_reason IS NULL OR char_length(trim(p_reason)) NOT BETWEEN 10 AND 500
       OR NOT EXISTS (SELECT 1 FROM public.workers w WHERE w.id=u
          AND w.verification_status='approved' AND (w.banned_until IS NULL OR w.banned_until<=now())) THEN
      RAISE EXCEPTION 'This booking cannot receive a workload revision';
    END IF;
    a := public.qf_workload_amounts(b.base_price,b.price,b.preference_fee,b.discount_amount,
      b.milestone_discount,b.worker_share_snapshot,b.workload_multiplier_snapshot,p_extra);
    r := a || jsonb_build_object('id',gen_random_uuid(),'state','pending','reason',trim(p_reason),
      'extra',p_extra,'old_base',b.base_price,'old_price',b.price,'old_earning',b.worker_earning,
      'created_at',now());
    UPDATE public.bookings SET workload_revision=r WHERE id=b.id;
    RETURN r;
  END IF;
  r := b.workload_revision;
  IF r IS NULL OR r->>'state' IS DISTINCT FROM 'pending'
     OR p_revision_id IS NULL OR r->>'id' IS DISTINCT FROM p_revision_id::text THEN
    RAISE EXCEPTION 'Revision is no longer pending';
  END IF;
  IF p_action='withdraw' AND u=b.worker_id THEN
    r := r || jsonb_build_object('state','withdrawn','resolved_at',now());
  ELSIF p_action='decline' AND u=b.user_id THEN
    r := r || jsonb_build_object('state','declined','resolved_at',now());
  ELSIF p_action='approve' AND u=b.user_id THEN
    IF b.pass_used IS TRUE OR b.pass_id IS NOT NULL
       OR b.payment_method IS NULL OR b.payment_method NOT IN ('cash','gpay')
       OR b.base_price IS DISTINCT FROM (r->>'old_base')::integer
       OR b.price IS DISTINCT FROM (r->>'old_price')::integer
       OR b.worker_earning IS DISTINCT FROM (r->>'old_earning')::integer THEN
      RAISE EXCEPTION 'Booking price has changed';
    END IF;
    a := public.qf_workload_amounts(b.base_price,b.price,b.preference_fee,b.discount_amount,
      b.milestone_discount,b.worker_share_snapshot,b.workload_multiplier_snapshot,(r->>'extra')::integer);
    IF a IS DISTINCT FROM (r - ARRAY['id','state','reason','extra','old_base','old_price','old_earning','created_at']) THEN
      RAISE EXCEPTION 'Revision amounts have changed';
    END IF;
    r := r || jsonb_build_object('state','approved','resolved_at',now(),
      'payment_method',b.payment_method,'payment_mode',CASE WHEN b.payment_method='gpay' THEN 'simulated' ELSE 'cash' END);
    old_flag := current_setting('quickfix.workload_approval',true);
    PERFORM set_config('quickfix.workload_approval','true',true);
    UPDATE public.bookings SET workload_revision=r,
      base_price=(a->>'new_base')::integer, price=(a->>'new_price')::integer,
      worker_earning=(a->>'new_earning')::integer WHERE id=b.id;
    PERFORM set_config('quickfix.workload_approval',coalesce(old_flag,''),true);
    RETURN r;
  ELSE
    RAISE EXCEPTION 'Unauthorized workload revision action';
  END IF;
  UPDATE public.bookings SET workload_revision=r WHERE id=b.id;
  RETURN r;
END;
$qf$;

ALTER FUNCTION public.qf_workload_amounts(integer,integer,integer,integer,integer,numeric,numeric,integer) OWNER TO postgres;
ALTER FUNCTION public.qf_guard_workload_revision() OWNER TO postgres;
ALTER FUNCTION public.qf_workload_revision(text,text,uuid,integer,text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_workload_amounts(integer,integer,integer,integer,integer,numeric,numeric,integer) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.qf_guard_workload_revision() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.qf_workload_revision(text,text,uuid,integer,text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.qf_workload_revision(text,text,uuid,integer,text) TO authenticated;
CREATE TRIGGER trg_qf_workload_revision BEFORE INSERT OR UPDATE ON public.bookings
FOR EACH ROW EXECUTE FUNCTION public.qf_guard_workload_revision();

DO $qf_tests$
BEGIN
  IF public.qf_workload_amounts(300,330,60,30,0,.6,1,100) <> '{"new_base":400,"new_price":430,"new_earning":258}'::jsonb
     OR public.qf_workload_amounts(450,540,90,0,0,.6,1.5,100) <> '{"new_base":600,"new_price":690,"new_earning":387}'::jsonb
     OR NOT has_function_privilege('authenticated','public.qf_workload_revision(text,text,uuid,integer,text)','EXECUTE')
     OR has_function_privilege('anon','public.qf_workload_revision(text,text,uuid,integer,text)','EXECUTE') THEN
    RAISE EXCEPTION 'Workload migration verification failed';
  END IF;
  BEGIN
    PERFORM public.qf_workload_amounts(300,300,0,0,0,.6,1,0);
    RAISE EXCEPTION 'Invalid extra accepted' USING ERRCODE='P0002';
  EXCEPTION WHEN SQLSTATE 'P0001' THEN NULL;
  END;
END;
$qf_tests$;
COMMIT;

SELECT 'Workload revision backend' AS check_name,
  CASE WHEN EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid='public.bookings'::regclass
      AND tgname='trg_qf_workload_revision' AND tgenabled='O')
    AND has_function_privilege('authenticated','public.qf_workload_revision(text,text,uuid,integer,text)','EXECUTE')
    AND NOT has_function_privilege('anon','public.qf_workload_revision(text,text,uuid,integer,text)','EXECUTE')
    AND NOT has_function_privilege('authenticated','public.qf_workload_amounts(integer,integer,integer,integer,integer,numeric,numeric,integer)','EXECUTE')
    THEN 'PASS' ELSE 'FAIL' END AS result
UNION ALL SELECT 'Normal revision with preference and discounts',
  CASE WHEN public.qf_workload_amounts(300,330,60,30,0,.6,1,100) =
    '{"new_base":400,"new_price":430,"new_earning":258}'::jsonb THEN 'PASS' ELSE 'FAIL' END
UNION ALL SELECT 'Emergency revision with preference',
  CASE WHEN public.qf_workload_amounts(450,540,90,0,0,.6,1.5,100) =
    '{"new_base":600,"new_price":690,"new_earning":387}'::jsonb THEN 'PASS' ELSE 'FAIL' END
UNION ALL SELECT 'Historical booking values', 'UNCHANGED (no data migration)';
