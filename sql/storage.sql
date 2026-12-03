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