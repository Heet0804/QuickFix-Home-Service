# QuickFix - Current Release Status

<!-- QF-RELEASE-DOCS-2026-12-30 -->

Documentation baseline: 31 December 2026.

This document is the current reference for both frontend editions. Earlier implementation descriptions and SQL snapshots are historical where they conflict with this baseline.

## Implementation Status

| Feature | Implementation |
|---|---|
| Customer final-price modal | Implemented |
| Existing CSS and responsive UI refinements | Implemented; final visual regression pending |
| Role-based navigation and clean URLs | Implemented; deep-link behavior must be tested |
| Privacy, terms, cancellation/refund and professional agreement | Frontend pages implemented |
| Contact/Grievance, About Us and footer legal links | Frontend pages implemented |
| Fresh professional location on going online | Implemented |
| Directions for professional navigation | Implemented |
| Continuous screen-off background tracking | Future scope |
| My Bookings detail presentation | Implemented |
| Simulated cash and GPay workflows | Implemented |
| Professional ratings in quotations | Implemented |
| Customer problem photos/videos | Implemented |
| Initial and revised itemized quotations | Implemented |
| Yet-to-be-paid payment status | Implemented |
| Professional video uploads and admin media review | Implemented |
| Pricing V2: full quotation earnings, dynamic fees and zero visiting fee | Implemented |
| Optional price adjustment | Implemented |
| Job Watch and fraud mitigation | Implemented |
| Independent cancellation follow-ups | Implemented |
| Admin investigation and disciplinary actions | Implemented |
| Seven-day rework warranty | Implemented |
| Milestone loyalty discounts | Implemented |
| Final testing and project closure | Pending |

Legal pages are development-stage frontend content. Their presence does not constitute formal legal compliance approval.

## Phase 1 - Pricing V2

Pricing V2 applies to new standard quotation-based bookings.

- The professional determines the quotation through labour, parts/material and other costs.
- The professional receives the full agreed quotation.
- No fixed visiting fee is added.
- Platform and convenience fees are calculated dynamically as whole rupee amounts.
- Normal and emergency bookings use different progressive fee calculations.
- Discounts are subject to backend eligibility and available platform revenue.
- Historical bookings and QuickPass retain their applicable rules.

Illustrative standard bookings before discounts and optional preference fees:

| Booking type | Quotation | Platform fee | Convenience fee | Customer pays | Professional earns |
|---|---:|---:|---:|---:|---:|
| Normal | 150 | 10 | 7 | 167 | 150 |
| Normal | 200 | 14 | 9 | 223 | 200 |
| Normal | 300 | 24 | 14 | 338 | 300 |
| Normal | 500 | 44 | 25 | 569 | 500 |
| Normal | 700 | 70 | 35 | 805 | 700 |
| Emergency | 150 | 16 | 10 | 176 | 150 |
| Emergency | 200 | 21 | 14 | 235 | 200 |
| Emergency | 500 | 61 | 33 | 594 | 500 |
| Emergency | 700 | 96 | 48 | 844 | 700 |

All amounts are INR.

The backend function qf_quote_pricing_v2 calculates the gross service amount using inverse progressive shares and allocates the resulting fee progressively between platform and convenience fees at 60:40, 65:35 and 70:30. These are progressive fee portions, not flat rates applied to the entire quotation.

QuickFix gross fee revenue is not net profit. Actual payment settlement remains outside the demonstration scope.

## Phase 2 - Optional Price Adjustment

The accepted quotation is sufficient to complete an eligible booking.

After arrival, before an applicable payment is recorded, the assigned professional may submit an itemized replacement service quotation.

- Reduction: automatic approval.
- Increase: customer approval required.
- Pending increase: completion blocked.
- Customer rejection: booking automatically cancelled.
- Worker withdrawal of an unanswered increase: agreed pricing retained.
- Completed payment: price adjustment unavailable.
- QuickPass: not covered by the standard revision workflow.

Cash remains simulated. GPay payment acknowledgment occurs after work and required price approval, before completion. A real payment gateway and commission collection from professionals are not implemented.

## Phases 3-5 - Cancellation Protection and Job Watch

