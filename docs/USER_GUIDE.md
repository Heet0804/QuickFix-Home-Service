# User Guide - QuickFix

## Getting Started

Open [QuickFix](https://quickfix-phi-bice.vercel.app/).

Use fictional details and sample documents. All payment options are simulated.

## Customer Workflow

1. Browse or search for a service.
2. Register or sign in when prompted.
3. Choose a category and describe the problem.
4. Enter the test service address, area, date and time.
5. Confirm the correct map location.
6. Choose recurrence if the service is eligible.
7. Submit the service request.
8. Open My Service Requests and compare quotations.
9. Accept, decline or negotiate an offer.
10. Review checkout and select a simulated payment method.
11. Wait for successful booking confirmation.
12. Open My Bookings and follow the assigned service.
13. Use arrival and completion OTPs at the relevant stages.
14. Submit a review after completion.
15. Review applicable QuickCoins rewards and booking history.

Expired requests remain available as history. Cancellation is governed by the current booking state and backend rules.

## Professional Workflow

1. Register using fictional identity details and sample verification documents.
2. Select the correct service category, experience and preferred language.
3. Complete verification requirements.
4. Configure availability, service area and service radius.
5. Review eligible customer requests.
6. Submit quotations and respond to negotiations.
7. Manage bookings confirmed by customers.
8. Share permitted location updates where applicable.
9. Complete arrival and completion verification.
10. Review earnings, statistics, achievements and customer feedback.

A submitted quotation is not an assigned booking until customer checkout succeeds.

## Troubleshooting

- If no quotations arrive, check request status and professional eligibility.
- If a price changes, refresh and review the current offer.
- If location permission is denied, follow the available map and error instructions.
- If a simulated QR expires, restart the applicable checkout step.
- If an operation fails, do not repeatedly submit it without checking its state.
- Never send real money during simulated checkout.

## Service Hours

Normal scheduling: 08:30 to 20:30 IST.

Emergency availability covers eligible Electrician, Plumber, Locksmith, Appliance Repair, Househelp and Cleaner professionals outside normal service hours.

Documentation refreshed on 19 December 2026 against the current repository snapshot.

**Database boundary:** The repository contains the B8 synchronized application-definition snapshot and subsequent security updates. It is not a production migration or a complete disaster-recovery backup. Fresh installation and live verification remain separate requirements.

## Loading and Administrator Access

Data-heavy sections may display temporary skeleton placeholders while loading. Administrator accounts require multi-factor authentication. Payment workflows remain simulated.

## Tasks 5 and 6 - Househelp utensil washing

Househelp requests ask whether utensil washing is needed and,
if so, the workload (light, regular or heavy) and a whole-number
people count (1-1000).

No preset family-size bands are used.

These customer-provided details are included in the existing
request description and carried into booking notes and recurring
requests.

They inform professional quotations without changing any price
automatically.

Other categories and Househelp requests without utensil washing
use the existing description unchanged.

### Workload details and revision

Cleaner requests record workload (light, regular, deep) and 1–1000 rooms/areas in the original description; Househelp utensil fields are unchanged.
For new cash or simulated GPay Househelp/Cleaner bookings after arrival, the assigned professional may propose one extra base service charge with a reason. The booked multiplier and worker share remain fixed. The customer alone can approve or decline; the worker can withdraw. Pending requests block completion. Declined/withdrawn requests leave amounts unchanged. QuickPass and pre-migration bookings cannot be revised. Approval preserves existing preference fee and discounts, with incremental simulated GPay or cash; no actual payment service is called. Original request notes and recurring workload remain unchanged. The pricing display is unchanged.
