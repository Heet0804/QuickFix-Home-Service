# Software Requirements Specification - QuickFix

## System Context

QuickFix is a static multi-page web application backed by Supabase Auth, PostgreSQL, Storage, Realtime and Edge Functions.

## Functional Requirements

| ID | Requirement |
| --- | --- |
| AUTH-01 | Validate required registration and login fields |
| AUTH-02 | Support password recovery and persistent sessions |
| AUTH-03 | Verify authenticated roles and reject unauthorized destinations |
| AUTH-04 | Prevent incomplete professional setup from granting another role |
| DISC-01 | Support all twelve standardized service categories |
| DISC-02 | Support partial category search and preserve eligible service selection through authentication |
| REQ-01 | Collect category, description, address, location, area and schedule |
| REQ-02 | Preserve appropriate booking drafts without cross-account leakage |
| REQ-03 | Validate matching eligibility and emergency restrictions |
| REQ-04 | Preserve expired requests as read-only history |
| QUOTE-01 | Permit eligible professionals to submit valid quotations |
| QUOTE-02 | Allow customers to compare, accept, decline and counter quotations |
| QUOTE-03 | Enforce round limits, price direction and expected-price validation |
| BOOK-01 | Confirm bookings through server-authorized checkout |
| BOOK-02 | Reject past schedules and invalid normal service slots |
| BOOK-03 | Revalidate emergency eligibility when the service window changes |
| BOOK-04 | Support eligible weekly and monthly recurrence without duplicates |
| BOOK-05 | Prevent history clearing from removing active or unrated completed bookings |
| PAY-01 | Simulate cash and digital checkout without collecting real money |
| PAY-02 | Validate payment methods, totals, discounts and QR payment states |
| OTP-01 | Validate arrival and completion using authorized OTP operations |
| OTP-02 | Reject invalid, repeated or out-of-order lifecycle operations |
| MAP-01 | Support confirmed customer map locations and permitted worker tracking |
| MAP-02 | Handle location denial, stale GPS and external routing failures |
| PASS-01 | Validate QuickCoins redemption and QuickPass eligibility |
| PASS-02 | Protect pass activation, reservation and visit consumption |
| REV-01 | Allow one authorized review per eligible completed booking |
| REV-02 | Support structured feedback and protected reward/statistic updates |
| PRO-01 | Support verification, availability, quotations and assigned jobs |
| UI-01 | Provide responsive navigation, themes, focus and accessible dialogs |
| UI-02 | Provide loading, empty, error and retry states |
| UI-03 | Respect reduced-motion preferences and meaningful sound feedback |

## Scheduling Constraints

Normal slots begin at 08:30 IST and end before 20:30 IST.

Emergency scheduling applies outside normal hours, subject to service category and professional eligibility.

The backend remains authoritative for availability, prices, ownership, booking transitions, recurrence and financial state.

## Non-Functional Requirements

- Security: authenticated ownership checks, RLS, protected fields and private sensitive files.
- Reliability: duplicate prevention and safe handling of failed writes.
- Accessibility: keyboard navigation, descriptive labels, focus handling and contrast.
- Performance: measure public and authenticated routes separately.
- Compatibility: modern desktop and mobile browsers.
- Privacy: fictional data and simulated payments only.

## Acceptance

Each requirement must have observable acceptance criteria and corresponding positive, negative or edge-case tests.

See [Testing](TESTING.md), [Security](SECURITY.md) and [API](API.md).

Documentation refreshed on 19 December 2026 against the current repository snapshot.

**Database boundary:** The repository contains the B8 synchronized application-definition snapshot and subsequent security updates. It is not a production migration or a complete disaster-recovery backup. Fresh installation and live verification remain separate requirements.

## Additional Stabilization Requirements

- Require MFA assurance for administrator authorization.
- Restrict sensitive contact and statistics access through authorized RPCs.
- Support accessible initial loading placeholders.
- Respect reduced-motion preferences.
- Preserve existing payment and booking behavior.
