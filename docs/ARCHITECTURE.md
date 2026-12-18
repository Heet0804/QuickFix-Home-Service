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

Documentation refreshed on 19 December 2026 against the current repository snapshot.

**Database boundary:** The repository contains the B8 synchronized application-definition snapshot and subsequent security updates. It is not a production migration or a complete disaster-recovery backup. Fresh installation and live verification remain separate requirements.

## Loading and Presentation

Selective skeleton placeholders support initial loading in customer, professional and administrator data sections. The shared theme supports responsive layouts, light/dark appearance and reduced motion. Mocked customer refresh checks verify preservation of existing content during same-account refreshes.
