-- QuickFix live application schema reconciliation (2026-12-30 IST)
-- FRESH DISPOSABLE SUPABASE PROJECT ONLY. NEVER RUN ON PRODUCTION.
-- Generated from the user-provided read-only live metadata export.

BEGIN;
SET LOCAL search_path = public, extensions, pg_catalog;
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES ('booking-photos', 'booking-photos', false, 5242880, ARRAY['image/jpeg', 'image/png']::text[]);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES ('booking-videos', 'booking-videos', false, 52428800, ARRAY['video/mp4', 'video/webm', 'video/quicktime']::text[]);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES ('qf-price-evidence', 'qf-price-evidence', false, 5242880, ARRAY['image/jpeg', 'image/png']::text[]);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES ('request-photos', 'request-photos', false, 5242880, ARRAY['image/jpeg']::text[]);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES ('request-videos', 'request-videos', false, 52428800, ARRAY['video/mp4', 'video/webm', 'video/quicktime']::text[]);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES ('worker-documents', 'worker-documents', false, 5242880, ARRAY['image/jpeg', 'image/png']::text[]);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES ('worker-photos', 'worker-photos', true, 5242880, ARRAY['image/jpeg', 'image/png']::text[]);

CREATE POLICY "admins_can_select_worker_documents" ON "storage"."objects" AS PERMISSIVE FOR SELECT TO "authenticated" USING (((bucket_id = 'worker-documents'::text) AND ( SELECT is_admin() AS is_admin)));

CREATE POLICY "allow_worker_photos_upload 15rstgp_0" ON "storage"."objects" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (((bucket_id = 'worker-documents'::text) AND (owner_id = (auth.uid())::text))) WITH CHECK (((bucket_id = 'worker-documents'::text) AND (owner_id = (auth.uid())::text) AND (name = ANY (ARRAY[(('worker_'::text || (auth.uid())::text) || '.jpg'::text), (('worker_'::text || (auth.uid())::text) || '.jpeg'::text), (('worker_'::text || (auth.uid())::text) || '.png'::text)]))));

CREATE POLICY "allow_worker_photos_upload 15rstgp_1" ON "storage"."objects" AS PERMISSIVE FOR SELECT TO "authenticated" USING (((bucket_id = 'worker-documents'::text) AND ((owner_id = (auth.uid())::text) OR is_admin())));

CREATE POLICY "allow_worker_photos_upload v5d3u8_0" ON "storage"."objects" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (((bucket_id = 'worker-photos'::text) AND (owner_id = (auth.uid())::text))) WITH CHECK (((bucket_id = 'worker-photos'::text) AND (owner_id = (auth.uid())::text) AND (name = ANY (ARRAY[(('profile_'::text || (auth.uid())::text) || '.jpg'::text), (('profile_'::text || (auth.uid())::text) || '.jpeg'::text), (('profile_'::text || (auth.uid())::text) || '.png'::text)]))));

CREATE POLICY "allow_worker_photos_upload v5d3u8_2" ON "storage"."objects" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (((bucket_id = 'worker-photos'::text) AND (name = ANY (ARRAY[(('profile_'::text || (auth.uid())::text) || '.jpg'::text), (('profile_'::text || (auth.uid())::text) || '.jpeg'::text), (('profile_'::text || (auth.uid())::text) || '.png'::text)]))));

CREATE POLICY "anyone_can_view_booking_photos" ON "storage"."objects" AS PERMISSIVE FOR SELECT TO "authenticated" USING (((bucket_id = 'booking-photos'::text) AND (( SELECT is_admin() AS is_admin) OR (EXISTS ( SELECT 1
   FROM bookings b
  WHERE ((b.id = split_part(objects.name, '_'::text, 2)) AND ((b.user_id = ( SELECT auth.uid() AS uid)) OR (b.worker_id = ( SELECT auth.uid() AS uid)))))))));

CREATE POLICY "public_upload_worker_docs" ON "storage"."objects" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (((bucket_id = 'worker-documents'::text) AND (name = ANY (ARRAY[(('worker_'::text || (auth.uid())::text) || '.jpg'::text), (('worker_'::text || (auth.uid())::text) || '.jpeg'::text), (('worker_'::text || (auth.uid())::text) || '.png'::text)]))));

CREATE POLICY "qf_booking_videos_insert" ON "storage"."objects" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (((bucket_id = 'booking-videos'::text) AND (name ~ '^[A-Za-z0-9-]+/(arrival|completion)[.](mp4|webm|mov)$'::text) AND (EXISTS ( SELECT 1
   FROM bookings b
  WHERE ((b.id = split_part(objects.name, '/'::text, 1)) AND (b.worker_id = ( SELECT auth.uid() AS uid)) AND (((split_part(objects.name, '/'::text, 2) ~~ 'arrival.%'::text) AND (b.status = ANY (ARRAY['Arrived'::text, 'Completed'::text]))) OR ((split_part(objects.name, '/'::text, 2) ~~ 'completion.%'::text) AND (b.status = 'Completed'::text))))))));

