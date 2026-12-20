-- QuickFix B8 synchronized database snapshot
-- FRESH DISPOSABLE SUPABASE PROJECT ONLY
-- NEVER EXECUTE ON THE PRODUCTION DATABASE
BEGIN;
SET LOCAL search_path = public, extensions, pg_catalog;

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


ALTER TABLE public.bookings ADD COLUMN workload_multiplier_snapshot numeric;
ALTER TABLE public.bookings ADD COLUMN workload_revision jsonb;
