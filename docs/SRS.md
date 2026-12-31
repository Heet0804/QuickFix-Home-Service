# Software Requirements Specification - QuickFix

## System Context

QuickFix has a static Vanilla frontend and a separate Next.js App Router frontend. Both use Supabase Auth, PostgreSQL, Storage, Realtime and Edge Functions.

## Functional Requirements

| ID | Requirement |
|---|---|
| AUTH-01 | Registration, login, recovery and persistent authorized sessions |
| AUTH-02 | Role validation and MFA-protected administrator access |
| DISC-01 | Twelve searchable service categories |
| REQ-01 | Description, area, coordinates, schedule and optional media |
| REQ-02 | Eligible recurrence and emergency restrictions |
| MATCH-01 | Verified professional, current GPS, category, radius and availability |
| QUOTE-01 | Itemized quotation and professional ratings |
| QUOTE-02 | Three-round negotiation and server-side stale-price rejection |
| PRICE-01 | Zero visiting fee for new Pricing V2 bookings; dynamic normal/emergency fees |
| PRICE-02 | Full agreed professional quotation and protected pricing snapshots |
| PRICE-03 | Optional post-arrival price reduction or approved increase |
| PAY-01 | Simulated cash/GPay; outstanding amount shown before completion |
| PAY-02 | No completion while required payment or price approval is pending |
| OTP-01 | Authorized arrival and completion verification |
| BOOK-01 | Valid lifecycle, cancellation and protected booking history |
| WATCH-01 | Risk flags, evidence and visiting compensation |
| WATCH-02 | Independent customer/professional follow-up responses |
| WATCH-03 | Admin investigation, history, warnings and suspension |
| WARRANTY-01 | Eligible claim submission within 168 hours |
| WARRANTY-02 | Admin approval, professional response and customer confirmation |
| LOYALTY-01 | Fixed milestones based on qualifying completed bookings |
| LOYALTY-02 | Fee-revenue-capped redemption and cancellation credit restoration |
| REVIEW-01 | Authorized completed-booking reviews and protected statistics |
| MEDIA-01 | Private evidence access and authorized administrator review |
| MAP-01 | Current location capture, directions and stale-GPS handling |
| LEGAL-01 | Legal information pages and footer navigation |
| UI-01 | Responsive light/dark presentation and accessible state feedback |

## Non-Functional Requirements

- Database authorization independent of frontend route handling.
- Protected payment, earnings, OTP, reward and investigation data.
- Concurrency and duplicate-operation protection.
- Responsive mobile/tablet/desktop behavior.
- Accessible dialogs, labels, focus and reduced-motion support.
- Explicit handling of network and external-provider failures.
- Simulated test payments only.

## Constraints

Use [Current Release Status](RELEASE_STATUS.md) for exact pricing and moderation rules.

Guaranteed continuous screen-off browser tracking is future scope.

## Acceptance

Requirements are considered verified only after observable positive, negative and edge-case tests. Implementation presence and SQL metadata checks alone do not establish end-to-end acceptance.