CREATE POLICY "qf_booking_videos_read" ON "storage"."objects" AS PERMISSIVE FOR SELECT TO "authenticated" USING (((bucket_id = 'booking-videos'::text) AND (( SELECT is_admin() AS is_admin) OR (EXISTS ( SELECT 1
   FROM bookings b
  WHERE ((b.id = split_part(objects.name, '/'::text, 1)) AND ((b.user_id = ( SELECT auth.uid() AS uid)) OR (b.worker_id = ( SELECT auth.uid() AS uid)))))))));

CREATE POLICY "qf_price_evidence_read" ON "storage"."objects" AS PERMISSIVE FOR SELECT TO "authenticated" USING (((bucket_id = 'qf-price-evidence'::text) AND (is_admin() OR (EXISTS ( SELECT 1
   FROM bookings b
  WHERE ((b.id = split_part(objects.name, '/'::text, 2)) AND ((b.worker_id = auth.uid()) OR ((b.user_id = auth.uid()) AND ((b.workload_revision ->> 'evidence_path'::text) = objects.name)))))))));

CREATE POLICY "qf_price_evidence_upload" ON "storage"."objects" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (((bucket_id = 'qf-price-evidence'::text) AND (split_part(name, '/'::text, 1) = (auth.uid())::text) AND (name ~ '^[0-9a-f-]{36}/[A-Za-z0-9-]+/[0-9a-f-]{36}[.](jpg|jpeg|png)$'::text) AND (EXISTS ( SELECT 1
   FROM bookings b
  WHERE ((b.id = split_part(objects.name, '/'::text, 2)) AND (b.worker_id = auth.uid()) AND (b.status = 'Arrived'::text) AND (b.qf_paid_at IS NULL))))));

CREATE POLICY "qf_request_photos_insert" ON "storage"."objects" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (((bucket_id = 'request-photos'::text) AND (name ~ '^[0-9a-f-]{36}/[1-3][.]jpg$'::text) AND (EXISTS ( SELECT 1
   FROM service_requests r
  WHERE (((r.id)::text = split_part(objects.name, '/'::text, 1)) AND (r.user_id = auth.uid()) AND (r.status = 'open'::text))))));

CREATE POLICY "qf_request_photos_read" ON "storage"."objects" AS PERMISSIVE FOR SELECT TO "authenticated" USING (((bucket_id = 'request-photos'::text) AND
CASE
    WHEN (name ~ '^[0-9a-f-]{36}/[1-3][.]jpg$'::text) THEN qf_can_view_request_photo((split_part(name, '/'::text, 1))::uuid)
    ELSE false
END));

CREATE POLICY "qf_request_videos_insert" ON "storage"."objects" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (((bucket_id = 'request-videos'::text) AND (name ~ '^[0-9a-f-]{36}/video[.](mp4|webm|mov)$'::text) AND (EXISTS ( SELECT 1
   FROM service_requests r
  WHERE (((r.id)::text = split_part(objects.name, '/'::text, 1)) AND (r.user_id = auth.uid()) AND (r.status = 'open'::text))))));

CREATE POLICY "qf_request_videos_read" ON "storage"."objects" AS PERMISSIVE FOR SELECT TO "authenticated" USING (((bucket_id = 'request-videos'::text) AND
CASE
    WHEN (name ~ '^[0-9a-f-]{36}/video[.](mp4|webm|mov)$'::text) THEN qf_can_view_request_photo((split_part(name, '/'::text, 1))::uuid)
    ELSE false
END));

CREATE POLICY "qf_worker_photos_own_read" ON "storage"."objects" AS PERMISSIVE FOR SELECT TO "authenticated" USING (((bucket_id = 'worker-photos'::text) AND (owner_id = (( SELECT auth.uid() AS uid))::text)));

CREATE POLICY "workers_can_upload_booking_photos" ON "storage"."objects" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (((bucket_id = 'booking-photos'::text) AND (name ~ '^(arrival|completion)_[A-Za-z0-9-]+_[0-9]+[.](jpg|jpeg|png)$'::text) AND (EXISTS ( SELECT 1
   FROM bookings b
  WHERE ((b.id = split_part(objects.name, '_'::text, 2)) AND (b.worker_id = ( SELECT auth.uid() AS uid)) AND (((split_part(objects.name, '_'::text, 1) = 'arrival'::text) AND (b.status = ANY (ARRAY['Arrived'::text, 'Completed'::text]))) OR ((split_part(objects.name, '_'::text, 1) = 'completion'::text) AND (b.status = 'Completed'::text))))))));
COMMIT;
