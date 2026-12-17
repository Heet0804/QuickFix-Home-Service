# Product Requirements Document - QuickFix

## Product Overview

QuickFix is a home-services marketplace in which customers request work and eligible professionals compete through quotations.

The primary workflow is request, quotation, negotiation, checkout, assignment, service completion and review.

## Target Users

- Customers exploring home-service booking.
- Professionals managing service requests and assigned jobs.
- Administrators monitoring marketplace activity and maintaining platform rules.

## Product Goals

- Simplify service discovery and request creation.
- Make professional pricing and negotiation transparent.
- Provide clear booking progress and service verification.
- Support professional availability, earnings and feedback.
- Provide secure role-based administration.
- Deliver a consistent responsive experience.

## Functional Scope

| Module | Requirements |
| --- | --- |
| Authentication | Registration, login, recovery, session restoration and role routing |
| Service discovery | Twelve categories, partial search and category-specific requests |
| Matching | Category, area, distance, verification and availability |
| Quotations | Submission, comparison, counter-offers, acceptance and decline |
| Checkout | Server-validated amounts and simulated payment |
| Service lifecycle | Assignment, tracking, arrival, completion and cancellation |
| Scheduling | Normal, emergency and eligible recurring requests |
| Rewards | QuickCoins, QuickPass and applicable discounts |
| Feedback | Structured reviews, ratings, achievements and moderation |
| Professional tools | Profile, verification, availability, jobs and statistics |
| Administration | Verification, disputes, campaigns, pricing and monitoring |

## Business Rules

- Normal scheduling is available between 08:30 and 20:30 IST.
- Emergency requests are limited to eligible electricians and plumbers.
- Negotiation is limited to three rounds.
- The customer cannot decrease an existing negotiation offer.
- The professional cannot increase a revised negotiation price.
- Confirmed checkout is required before an agreed quote becomes a booking.
- Recurring requests are restricted to eligible non-emergency services.
- Reviews and rewards must be linked to authorized completed bookings.
- Privileged professional and administrator fields must not be editable by unauthorized users.

## Non-Functional Goals

Security, responsive design, accessibility, performance, reliable state management, understandable feedback and maintainable code.

## Out of Scope

- Real payment collection.
- Commercial service dispatch.
- Production security certification.
- Additional features during final stabilization.

Success is measured using documented acceptance tests, independent negative-case testing and release verification, rather than a single automated audit score.

See [SRS](SRS.md) and [Testing](TESTING.md).

Documentation baseline: source commit `bb49549`. Updated in Phase 18.31, Part 1.

**Database boundary:** The checked-in SQL is a 2026-12-03 snapshot, not a verified export of the current live database. Later frontend and database changes require reconciliation before a fresh deployment.
