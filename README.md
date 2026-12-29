# QuickFix - Smart Home Service Booking Platform

![Next.js](https://img.shields.io/badge/Next.js-App_Router-black)
![React](https://img.shields.io/badge/React-Frontend-61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6)
![Supabase](https://img.shields.io/badge/Backend-Supabase-3FCF8E)
![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL-4169E1)
![Vercel](https://img.shields.io/badge/Deployment-Vercel-black)
![License](https://img.shields.io/badge/License-MIT-blue)

<!-- QF-RELEASE-DOCS-2026-12-30 -->

**Current repository:** Next.js App Router, React and TypeScript edition.

QuickFix is a quotation-based home services marketplace connecting customers with eligible local professionals. Customers describe a problem, receive itemized quotations, compare professionals, negotiate prices, confirm bookings and track service completion.

The platform has two frontend implementations sharing a Supabase backend:

| Edition | Technology |
|---|---|
| QuickFix | HTML5, CSS3 and modular Vanilla JavaScript |
| QuickFix Next.js | Next.js App Router, React and TypeScript |

## Project Status

Core feature implementation is complete across both editions. Final authenticated end-to-end testing, responsive verification, deployment verification and release sign-off remain pending.

See [Current Release Status](docs/RELEASE_STATUS.md).

This is an independent development project. Cash and GPay payments are simulated. Real services are not dispatched, actual payment settlement is not implemented and demonstration statistics are illustrative.

**Application URL:** https://app.getquickfix.in/

The URL is documented as a deployment reference, not evidence of successful current release verification.

## Key Features

### Customer Experience

- Browse 12 home service categories.
- Submit normal, emergency and eligible recurring service requests.
- Upload optional problem photos and videos.
- Compare itemized quotations and professional ratings.
- Negotiate through structured counteroffers.
- Review visiting fees, discounts and payable amounts before checkout.
- Track professional arrival and service progress.
- Verify arrival and completion through booking-specific OTPs.
- Review optional price adjustments.
- Request support under the seven-day rework warranty.
- Earn QuickCoins and automatic milestone-based loyalty discounts.
- View bookings, favourites, QuickPass benefits and Quick Wallet.

### Professional Experience

- Manage profiles, verification, radius and availability.
- Capture current location when going online.
- Receive relevant requests based on location and eligibility.
- Submit labour, parts, material and other cost breakdowns.
- Follow navigation directions to customer locations.
- Reduce or increase the agreed price when actual work requires adjustment.
- Upload before/after service photos and videos.
- Monitor progressive earnings, reliability, ratings and achievements.
- Respond to warranty requests and disciplinary notices.

### Administrator Experience

- MFA-protected administrator access.
- User and professional management.
- Verification, campaigns, reviews, disputes and pricing administration.
- Customer and professional photo/video review.
- Job Watch investigation and cancellation monitoring.
- Investigation history, warnings and temporary suspensions.
- Warranty review and coordination of approved rework.


## Application Screenshots

### Landing Page

The landing page introduces the platform, available services and separate onboarding paths for customers and professionals.

<p align="center">
  <img src="assets/images/landing-page.png" alt="QuickFix Landing Page" width="75%">
</p>

### Quotations and Price Negotiation

Customers can review received quotations, inspect estimated prices and negotiate directly with professionals before confirming a booking.

<table>
  <tr>
    <td align="center" width="55%">
      <img src="assets/images/quotation-comparison.png" alt="Quotation Management" width="100%">
    </td>
    <td align="center" width="45%">
      <img src="assets/images/price-negotiation.png" alt="Price Negotiation" width="100%">
    </td>
  </tr>
  <tr>
    <td align="center"><strong>Quotation Management</strong></td>
    <td align="center"><strong>Price Negotiation</strong></td>
  </tr>
</table>

### Location Selection and Live Tracking

Map-based location selection helps customers specify their service location, while live tracking provides arrival information after booking confirmation.

<table>
  <tr>
    <td align="center" width="35%">
      <img src="assets/images/location-selection.png" alt="Location Selection" width="100%">
    </td>
    <td align="center" width="65%">
      <img src="assets/images/live-tracking.png" alt="Live Tracking" width="100%">
    </td>
  </tr>
  <tr>
    <td align="center"><strong>Location Selection</strong></td>
    <td align="center"><strong>Live Tracking</strong></td>
  </tr>
</table>

### Professional Dashboard

Professionals can manage their availability, service coverage, earnings and booking performance through a dedicated dashboard.

<p align="center">
  <img src="assets/images/professional-dashboard.png" alt="Professional Dashboard" width="60%">
</p>

### Dark Mode

QuickFix supports an alternative dark appearance while maintaining consistent navigation, branding and functionality.

![QuickFix Dark Mode](assets/images/mobile-dark-mode.png)

*Screenshots contain demonstration data. Phone numbers, arrival codes and private map locations have been redacted where applicable.*


## How QuickFix Works

    Customer request
        -> Professional quotations and negotiation
        -> Agreed price and checkout
        -> Professional travels to customer
        -> Arrival OTP
        -> Optional price adjustment
        -> Simulated payment confirmation, where applicable
        -> Completion OTP
        -> Review, loyalty progress and warranty eligibility

A final quotation is no longer mandatory.

A lower service price is automatically accepted. An increased price requires customer approval. Rejecting an increase cancels the booking. Pending increases and unpaid applicable GPay amounts block completion.

## Pricing and Professional Earnings

Every standard quotation-based booking includes a fixed INR 100 visiting fee.

The emergency multiplier applies to the service amount, not the fixed visiting fee.

Worker and QuickFix service shares are progressive:

| Service amount portion | Normal worker : QuickFix | Emergency worker : QuickFix |
|---|---:|---:|
| First INR 200 | 90 : 10 | 85 : 15 |
| Next INR 300 | 87 : 13 | 85 : 15 |
| Above INR 500 | 85 : 15 | 80 : 20 |

The visiting fee is split 85:15 during normal hours and 80:20 during emergency hours. Eligible preferred-professional fees follow their existing separate rules.

These are progressive slabs, not flat percentages applied to the entire booking.

## Customer Protection and Rewards

- Genuine eligible cancellation after arrival can provide INR 50 visiting compensation to the professional.
- Suspicious increases and repeated cancellation patterns are reviewed through Job Watch.
- Confirmed fraud can result in zero compensation, warnings or suspension.
- Successfully completed eligible bookings receive seven-day rework protection.
- Approved original-issue rework has no additional labour or visiting fee.
- Loyalty rewards unlock at 5, 10, 20 and 30 completed bookings, then every additional 10 bookings.
- Loyalty discounts are capped by available service commission and do not reduce worker earnings or the visiting fee.
- QuickCoins and QuickPass remain separate benefits.

## Supported Services

| | | |
|---|---|---|
| Electrician | Plumber | Carpenter |
| Painter | Cleaner | Mason |
| Pest Control | Appliance Repair | Locksmith |
| Packers & Movers | Househelp | Massage & Wellness |

| Service availability | Hours (IST) |
|---|---|
| Normal | 08:30-20:30 |
| Emergency | 20:30-08:30 |

Emergency services are limited to eligible opted-in professionals in the supported emergency categories.

## Technology and Architecture

| Component | Technology |
|---|---|
| Frontends | Vanilla JavaScript; Next.js, React and TypeScript |
| Backend | Supabase |
| Database | PostgreSQL |
| Authentication | Supabase Auth, administrator MFA |
| Authorization | RLS, database permissions and protected RPCs |
| Realtime | Supabase Realtime |
| Storage | Supabase Storage |
| Maps | Leaflet and OpenStreetMap |
| Routing | Geoapify |
| Translation | Sarvam AI |
| Payments | Simulated cash and GPay |
| Hosting | Vercel |

Business rules are enforced by the backend rather than trusting browser calculations.

See [Architecture](docs/ARCHITECTURE.md), [Database](docs/DATABASE.md) and [API Reference](docs/API.md).

## Local Development

This repository is the Next.js edition using App Router, React and strict TypeScript.

Prerequisites: Git, compatible Node.js and npm, a modern browser and a configured Supabase environment.

From the repository root:

    npm ci
    npm run dev

Open:

    http://localhost:3000/landing

Validate the TypeScript implementation:

    npm run typecheck

Create and test the production build:

    npm run build
    npm run start

## Next.js Project Structure

| Directory or file | Purpose |
|---|---|
| app/ | App Router pages and layouts |
| components/customer/ | Customer marketplace, bookings, payment and rewards |
| components/worker/ | Professional dashboard, location, quotations and completion |
| components/admin/ | Administrator operations, media and Job Watch |
| components/qf-warranty.tsx | Shared warranty interface |
| lib/ | Supabase, authentication, routing and shared utilities |
| public/css/ | Application styles |
| public/assets/ | Static assets |
| proxy.ts | Security headers and request context |
| next.config.mjs | Next.js routing and configuration |
| supabase/functions/ | Provider integrations |
| sql/ | Historical database definitions |
| docs/ | Project documentation |

Retained Vanilla source files serve as migration references. Next.js routes and React components are the primary runtime.

The customer canonical route is /customer. The compatibility /index and /index.html paths resolve to the customer application, not the landing page.

Direct administrator and professional dashboard access is governed by role checks and authenticated state.


## Database and Deployment

The checked-in B8 SQL snapshot is historical. Recent implementation phases were applied through the Supabase SQL Editor and are not fully represented by the SQL files in these repository archives.

The existing live project passed the reported individual backend checks. This does not establish fresh-install reproducibility or full application verification.

Reconcile and version the recent database migrations before final release sign-off.

See [SQL Snapshot Guide](sql/README.md) and [Deployment Guide](docs/DEPLOYMENT.md).

## Documentation

| Document | Purpose |
|---|---|
| [Current Release Status](docs/RELEASE_STATUS.md) | Current implementation, pricing rules and remaining work |
| [Product Requirements](docs/PRD.md) | Product scope and business requirements |
| [Software Requirements](docs/SRS.md) | Functional and non-functional requirements |
| [Architecture](docs/ARCHITECTURE.md) | Both frontend implementations and shared backend |
| [Database](docs/DATABASE.md) | Current data model and database limitations |
| [API Reference](docs/API.md) | Current RPC contracts and historical reference |
| [Security](docs/SECURITY.md) | Authorization, privacy and sensitive operations |
| [Deployment](docs/DEPLOYMENT.md) | Local setup, hosting and release checks |
| [User Guide](docs/USER_GUIDE.md) | Customer, professional and administrator workflows |
| [Testing](docs/TESTING.md) | Final test approach and scenarios |
| [Verification](docs/VERIFICATION.md) | Release acceptance checklist |
| [Roadmap](docs/ROADMAP.md) | Completed implementation and remaining work |
| [Changelog](docs/CHANGELOG.md) | Current and historical development milestones |

## Future Scope

Continuous background worker location tracking when a browser is suspended or device screen is off is outside the current release scope.

Real payment processing, professional settlement, commercial operations and formal legal review also remain separate requirements.

## Developer

**Heet Lakhani**

Independent full-stack development project.

[GitHub Profile](https://github.com/Heet0804)

## License

MIT License. See [LICENSE](LICENSE).

---

QuickFix - Smart Home Service Booking Platform

Documentation updated: 30 December 2026.
