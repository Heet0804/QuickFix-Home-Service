# Security Documentation - QuickFix

## Security Model

Supabase Auth establishes identity. RLS, database privileges and RPC authorization enforce ownership and roles independently of frontend visibility.

Administrator operations require authorized admin membership and verified MFA assurance.

## Protected Areas

| Domain | Protection |
|---|---|
| Bookings | Server-authorized creation, lifecycle, ownership and amount changes |
| Quotations | Actor validation, itemized amounts, negotiation limits and stale-state checks |
| Payments | Simulated acknowledgment and protected payment timestamp |
| OTP | Private storage, attempt limits and authorized verification |
| Rewards | Server-calculated entitlement and serialized benefit usage |
| Job Watch | Restricted case data, independent replies and audit history |
| Warranty | Booking ownership, eligibility, controlled action transitions |
| Loyalty | Own-account balances, atomic V2 checkout and fee caps |
| Discipline | Administrator authorization, notices and suspension enforcement |
| Media | File validation, ownership and signed access where applicable |

Direct financial, reward, investigation and warranty mutation must not bypass authorized operations.

## Privacy and Credentials

- Use fictional data and sample media for testing.
- Never expose service-role keys, database passwords, provider secrets or session tokens.
- Keep verification documents and sensitive evidence private.
- Do not publish private contact details or GPS data.
- Rotate any confirmed exposed privileged credential.

## Browser Security

Verify current CSP and other security headers. Keep production protections enabled during deployment checks.

Route guards improve navigation but are not sufficient authorization by themselves.

## Fraud Mitigation

Substantial price increases, cancellation patterns, evidence and contradictory independent follow-ups support administrator investigations.

Risk flags indicate cases for review; they are not automatic proof of fraud.

Off-platform cash transactions cannot be observed or eliminated completely by a web application.

## Verification Status

Individual backend eligibility, transition and permission tests were reported passing for Phases 1-7.

Independent live multi-role verification, coverage of all storage policies, current secret scanning and final security review remain pending.

Earlier automated and Git-history scans are historical evidence, not a current security certification.

Legal pages are implemented frontend content; formal legal compliance approval remains separate.

## Latest Security Reconciliation

- CSP fallback restrictions include default-src none.
- Next.js inline script attributes are restricted by script-src-attr none.
- Request-time CSP and approved script sources remain part of the security configuration.
- Legacy customer checkout entry-point permissions are revoked.
- V2 authenticated checkout remains available; anonymous and internal checkout access is blocked.
- Historical compensation compatibility and administrator MFA are preserved.
- The reported final database permission verification was 10/10 PASS.
- Earlier secret-history scans and Edge Function secret/CORS checks were reported passing.

These are scoped checks, not a penetration-test certification. Final deployment and authenticated authorization regressions remain pending.