Pre-arrival eligible cancellation has no visiting compensation.

Pricing V2 bookings do not incur visiting compensation. Historical eligible bookings retain the INR 50 compensation rules.

Suspicious increases require supporting evidence. A substantial increase is flagged using the backend thresholds, including a 50% increase of at least INR 100, or an increase of at least INR 500.

Repeated post-arrival cancellations and repeated customer/professional pair patterns can trigger review.

Customer and professional provide independent follow-up responses about the cancelled service. Contradictions are flagged for investigation.

Eligible compensation can be acknowledged through the simulated visit-charge flow. Suspicious compensation remains under review. Confirmed fraud and worker-initiated cancellations do not earn visiting compensation.

Administrators review the evidence, reasons, prior incidents and compensation through the dedicated Job Watch section. Verified fraud may lead to warnings or temporary suspensions. Decisions are recorded in investigation history and professional notices.

These controls deter off-platform dealing; they cannot observe or prevent every private cash transaction.

## Phase 6 - Seven-Day Rework Warranty

Eligible completed bookings can receive warranty support within 168 hours of completion.

- Only the original customer may submit the claim.
- One claim per booking; unsuccessful rework may be returned for further review.
- Admin verifies whether the original service defect is covered.
- Approved original-issue rework has no additional labour or visiting fee.
- The professional reports completion; the customer confirms whether the issue is resolved.
- Admin can investigate unresolved cases.
- Warranty claims do not create a new paid booking.
- Rework scheduling is admin-coordinated.
- Existing disputes, pricing and professional earnings remain separate.

## Phase 7 - Loyalty Rewards

| Completed bookings | Newly unlocked reward | Lifetime accumulated rewards |
|---|---:|---:|
| 5 | 25 | 25 |
| 10 | 50 | 75 |
| 20 | 75 | 150 |
| 30 | 100 | 250 |
| 40 | 100 | 350 |
| Every subsequent 10 | 100 | Previous total + 100 |

Amounts are INR.

Only qualifying successfully completed bookings count.

The system reuses the existing milestone_discount booking field rather than adding a duplicate rewards wallet. Old random milestone discounts were replaced.

Available reward = accumulated milestone rewards - completed redemption - active booking reservations.

The loyalty discount:

- Applies automatically to eligible quotation-based cash/GPay checkout.
- Is capped by available QuickFix fee revenue after applicable QuickCoins discounts.
- Does not reduce the agreed professional quotation.
- Preserves any unused balance for later bookings.
- Is released on cancellation or rejection.
- Returns excess reserved credit when the service price decreases.
- Does not consume additional loyalty credit when a quotation increases.

QuickPass completions can count towards milestones, but QuickPass bookings do not redeem loyalty discounts.

## Phase 8 - Release Closure

Pending:

- Authenticated customer/professional/admin end-to-end testing in both editions.
- Visual and mobile regression testing.
- Next.js typecheck and production build verification for the release commit.
- Fresh disposable installation testing of the reconciled SQL snapshot.
- Verification of deployed frontend/backend compatibility.
- Release sign-off and correction of genuine defects.

Reported phase-level SQL checks passed. These results are not equivalent to a completed live booking workflow or production release approval.

## Latest Tracking and UI Refinements

- Current GPS capture when a professional goes online.
- Touch-controlled map movement, pinch zoom and map rotation.
- Faster foreground location updates and smooth marker movement.
- Initial route prefetch and route-loading feedback.
- Automatic rerouting when the professional deviates from the route.
- Remaining-route trimming to remove already travelled segments.
- Automatic camera following and proximity-based zoom, with manual map interaction preserved.
- Distance, ETA and speed display refinements.
- Separate professional quotation editor and notification navigation.
- Direct quotation actions without requiring expansion of price details.
- Itemized quotation, platform fee, convenience fee and payable amount.
- Full-screen animated booking confirmation followed by a simple booking summary.
- Separate Quick Wallet, Job Watch, warranty and admin media/detail sections.
- Mobile pull-to-refresh behavior.

These features are implemented in source. Physical GPS testing, provider latency and complete mobile regression testing remain separate release checks. Reliable screen-off background tracking remains future scope.
