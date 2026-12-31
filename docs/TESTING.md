# Final Testing Strategy - QuickFix

## Objective

Verify both frontend implementations against the shared backend before project closure.

Use test accounts, fictional locations and safe sample media. Do not use real payments or destructive production database tests.

## Functional Test Matrix

| ID | Scenario | Expected result |
|---|---|---|
| T01 | Public pages and legal navigation | Correct accessible destinations |
| T02 | Login, registration, recovery | Correct account context |
| T03 | Direct admin/customer/worker URLs | Correct role protection and routing |
| T04 | Normal and emergency scheduling | Correct category and shift restrictions |
| T05 | Worker goes online from new location | Current GPS used for eligibility and routing |
| T06 | Directions and stale location | Accurate route or clear fallback |
| T07 | Customer problem media | Authorized upload and retrieval |
| T08 | Itemized quotations and ratings | Correct price breakdown and worker information |
| T09 | Negotiation and stale quote | Correct limit and duplicate protection |
| T10 | Initial checkout | Quotation, integer fees, benefits and total match Pricing V2; visiting fee is zero |
| T11 | Progressive normal/emergency pricing | All slab boundaries and amounts match |
| T12 | Completion without revision | Allowed when other conditions are met |
| T13 | Reduced price | Automatically applied with recalculated earnings |
| T14 | Increased price | Approval required |
| T15 | Pending increase | Completion blocked |
| T16 | Customer rejects increase | Booking cancelled |
| T17 | Pre-arrival cancellation | No visit compensation |
| T18 | Genuine eligible post-arrival rejection | Zero V2 compensation; historical eligible compensation remains compatible |
| T19 | Suspicious increase | Evidence required; cancellation review |
| T20 | Worker cancellation | No visit compensation |
| T21 | Independent follow-ups | Own answers accepted; contradictions flagged |
| T22 | Job Watch | Admin evidence, decisions and history |
| T23 | Disciplinary action | Authorized warning/suspension and notice |
| T24 | Arrival/completion OTP | Incorrect, repeated and unauthorized codes rejected |
| T25 | Simulated GPay | Outstanding state and payment/completion ordering |
| T26 | Worker service media | Before/after upload and authorized admin review |
| T27 | Warranty submission | Eligible within 168 hours; duplicate and expired blocked |
| T28 | Warranty resolution | Admin approval, worker response and customer confirmation |
| T29 | Unsuccessful rework | Returns to administrator review |
| T30 | Loyalty milestones | Rewards at 5, 10, 20, 30 and later milestones |
| T31 | Loyalty checkout | Fee cap, full quotation earnings unchanged |
| T32 | Loyalty cancellation | Reserved credit restored |
| T33 | Discounted price reduction | Excess loyalty returned |
| T34 | Concurrent checkout | No double redemption; stale preview rejected |
| T35 | QuickCoins and QuickPass | Existing benefits remain correct |
| T36 | Cross-account requests and storage | Unauthorized access denied |
| T37 | Mobile/tablet/desktop | No broken modal or layout |
| T38 | Themes, keyboard and accessibility | Consistent accessible behavior |
| T39 | Offline, provider or timeout errors | Recoverable and accurate status |
| T40 | Build and deployment | Correct release commit and compatible backend |

## Pricing Boundary Tests

Test service amounts of 160, 200, 201, 400, 500, 501 and 700 for both normal and emergency modes.

See [Current Release Status](RELEASE_STATUS.md) for expected V2 fee and earnings reference amounts.

## Reported Checks

- Pricing computations and completion eligibility checks passed.
- Fraud detection, RLS and independent follow-up checks passed.
- Admin Job Watch permission and RPC checks passed.
- Warranty backend checks: 32/32 reported passed.
- Loyalty backend checks: 38/38 reported passed.

These are reported phase-level checks, not a comprehensive live end-to-end result.

## Release Evidence

For each test record:

- Edition, commit and deployment.
- Backend environment and account role.
- Reproduction steps.
- Expected/actual result.
- Pass, fail or blocked.
- Evidence, severity and regression outcome.

Retest critical workflows after each verified fix.

## Performance

Repeat relevant browser performance and authorized staging load tests. Historical blocked or inconclusive audits are not successful release measurements.

## Final Regression Additions

- Run node tests/qa-source.cjs from the repository root.
- Run npm run typecheck and npm run build.
- Read tests/e2e/README.md before optional Playwright smoke testing.
- Verify direct accept, negotiate and decline actions.
- Verify the quote editor and negotiated itemized breakdown.
- Verify Cash/GPay confirmation animation and subsequent summary.
- Test GPS capture, rotation, pinch zoom, initial route latency, route trimming, alternate-route recalculation, camera following, near-destination zoom and ETA/speed display.
- Check admin media evidence, Job Watch, warranty and independent detail sections.
- Validate pull-to-refresh and both themes on mobile.
- Confirm legacy bookings remain unchanged and retired RPCs reject direct client calls.

Reported: 200,000 pricing combinations, basic route regression checks, TypeScript validation and 10/10 backend permission checks passed. Browser smoke tests were added; completed full execution is not established here.
