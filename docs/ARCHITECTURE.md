# System Architecture - QuickFix

## Architecture Overview

QuickFix uses a static frontend deployed on Vercel with Supabase as its backend.

There is no separate Next.js application or custom Node.js API server.

## Frontend Components

| Component | Source |
| --- | --- |
| Landing | landing.html, js/landing/landing.js |
| Authentication | auth.html, js/auth/auth.js |
| Customer | index.html, js/customer/index.js |
| Professional dashboard | worker-dashboard.html, js/worker/dashboard.js |
| Professional profile | worker-profile.html, js/worker/profile.js |
| Administrator | admin.html, js/admin/admin.js |
| Shared modules | js/common/ |
| Stylesheets | css/ |
| Routing | vercel.json |

## Backend Components

- Supabase Auth manages identity and sessions.
- PostgreSQL stores marketplace records.
- Row Level Security controls row-level access.
- Database RPCs handle privileged business operations.
- Storage manages profile, verification and booking images.
- Realtime distributes relevant application updates.
- Edge Functions mediate external provider integrations.

## Data Flow

1. A browser loads a static application page.
2. The Supabase client restores or establishes authentication.
3. Role checks establish the permitted application context.
4. The frontend issues approved table queries or RPC calls.
5. PostgreSQL enforces grants, RLS and business constraints.
6. Realtime updates or refresh operations synchronize relevant state.
7. The frontend renders the result and appropriate feedback.

## Request and Booking Lifecycle

The current design is quotation-first.

A customer creates a service request. Eligible professionals submit quotations. Negotiation and acceptance establish an agreed offer. Successful checkout creates the corresponding booking.

The booking lifecycle then handles assignment, tracking, arrival, completion, feedback and applicable rewards.

Legacy direct-booking operations are retained for compatibility but are not the primary customer journey.

## External Integrations

- Leaflet and OpenStreetMap for map rendering.
- Geoapify through the geoapify-proxy Edge Function.
- Sarvam AI through the translate-request Edge Function.
- QRCode.js for simulated payment QR generation.

## Design Principles

- Shared frontend utilities.
- Page-specific business logic.
- Server-enforced sensitive operations.
- Consistent themes and reusable interface patterns.
- No privileged provider credentials in browser JavaScript.
- Explicit handling of failed, stale or unauthorized operations.

See [Database](DATABASE.md) and [API](API.md).

Documentation baseline: source commit `bb49549`. Updated in Phase 18.31, Part 1.

**Database boundary:** The checked-in SQL is a 2026-12-03 snapshot, not a verified export of the current live database. Later frontend and database changes require reconciliation before a fresh deployment.
