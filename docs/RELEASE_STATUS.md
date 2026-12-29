# QuickFix - Current Release Status

<!-- QF-RELEASE-DOCS-2026-12-30 -->

Documentation baseline: 30 December 2026.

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
| Progressive pricing and visiting fee | Implemented |
| Optional price adjustment | Implemented |
| Job Watch and fraud mitigation | Implemented |
| Independent cancellation follow-ups | Implemented |
| Admin investigation and disciplinary actions | Implemented |
| Seven-day rework warranty | Implemented |
| Milestone loyalty discounts | Implemented |
| Final testing and project closure | Pending |

Legal pages are development-stage frontend content. Their presence does not constitute formal legal compliance approval.

## Phase 1 - Progressive Pricing

Apply a fixed INR 100 visiting fee to new quotation-based bookings.

The normal service amount is the agreed quotation. Emergency service amounts use the configured emergency multiplier, currently 1.5. The multiplier does not increase the visiting fee.

Progressive worker shares:

| Portion of adjusted service amount | Normal worker share | Emergency worker share |
|---|---:|---:|
| First INR 200 | 90% | 85% |
| Next INR 300 | 87% | 85% |
| Above INR 500 | 85% | 80% |

QuickFix receives the corresponding remainder.

Visiting fee allocation: INR 85 worker / INR 15 QuickFix in normal hours; INR 80 worker / INR 20 QuickFix in emergency hours.

Reported backend pricing examples, using already emergency-adjusted service amounts, before preference fees or discounts:

| Type | Service | Visit | Customer pays | Worker earns | QuickFix gross share |
|---|---:|---:|---:|---:|---:|
| Normal | 160 | 100 | 260 | 229 | 31 |
| Normal | 400 | 100 | 500 | 439 | 61 |
| Normal | 700 | 100 | 800 | 696 | 104 |
| Emergency | 160 | 100 | 260 | 216 | 44 |
| Emergency | 400 | 100 | 500 | 420 | 80 |
| Emergency | 700 | 100 | 800 | 665 | 135 |

Amounts are INR. QuickFix gross share is not net profit.

Preferred professional fees remain separate; 30% of that fee is allocated to the professional under existing rules. QuickPass and legacy bookings retain their applicable rules.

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

A genuine customer rejection of an increased quotation after verified arrival can result in INR 50 visiting compensation.

Suspicious increases require supporting evidence. A substantial increase is flagged using the backend thresholds, including a 50% increase of at least INR 100, or an increase of at least INR 500.

Repeated post-arrival cancellations and repeated customer/professional pair patterns can trigger review.

Customer and professional provide independent follow-up responses about the cancelled service. Contradictions are flagged for investigation.

Eligible compensation can be acknowledged through the simulated visit-charge flow. Suspicious compensation remains under review. Confirmed fraud and worker-initiated cancellations do not earn visiting compensation.

Administrators review the evidence, reasons, prior incidents and compensation through the existing Disputes/Job Watch interface. Verified fraud may lead to warnings or temporary suspensions. Decisions are recorded in investigation history and professional notices.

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
- Is capped by available QuickFix service commission after QuickCoins discounts.
- Does not reduce the visiting fee or professional earnings.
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
- Reconciliation of recent Supabase migrations into source control.
- Verification of deployed frontend/backend compatibility.
- Release sign-off and correction of genuine defects.

Reported phase-level SQL checks passed. These results are not equivalent to a completed live booking workflow or production release approval.
