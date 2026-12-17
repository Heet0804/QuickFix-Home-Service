# QuickFix SQL Package

## Current Documentation Status

The included SQL package is a historical database snapshot dated 2026-12-03.

Phase 18.31 Part 1 updates documentation only. No SQL definitions have been modified.

## Important Limitations

Later security, recurring request, booking lifecycle, review, payment and pass-related changes may not be represented in this snapshot.

Known differences include:

- The current post_request call includes recurrence input.
- The frontend calls newer review-related operations.
- Booking photo storage was subsequently reported as private.
- Later database grants, triggers, policies and function signatures require reconciliation.

Do not treat this package as a current live database export or execute it against the deployed database.

## Fresh Development Environment

Obtain an approved current database definition and required reference data before installing a new backend.

Use a disposable Supabase project for installation and destructive testing.

Never execute rollback.sql against a live project.

## Historical Snapshot Instructions

The original installation and validation notes below are preserved for reference to the dated SQL package only.

QuickFix SQL package — 2026-12-03
Snapshot of live definitions, not an upgrade script for the deployed project. Never run these scripts against production. No live customer, worker, booking, OTP or credential data is included.
Fresh Supabase installation (disposable project)
Use migrations.sql alone, OR run schema.sql, indexes.sql, functions.sql, policies.sql, storage.sql in that order. Do not use both paths. Run as postgres in a fresh Supabase project with auth, storage, roles and supabase_realtime already provisioned. Verify pgcrypto and uuid-ossp in extensions; platform extensions and event triggers are not installed or changed by these scripts. The platform rls_auto_enable function is recorded as a comment only. Default privileges for postgres and supabase_admin are platform prerequisites; explicit application grants are set in the scripts. Existing project objects or publication membership may cause installation to fail; do not rerun blindly.

seed.sql is optional, one-time development fixtures (five areas and three campaigns), not a live data export. Provision a real linked administrator separately. Live app_settings values and service_catalog rows have not been exported into this package; obtain approved reference data before functional testing. Do not use guessed pricing or payment configuration.
Rollback
rollback.sql is destructive teardown, not a production rollback. Only on a disposable project, explicitly set SET quickfix.allow_dev_teardown = 'yes'; in the same session before running. It intentionally retains storage buckets/files and platform-managed objects. No CASCADE; external dependencies or missing relations can cause a safe failure. It is not a partial-install recovery script.
Validation status
21 tables, 250 columns, 111 constraints, seven sequences; 65 application function definitions plus one platform helper recorded for reference, 21 regular triggers, 58 public policies and nine storage policies, 418 exported table privilege entries, 17 secondary indexes, seven realtime tables. Function bodies and policy expressions copied from exports; index/bucket/realtime configuration based on recorded earlier results. Combined script uses the previously generated schema snapshot. Numeric typmods, column-level grants, platform configuration and exact index parity have not been independently established. No PostgreSQL execution or end-to-end test performed. Existing security audit findings remain open; this is synchronization, not security signoff. Existing historical migration remains available in Git history. No payment logic intentionally changed.

Documentation baseline: source commit `bb49549`. Updated in Phase 18.31, Part 1.
