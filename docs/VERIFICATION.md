# Final Release Verification Checklist - QuickFix

## Recorded Implementation

- [x] Pricing V2, full agreed quotation earnings and zero visiting fee.
- [x] Optional price adjustment.
- [x] Cancellation fraud mitigation.
- [x] Independent follow-up workflow.
- [x] Admin Job Watch and discipline.
- [x] Seven-day rework warranty.
- [x] Milestone loyalty rewards.
- [x] Customer and professional frontend integrations in both editions.
- [x] Reported individual Supabase backend checks.

Checked items indicate implementation/reported checks, not final live sign-off.

## Source and Backend

- [x] Pricing V2 incremental SQL reconciliation recorded.
- [ ] Verify fresh disposable database installation.
- [ ] Verify exact source commits for both editions.
- [ ] Run all applicable Vanilla JavaScript syntax checks.
- [ ] Run Next.js typecheck.
- [ ] Run Next.js production build.
- [ ] Verify live RPC signatures, grants, triggers and storage policies.

## Authenticated Testing

- [ ] Complete normal booking without final quotation.
- [ ] Complete emergency booking.
- [ ] Verify itemized price reduction and automatic approval.
- [ ] Approve an increased quotation and complete payment.
- [ ] Reject an increase and verify cancellation.
- [ ] Test zero Pricing V2 compensation and historical compatibility.
- [ ] Complete independent follow-up and administrator investigation.
- [ ] Verify warning, suspension and professional acknowledgment.
- [ ] Submit, approve and resolve a warranty claim.
- [ ] Test expired, duplicate and unresolved warranty claims.
- [ ] Unlock loyalty and redeem a capped discount.
- [ ] Test loyalty restoration following cancellation/reduction.
- [ ] Test QuickCoins, QuickPass, reviews and recurrence.

## Latest Mobile and GPS Verification

- [ ] Confirm foreground GPS movement on both roles.
- [ ] Confirm route loading, trimming and automatic rerouting.
- [ ] Confirm gestures, camera following, proximity zoom and re-center.
- [ ] Verify quotation editor, direct actions and integer fees.
- [ ] Verify animated booking confirmation and simple summary.
- [ ] Run source regression tests and applicable browser smoke tests.
- [ ] Verify admin media/detail sections, Job Watch and warranty.

## Security and UI

- [ ] Test guest and wrong-role deep links.
- [ ] Test unauthorized RPC, data and media access.
- [ ] Verify OTP attempts and payment ordering.
- [ ] Check mobile/tablet/desktop dialogs and layouts.
- [ ] Check light/dark appearance and accessibility.
- [ ] Review current secret scan and security headers.
- [ ] Validate legal page links and content review status.

## Deployment

- [ ] Deploy intended release commit.
- [ ] Verify production routes and HTTPS.
- [ ] Repeat critical workflows on intended deployment.
- [ ] Confirm no unresolved critical defects.
- [ ] Record final evidence and release approval.

## Sign-Off

Status: Pending final independent verification.

Record tester, date, both source commits, backend migration state, deployment references and unresolved issues before release closure.
