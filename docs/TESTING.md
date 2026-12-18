# Testing Strategy - QuickFix

## Objective

Verify complete application behavior across public, customer and professional workflows.

Positive-path testing alone is insufficient.

## Environment

Use isolated test accounts, fictional addresses, sample documents and an approved disposable backend wherever practical.

Use multiple customer and professional identities for ownership and concurrency testing.

## Testing Matrix

| ID | Module | Required test scenarios |
| --- | --- | --- |
| T01 | Public pages | Navigation, links, categories, search, 404 and guest restrictions |
| T02 | Authentication | Empty fields, incorrect passwords, duplicate registration, recovery and expired sessions |
| T03 | Authorization | Wrong roles, guest access and cross-account access |
| T04 | Registration | Required documents, invalid experience, radius and category |
| T05 | Request creation | Missing values, invalid schedules, denied location and duplicate submission |
| T06 | Matching | Wrong service, unavailable worker, outside radius and unverified worker |
| T07 | Quotations | Multiple offers, invalid prices, stale amounts, expiration and negotiation limits |
| T08 | Checkout | Unsupported payment method, stale price, double clicks and concurrent confirmation |
| T09 | Booking lifecycle | Valid and invalid state transitions |
| T10 | OTP | Incorrect, repeated, unauthorized and out-of-order verification |
| T11 | Cancellation | Allowed and rejected cancellation scenarios |
| T12 | History | Expired requests and protection of active or unrated bookings |
| T13 | Recurrence | Weekly/monthly generation, duplicates and emergency rejection |
| T14 | Emergency | Shift boundaries, overnight dates and category restrictions |
| T15 | QuickCoins | Balance, redemption, invalid amounts and duplicate rewards |
| T16 | QuickPass | Activation, eligibility, reservation and consumption |
| T17 | Reviews | Invalid ratings, duplicate reviews and unauthorized submissions |
| T18 | Maps | Permission denial, stale location and provider errors |
| T20 | Storage | File validation, private access and signed URL permissions |
| T21 | Responsive UI | Narrow mobile, tablet and desktop layouts |
| T22 | Accessibility | Keyboard, focus, labels, contrast and reduced motion |
| T23 | Network failures | Offline operations, retries, reconnects and timeout behavior |
| T24 | Notifications | Duplicate sounds, missing notifications and error feedback |
| T25 | Deployment | Routes, HTTPS, headers, metadata and recovery URLs |

## Automated Testing

Use browser automation such as Playwright for reproducible authenticated workflows and independent browser contexts.

Every test must assert the expected state, not simply confirm that a button was clicked.

Public URL-only scanners cannot establish complete authenticated or database-level coverage.

## Performance Testing

- Run Lighthouse across public and authenticated routes.
- Test throttled mobile networks.
- Measure loading, responsiveness and layout stability.
- Compare repeated measurements.
- Inspect slow requests and database operations before optimization.

## Load Testing

Use authorized staging and increase concurrency gradually.

Record response times, p95 latency, errors and service limits.

A test of concurrent static HTML requests does not prove that the backend can handle the same number of simultaneous booking workflows.

## Security Testing

Review database permissions, RLS, RPC validation and file access.

Run repository secret scanning and document findings without including secret values.

## Device Testing

Use representative Android, iOS, tablet and desktop browser configurations.

Emulated device testing supplements real-device testing; it does not replace it.

## Reporting Format

For every test record:

- Test ID and environment.
- Application commit and deployment.
- Setup and account role.
- Reproduction steps.
- Expected and actual behavior.
- Pass, fail or blocked result.
- Severity and supporting evidence.
- Recommended fix and regression result.

## Recorded Status

All 14 JavaScript files passed reported syntax validation after the UI/UX corrections.

Previous public audits, load checks and secret scans are historical evidence. Repeat relevant checks after changes.

Full independent end-to-end sign-off remains pending.

Documentation refreshed on 19 December 2026 against the current repository snapshot.

**Database boundary:** The repository contains the B8 synchronized application-definition snapshot and subsequent security updates. It is not a production migration or a complete disaster-recovery backup. Fresh installation and live verification remain separate requirements.

## Latest Recorded Test Results

| Test | Recorded result |
| --- | --- |
| Automated regression | 164/164 passed |
| Responsive skeleton checks | 160/160 passed |
| Skeleton loading transitions | Mocked checks passed |
| Light/dark and reduced motion | Passed |
| Gitleaks historical findings | 13/13 classified as public anon |
| Production Autocannon | Inconclusive |
| Latest CLI Lighthouse | Blocked by HTTP 403 |
| Final live manual testing | Pending |

Offline and mocked checks do not establish complete live workflow coverage.
