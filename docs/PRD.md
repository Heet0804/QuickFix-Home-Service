# Product Requirements Document - QuickFix

## Product Overview

QuickFix is a home-services marketplace in which customers request work and eligible professionals compete through quotations.

The primary workflow is request, quotation, negotiation, checkout, assignment, service completion and review.

## Target Users

- Customers exploring home-service booking.
- Professionals managing service requests and assigned jobs.

## Product Goals

- Simplify service discovery and request creation.
- Make professional pricing and negotiation transparent.
- Provide clear booking progress and service verification.
- Support professional availability, earnings and feedback.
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
| Feedback | Structured reviews, ratings and achievements |
| Professional tools | Profile, verification, availability, jobs and statistics |

## Business Rules

- Normal scheduling is available between 08:30 and 20:30 IST.
- Emergency requests are limited to eligible Electrician, Plumber, Locksmith, Appliance Repair, Househelp and Cleaner professionals.
- Negotiation is limited to three rounds.
- The customer cannot decrease an existing negotiation offer.
- The professional cannot increase a revised negotiation price.
- Confirmed checkout is required before an agreed quote becomes a booking.
- Recurring requests are restricted to eligible non-emergency services.
- Reviews and rewards must be linked to authorized completed bookings.
- Protected account fields must not be editable by unauthorized users.

## Non-Functional Goals

Security, responsive design, accessibility, performance, reliable state management, understandable feedback and maintainable code.

## Out of Scope

- Real payment collection.
- Commercial service dispatch.
- Production security certification.
- Additional features during final stabilization.

Success is measured using documented acceptance tests, independent negative-case testing and release verification, rather than a single automated audit score.

See [SRS](SRS.md) and [Testing](TESTING.md).

Documentation refreshed on 19 December 2026 against the current repository snapshot.

**Database boundary:** The repository contains the B8 synchronized application-definition snapshot and subsequent security updates. It is not a production migration or a complete disaster-recovery backup. Fresh installation and live verification remain separate requirements.

## Final Experience Refinements

The application includes selective loading placeholders, responsive booking and payment summaries, and consistent success/error sounds. Administrator access requires additional authentication assurance.
