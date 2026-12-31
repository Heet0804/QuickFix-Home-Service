# QuickFix Project Roadmap

## Current Implementation Cycle

| Phase | Scope | Status |
|---|---|---|
| 1 | Pricing V2 dynamic fees and full agreed quotation earnings | Implemented |
| 2 | Optional final quotation | Implemented |
| 3 | Inflated quotation detection and compensation | Implemented |
| 4 | Independent cancellation follow-ups | Implemented |
| 5 | Administrator Job Watch and disciplinary action | Implemented |
| 6 | Seven-day rework warranty | Implemented |
| 7 | Customer loyalty rewards | Implemented |
| 8 | Final testing and project closure | Pending |

## Existing Feature Refinements

The customer final-price modal, booking detail layout, responsive styling, role navigation, legal frontend pages, GPS capture, directions, media upload and review, quotation ratings, cost breakdown and simulated payment status have been implemented.

Verify these features during final regression testing.

## Remaining Work

1. Validate the reconciled SQL snapshot in a fresh disposable database.
2. Complete authenticated end-to-end verification in both editions.
3. Verify pricing, payment acknowledgment and cancellation cases.
4. Verify Job Watch, warranty and loyalty across all authorized roles.
5. Correct genuine functional and CSS defects without redesigning the application.
6. Verify Next.js production build and deployment parity.
7. Record final release sign-off.

## Future Scope

- Reliable background worker location tracking during screen-off or browser suspension.
- Real payment gateway and professional settlement.
- Commercial service operations and formal legal review.

Future-scope items are not part of the current implementation sign-off.

See [Current Release Status](RELEASE_STATUS.md).

Current UI, tracking, pricing and security refinements are implemented. Only final verification and genuine defect fixes remain in the current release scope.
