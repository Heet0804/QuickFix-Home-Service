> **Pricing V2 update:** Combined installation uses migrations.sql, which now includes the V2 reconciliation. For split installation, run pricing-v2-reconciliation.sql after storage.sql. Original snapshot counts are historical; fresh disposable installation testing is pending. Do not run the full installation on production.

# QuickFix live SQL snapshot — 2026-12-30 IST

This fresh-install application-definition baseline was reconciled from the shared live Supabase metadata export (2,245 objects). Both projects receive the same independent copy.

## Original export coverage

36 public tables, 420 columns, 193 constraints, 83 indexes, 9 sequences, 177 application functions, 51 public triggers, 68 public policies, 17 storage policies, 7 storage buckets, 7 realtime table mappings, 10 numeric business settings, 666 table grant entries, 22 column grants and 466 function grant entries. The previous auth signup hook is carried forward from the historical repository snapshot; its live attachment was outside the public-schema export. Platform prerequisites/default privileges are recorded in the manifest instead of overwriting managed platform roles or schemas.

## IMPORTANT — fresh disposable Supabase only

Never run these installation scripts against the existing production QuickFix database. The production changes are already applied. This is a consolidated baseline, not an incremental production migration or disaster-recovery backup.

Use a fresh disposable Supabase project with the required managed auth/storage schemas, roles, extensions, and supabase_realtime publication already present. The server must support the exported grants (including MAINTAIN). Run **migrations.sql** once, or run **schema.sql**, **indexes.sql**, **functions.sql**, **policies.sql**, **storage.sql**, **pricing-v2-reconciliation.sql** in that exact order, not both methods. Then run verify_snapshot.sql for read-only structural checks.

Historical migration files, rollback.sql, seed.sql, and scheduled_jobs.sql are preserved. Do not replay old migrations after this consolidated snapshot. The current numeric business settings are initialized by the baseline, and the leave observation clock starts at the disposable environment's creation time. Historical fixture data is not a production export. Service catalog, areas and any other desired reference data must be populated separately and reviewed; no customer, worker, booking, OTP, storage file, or sequence counter data are included. The scheduler is explicitly separate.

## Verification status

Static counts and generation were checked against the supplied live export. No fresh Supabase project has been provisioned or executed; installation testing and full end-to-end runtime testing remain pending. The export excluded managed auth/storage internals, production row data, secret values, external Edge Function deployment configuration and live scheduled-job definitions. The checked-in auth hook is carried forward rather than claimed live-verified. The current public function ACLs include the final restrictions on the worker location trigger and anonymous worker eligibility execution.

See live_snapshot_manifest.json for metadata counts, extension prerequisites and SQL file checksums.

The incremental Pricing V2 reconciliation includes 33 exported function definitions and permission updates. Original export counts are historical; no fresh live inventory or installation is claimed.
