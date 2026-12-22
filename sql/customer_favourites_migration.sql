-- QuickFix: shared customer favourites. Apply once, using the SQL editor as postgres.
BEGIN;
CREATE TABLE IF NOT EXISTS public.customer_favourites (
    user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    worker_id uuid NOT NULL REFERENCES public.workers(id) ON DELETE CASCADE,
    booking_id text NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, worker_id)
);
ALTER TABLE public.customer_favourites ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.customer_favourites FROM PUBLIC, anon, authenticated;
CREATE OR REPLACE FUNCTION public.qf_list_favourites()
RETURNS TABLE(worker_id uuid, booking_id text, worker_name text, category text, rating double precision, jobs_completed integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $fn$
    SELECT f.worker_id, f.booking_id, COALESCE(NULLIF(w.name,''),'Professional'),
           b.worker_role, w.rating, w.completed_jobs
    FROM public.customer_favourites f
    JOIN public.bookings b ON b.id=f.booking_id AND b.user_id=f.user_id AND b.worker_id=f.worker_id AND b.status='Completed'
    JOIN public.workers w ON w.id=f.worker_id
    JOIN public.users u ON u.id=f.user_id AND u.role='user'
    WHERE f.user_id=auth.uid()
    ORDER BY f.created_at DESC, f.worker_id;
$fn$;
CREATE OR REPLACE FUNCTION public.qf_set_favourite(p_booking_id text, p_saved boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $fn$
DECLARE v_uid uuid := auth.uid(); v_worker uuid;
BEGIN
    IF v_uid IS NULL OR p_saved IS NULL OR NOT EXISTS (
        SELECT 1 FROM public.users u WHERE u.id=v_uid AND u.role='user'
    ) THEN RAISE EXCEPTION 'Customer authorization required' USING ERRCODE='42501'; END IF;
    SELECT b.worker_id INTO v_worker FROM public.bookings b
      WHERE b.id=p_booking_id AND b.user_id=v_uid AND b.status='Completed';
    IF v_worker IS NULL THEN RAISE EXCEPTION 'Completed booking not found' USING ERRCODE='42501'; END IF;
    IF p_saved THEN
        INSERT INTO public.customer_favourites(user_id,worker_id,booking_id)
        VALUES(v_uid,v_worker,p_booking_id)
        ON CONFLICT (user_id,worker_id) DO NOTHING;
    ELSE
        DELETE FROM public.customer_favourites WHERE user_id=v_uid AND worker_id=v_worker;
    END IF;
    RETURN p_saved;
END;
$fn$;
ALTER FUNCTION public.qf_list_favourites() OWNER TO postgres;
ALTER FUNCTION public.qf_set_favourite(text,boolean) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.qf_list_favourites(), public.qf_set_favourite(text,boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.qf_list_favourites(), public.qf_set_favourite(text,boolean) TO authenticated;
DO $audit$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid='public.customer_favourites'::regclass AND contype='p'
          AND pg_get_constraintdef(oid)='PRIMARY KEY (user_id, worker_id)'
    ) OR NOT (SELECT relrowsecurity FROM pg_class WHERE oid='public.customer_favourites'::regclass)
      OR has_table_privilege('anon','public.customer_favourites','SELECT,INSERT,UPDATE,DELETE')
      OR has_table_privilege('authenticated','public.customer_favourites','SELECT,INSERT,UPDATE,DELETE')
      OR has_function_privilege('anon','public.qf_list_favourites()','EXECUTE')
      OR has_function_privilege('anon','public.qf_set_favourite(text,boolean)','EXECUTE')
      OR NOT has_function_privilege('authenticated','public.qf_list_favourites()','EXECUTE')
      OR NOT has_function_privilege('authenticated','public.qf_set_favourite(text,boolean)','EXECUTE')
    THEN RAISE EXCEPTION 'Favourite authorization audit failed'; END IF;
END;
$audit$;
-- Exercise the unauthenticated guard without touching existing rows.
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000000',true);
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000000","role":"authenticated"}',true);
DO $test$
DECLARE denied boolean := false;
BEGIN
    IF EXISTS (SELECT 1 FROM public.qf_list_favourites()) THEN
        RAISE EXCEPTION 'Unexpected favourite disclosure';
    END IF;
    BEGIN
        PERFORM public.qf_set_favourite('qf-nonexistent-regression-booking',true);
    EXCEPTION WHEN insufficient_privilege THEN denied := true;
    END;
    IF NOT denied THEN RAISE EXCEPTION 'Unauthorized favourite write permitted'; END IF;
END;
$test$;
RESET ROLE;
NOTIFY pgrst, 'reload schema';
COMMIT;
