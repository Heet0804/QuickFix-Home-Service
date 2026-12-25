-- QuickFix B8 synchronized database snapshot
-- FRESH DISPOSABLE SUPABASE PROJECT ONLY
-- NEVER EXECUTE ON THE PRODUCTION DATABASE
BEGIN;
SET LOCAL search_path = public, extensions, pg_catalog;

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

COMMIT;

-- Stop public listing of worker-photos. Public photo URLs keep working.
DROP POLICY IF EXISTS "allow_worker_photos_upload v5d3u8_1" ON storage.objects;
DROP POLICY IF EXISTS qf_worker_photos_own_read ON storage.objects;
CREATE POLICY qf_worker_photos_own_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'worker-photos' AND owner_id = (SELECT auth.uid())::text);
