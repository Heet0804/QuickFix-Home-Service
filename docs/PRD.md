# Product Requirements Document - QuickFix

## Product

QuickFix is a quotation-first marketplace for customers seeking home services and eligible professionals offering those services.

Both Vanilla HTML and Next.js frontends share the Supabase backend and the same business rules.

## Objectives

- Transparent service pricing and professional earnings.
- Informed selection through ratings and itemized quotations.
- Convenient booking, tracking and service verification.
- Reduced incentive for off-platform dealings.
- Customer support through warranty and loyalty rewards.
- Consistent responsive UI and role-based security.

## Functional Scope

| Domain | Requirement |
|---|---|
| Authentication | Customer/professional accounts, recovery, role routing, admin MFA |
| Marketplace | Twelve categories, requests, ratings, quotations and negotiation |
| Media | Optional problem photos/videos and before/after service evidence |
| Location | Current professional GPS, radius matching, live tracking and directions |
| Scheduling | Normal, emergency and eligible recurring requests |
| Pricing | Full agreed quotation earnings, dynamic platform/convenience fees and zero visiting fee |
| Completion | Arrival OTP, optional price adjustment, simulated payment and completion OTP |
| Cancellation | State-dependent cancellation, investigation and historical compensation compatibility |
| Moderation | Job Watch, evidence, independent follow-ups, decisions and notices |
| Warranty | Seven-day claim submission and approved rework resolution |
| Rewards | QuickCoins, QuickPass and fixed loyalty milestones |
| Legal content | Privacy, terms, refund/cancellation, professional agreement, contact and about pages |
| Administration | Verification, disputes, pricing, media and investigations |

## Business Rules

Authoritative pricing, price adjustments, cancellation, warranty and loyalty rules are documented in [Current Release Status](RELEASE_STATUS.md).

Normal service hours are 08:30-20:30 IST. Supported emergency services operate outside normal hours subject to eligibility.

Negotiation is limited to the existing three-round process. The server validates role, state, amount, ownership and available benefits.

## Out of Scope

- Real payment processing and professional settlement.
- Commercial service dispatch.
- Guaranteed screen-off/background browser location tracking.
- Formal legal or security certification.

## Acceptance

Both editions must pass the documented authenticated, negative-case, responsive and deployment checks before release closure.

See [Testing](TESTING.md) and [Verification](VERIFICATION.md).
