# System Architecture - QuickFix

## Overview

Two frontend implementations communicate with a shared cloud-hosted Supabase backend.

    Customer / Professional / Administrator
                     |
         Vanilla HTML or Next.js frontend
                     |
                   Supabase
           Auth / PostgreSQL / RLS
           Storage / Realtime / RPCs
                     |
               Edge Functions
             Routing / Translation

## Frontend Source Map

| Area | Vanilla edition | Next.js edition |
|---|---|---|
| Landing | landing.html, js/landing/ | app/landing/, components/landing/ |
| Authentication | auth.html, js/auth/ | app/auth/, components/auth/ |
| Customer | index.html, js/customer/index.js | app/customer/, components/customer/ |
| Professional | worker-dashboard.html, js/worker/ | app/professional/, components/worker/ |
| Administrator | admin.html, js/admin/ | app/admin/, components/admin/ |
| Warranty | js/common/qf-warranty.js | components/qf-warranty.tsx |
| Shared utilities | js/common/ | lib/, components/ |
| Styles | css/ | public/css/ |
| Routing | vercel.json | next.config.mjs, proxy.ts, App Router |

Legacy HTML/JavaScript files retained in the Next.js repository are migration references, not the primary React application.

## Backend Architecture

- Supabase Auth restores identity and sessions.
- PostgreSQL stores bookings, requests, quotations, rewards and moderation records.
- RLS and grants control direct table and file access.
- Protected RPCs enforce prices, bookings, OTPs, investigations, warranty and loyalty.
- Storage holds permitted photos, videos and supporting evidence.
- Realtime and refresh operations synchronize relevant application state.
- Edge Functions handle Geoapify routing and Sarvam translation.

## Booking Lifecycle

The request and negotiated quotation become a booking through authorized checkout. The professional navigates to the customer and verifies arrival. The accepted price remains valid unless an optional adjustment is proposed.

A pending increase blocks completion. A valid reduction is automatic. Rejected increases cancel the booking.

Eligible completed bookings contribute to rewards and warranty eligibility.

## Shared Business Rules

Pricing is progressive and server-authoritative. Legacy paths and QuickPass retain their applicable rules.

Job Watch, warranty and loyalty are database-driven features exposed through existing dashboards and dialogs.

See [Current Release Status](RELEASE_STATUS.md).

## Architectural Limitations

- Browser GPS is subject to operating-system permissions and throttling.
- No separate real payment gateway or commercial settlement system exists.
- Route guards support UX but do not replace database authorization.
- A historical SQL snapshot is not sufficient to reproduce the latest live backend.
