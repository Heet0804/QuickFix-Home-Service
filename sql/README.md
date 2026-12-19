# QuickFix B8 SQL Snapshot

Synchronized from live Supabase database metadata.

## Coverage

- 25 public tables
- 299 columns
- 103 application functions
- 144 constraints
- 56 indexes
- 40 application triggers
- 8 sequences
- 63 public RLS policies
- 9 storage policies
- 3 storage buckets
- 7 realtime tables
- Explicit function, table, sequence and column grants

The Supabase platform helper rls_auto_enable is excluded.
Platform-managed schemas and internal objects are not
recreated.

## Installation

Use ONLY a new disposable Supabase project.

Required platform schemas, roles, extensions and the
supabase_realtime publication must already exist.
PostgreSQL must support the exported privileges,
including MAINTAIN.

Run migrations.sql once.

Alternatively run the following files in order:

1. schema.sql
2. indexes.sql
3. functions.sql
4. policies.sql
5. storage.sql

Do not use both methods.

Run verify_snapshot.sql for read-only verification.

The scheduler is separate and requires explicit opt-in.

Historical rollback and worker location migration files
are disabled. Old versions remain in Git history.

seed.sql remains unchanged and contains historical
development fixtures, not current production data.

## Limitations

This is an application-definition snapshot.
It is not a production migration or disaster-recovery backup.

Platform privileges and managed objects remain platform
prerequisites. No production row data or sequence current
values are copied.

Fresh installation and runtime regression testing are
required separately.

Never run installation scripts against the existing
production QuickFix database.

## Subsequent Security Updates

The checked-in definitions include administrator aal2 enforcement, secure booking contact and customer-facing professional statistics RPCs, and restricted anonymous execution permissions. Installation scripts must never be executed against production.


### Exclusive account role protection

Each authentication identity may have only one application
role profile: customer, professional or administrator.

The database rejects conflicting profile creation using three
role-isolation triggers and transaction-level advisory locking.

The customer role constraint permits only the user role.
Existing production duplicate cleanup is not included in
fresh-install scripts.

Production role-isolation verification:
- Customer-worker overlaps: 0
- Customer-admin overlaps: 0
- Worker-admin overlaps: 0
- Active protection triggers: 3
- Sequential cross-role regression: 7/7 PASS
- Concurrent runtime stress verification: pending
