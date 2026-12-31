> **Pricing V2 update:** Combined installation uses migrations.sql, which now includes the V2 reconciliation. For split installation, run pricing-v2-reconciliation.sql after storage.sql. Original snapshot counts are historical; fresh disposable installation testing is pending. Do not run the full installation on production.

> **Current SQL baseline (2026-12-30):** See [LIVE_SNAPSHOT_README.md](LIVE_SNAPSHOT_README.md) for the reconciled database snapshot, installation instructions and current object counts. Older snapshot statistics below are historical. Fresh disposable database installation testing remains pending. Never run installation scripts on production.

<!-- QF-LIVE-SNAPSHOT-2026-12-30 -->

> Current release warning (30 December 2026):
>
> This directory contains the historical B8 definition snapshot and earlier migrations.
> Recent progressive pricing, optional quotation, Job Watch, warranty and loyalty migrations applied through the Supabase SQL Editor are not fully represented here.
>
> Do not execute these installation or rollback scripts against the active database.
> Reconcile the recent live definitions into reviewed migrations before a fresh installation or release sign-off.
> See [Current Release Status](../docs/RELEASE_STATUS.md).

# QuickFix B8 SQL Snapshot

Synchronized from live Supabase database metadata.

## Coverage

- 25 public tables
- 305 columns
- 110 application functions
- 148 constraints
- 56 indexes
- 41 application triggers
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


## Preferred professional (Task 1)

A completed booking can initiate a one-time request restricted
to the same professional.

The backend verifies ownership, availability, category, service
radius and quotation worker.

Preference fees:
- Rs 50: Househelp, Cleaner.
- Rs 60: Electrician, Plumber, Carpenter, Painter, Massage & Wellness.
- Rs 70: Locksmith, Appliance Repair, Mason, Pest Control, Packers & Movers.

The emergency multiplier applies to the preference fee.

30% of the preference fee, rounded to whole rupees, is added
to worker earnings. Existing service pricing remains unchanged.

QuickPass is not used for preferred requests. Discounts cannot
reduce the preference fee.

Switching an existing preferred request to a normal request
requires explicit cancellation and customer action.

## Task 2 — commission

Normal and emergency worker shares are independent app_settings fractions,
initially 0.60 each.

The remainder of the emergency-adjusted service price belongs to QuickFix
before benefits. No additional platform fee applies to new bookings.

Preferred fee is unchanged: 30% worker (rounded), remainder QuickFix.

QuickCoins and QuickPass eligibility and discount rules are unchanged.

New bookings store worker_share_snapshot and worker_earning.
Existing bookings are not rewritten.

Legacy pending bookings without a snapshot retain the previous worker_share
acceptance rule. Retired fee settings remain zero for cached clients.

Admin booking analytics use recorded customer and worker amounts,
not current settings; non-pass balance is not profit.

## Task 3 - Emergency service expansion
Emergency categories: Electrician, Plumber, Locksmith, Appliance Repair, Househelp and Cleaner. Hours remain 8:30 PM to 8:30 AM IST. Approval, emergency opt-in, suspension, shift tracking, reachability and radius rules remain in force. Existing workers are not automatically enrolled. New registrations can opt in; existing workers must be enrolled with their consent through authorized administration. Negotiation, preferred fee, 1.5x default multiplier, independent worker shares, QuickCoins and QuickPass are unchanged.

### Workload details and revision

Cleaner requests record workload (light, regular, deep) and 1–1000 rooms/areas in the original description; Househelp utensil fields are unchanged.
For new cash or simulated GPay Househelp/Cleaner bookings after arrival, the assigned professional may propose one extra base service charge with a reason. The booked multiplier and worker share remain fixed. The customer alone can approve or decline; the worker can withdraw. Pending requests block completion. Declined/withdrawn requests leave amounts unchanged. QuickPass and pre-migration bookings cannot be revised. Approval preserves existing preference fee and discounts, with incremental simulated GPay or cash; no actual payment service is called. Original request notes and recurring workload remain unchanged. The pricing display is unchanged.
