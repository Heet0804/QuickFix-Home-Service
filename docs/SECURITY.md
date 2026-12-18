# Security Documentation - QuickFix

## Scope

QuickFix is a home service booking application. This document describes security design and reported hardening, not independent penetration-test certification.

## Authentication

- Supabase Auth manages identity, sessions and password recovery.
- Role routing verifies authorized account context.
- Elevated privileges cannot be granted through public signup.
- Hiding frontend controls is not a security boundary.

## Authorization

Database grants, RLS and RPC authorization must enforce account ownership and role-specific access independently of frontend validation.

## Protected Operations

| Domain | Security requirement |
| --- | --- |
| Requests | Only authorized owners and eligible professionals may access relevant data |
| Quotations | Validate actor, status, amount, round limits and ownership |
| Bookings | Protect identity, financial fields and lifecycle transitions |
| OTPs | Restrict reads, verification attempts and state changes |
| Reviews | Require authorized completed booking ownership |
| Rewards | Prevent direct wallet and reward manipulation |
| Passes | Protect activation, reservation and consumption |
| Workers | Prevent self-verification, unauthorized unbanning and statistic tampering |
| Recurrence | Prevent unauthorized generation and duplicate requests |

## Phase 18.30 Hardening

Reported verification included:

- Removal of email-based authorization policies.
- Revocation of guest booking access.
- Private booking photo storage.
- Restricted arrival and completion verification.
- Secure review operations.
- Protected booking and payment validation.
- Automatic pass-consumption safeguards.
- Recurrence persistence and duplicate protection.

Repeat these checks on the current deployment before release sign-off.

## Secrets Management

Public Supabase client configuration is distinct from privileged credentials.

Never expose service-role keys, database passwords, provider secrets or session tokens in browser code, public documentation or logs.

Store Geoapify and Sarvam credentials in protected Edge Function configuration.

## Browser Security

The deployment configuration includes response headers for MIME sniffing, frame protection, referrer handling and limited Content Security Policy coverage.

These headers do not independently establish comprehensive protection against every browser attack.

## Data Privacy

- Use fictional customer and professional information.
- Keep verification documents and booking photos private.
- Validate signed file access and ownership.
- Never upload real identity or financial documents during testing.
- Avoid including private contact information or location data in reports.

## Release Security Verification

Test unauthorized access, cross-account isolation, protected financial state, invalid OTPs, duplicate submissions, file permissions and role escalation.

Scan the repository and Git history for secrets. Rotate any confirmed compromised credential.

See [Testing](TESTING.md) and [Verification](VERIFICATION.md).

Documentation refreshed on 19 December 2026 against the current repository snapshot.

**Database boundary:** The repository contains the B8 synchronized application-definition snapshot and subsequent security updates. It is not a production migration or a complete disaster-recovery backup. Fresh installation and live verification remain separate requirements.

## December 2026 Security Updates

- Administrator access requires MFA assurance level aal2.
- Legacy email-based administrator fallback was removed.
- Customer contact information is restricted through authorized RPC access.
- Professional statistics use controlled RPC access.
- Unnecessary anonymous RPC permissions were revoked.
- Gitleaks scanned 687 commits and reported 13 JWT findings.
- Local classification identified one unique JWT with the anon role across all findings.
- No privileged JWT findings were identified in that scan.
- JWT claims were decoded, not signature-verified.
- Public anon configuration does not replace RLS or backend authorization.
- Vercel returned HTTP 403 security challenges during automated testing.
- These results are not a comprehensive security certification.
