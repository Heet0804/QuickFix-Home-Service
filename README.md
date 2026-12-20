
# QuickFix — Smart Home Service Booking Platform

QuickFix is a full-stack home service booking platform that connects customers with local service professionals through a quotation-based booking system.

Instead of relying on predefined service prices, QuickFix enables customers to receive quotations, compare professionals, negotiate prices and track their bookings — all within a single platform.

**[QuickFix – Home Service Booking Platform](https://quickfix-phi-bice.vercel.app/)**

![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=flat-square&logo=supabase&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)

![QuickFix Customer Dashboard](assets/images/customer-dashboard.png)

> QuickFix is an independent full-stack development project. Payments are simulated, real services are not dispatched, and marketing statistics are illustrative.

## About the Project

Finding a reliable home service professional often involves uncertain pricing, limited choices and a lack of transparency throughout the booking process.

QuickFix explores an alternative approach by allowing customers and professionals to communicate through structured quotations and price negotiations before confirming a service.

The project brings together authentication, real-time communication, geolocation, booking management, database security and reward systems to demonstrate a complete home service marketplace experience.

## Key Features

### Customer Experience

- **Service Discovery** — Browse 12 home service categories and submit requests based on individual requirements.
- **Quotation-Based Booking** — Receive quotations from eligible nearby professionals and choose a suitable offer.
- **Price Negotiation** — Exchange counteroffers through a structured three-round negotiation system.
- **Live Tracking** — Track professional arrival, estimated travel distance and arrival time.
- **Secure Service Verification** — Confirm professional arrival using a booking-specific OTP.
- **Booking Management** — View upcoming, completed and cancelled bookings.
- **Recurring Services** — Schedule service requests at recurring intervals.
- **Rewards and Passes** — Earn Quick Coins and access eligible benefits through QuickPass.

### Professional Experience

- Manage professional profiles, skills and experience.
- Configure service coverage radius and availability.
- Receive location-relevant service requests.
- Submit quotations and negotiate service prices.
- Manage assigned bookings and service progress.
- Monitor earnings, ratings and performance.
- Participate in eligible emergency service shifts.
- Track achievements, bonuses and positive streaks.

### Platform Capabilities

- Real-time quotation and booking updates.
- Responsive desktop, tablet and mobile layouts.
- Light and dark appearance modes.
- Multilingual service request translation.
- Persistent authentication sessions.
- Location-based service matching.
- Simulated payment workflows.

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

The platform follows a quotation-driven service booking lifecycle.

```mermaid
flowchart TD
    A[Select a Service] --> B[Describe Requirements]
    B --> C[Choose Location and Schedule]
    C --> D[Submit Service Request]
    D --> E[Receive Quotations]
    E --> F{Accept or Negotiate}
    F -->|Negotiate| G[Exchange Counteroffers]
    G --> F
    F -->|Accept| H[Confirm Booking]
    H --> I[Track Professional Arrival]
    I --> J[OTP Verification]
    J --> K[Service Completion]
    K --> L[Review and Rewards]
```

The quotation and negotiation process takes place before booking confirmation, giving customers greater control over service selection and pricing.

## Supported Services

QuickFix currently supports 12 home service categories.

| | | |
|---|---|---|
| Electrician | Plumber | Carpenter |
| Painter | Cleaner | Mason |
| Pest Control | Appliance Repair | Locksmith |
| Packers & Movers | Househelp | Massage & Wellness |

### Service Availability

| Service Type | Operating Hours (IST) |
|---|---|
| Standard Services | 8:30 AM – 8:30 PM |
| Emergency Services | 8:30 PM – 8:30 AM |

Emergency services include Electrician, Plumber, Locksmith, Appliance Repair, Househelp and Cleaner and depend on opted-in, eligible professional availability.

## Rewards and Benefits

QuickFix incorporates customer loyalty mechanisms into the booking experience.

**Quick Coins**

Virtual reward points earned through eligible completed bookings. Customers can redeem accumulated points for discounts on future services.

**QuickPass**

Service passes that provide eligible booking benefits through integrated activation, reservation and consumption workflows.

Both mechanisms operate within the simulated booking environment and have no real monetary value.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend | Supabase |
| Database | PostgreSQL |
| Authentication | Supabase Auth |
| Real-Time Updates | Supabase Realtime |
| File Storage | Supabase Storage |
| Business Logic | PostgreSQL Functions and RPCs |
| Server-Side Integrations | Supabase Edge Functions |
| Database Security | Row Level Security (RLS) |
| Maps | Leaflet, OpenStreetMap |
| Routing and Geolocation | Geoapify |
| Translation | Sarvam AI |
| QR Code Generation | QRCode.js |
| Deployment | Vercel |
| Version Control | Git and GitHub |

The frontend is intentionally built without a JavaScript framework or build pipeline, keeping the application lightweight and straightforward to deploy.

## System Architecture

QuickFix uses a modular frontend connected to a cloud-hosted backend. Authentication, persistent data, real-time communication and server-side business rules are handled through Supabase.

```mermaid
flowchart TB
    A[Customer Interface]
    B[Professional Interface]

    A --> C[Frontend Application]
    B --> C

    C --> D[Supabase]

    D --> E[Authentication]
    D --> F[PostgreSQL Database]
    D --> G[Realtime]
    D --> H[Storage]
    D --> I[Edge Functions]

    F --> J[Database Functions and RLS]

    C --> K[Maps and Routing]
    I --> L[Translation Services]
```

### Architectural Approach

- Modular JavaScript separates customer, professional, authentication and shared functionality.
- PostgreSQL functions enforce important booking and negotiation rules at the database level.
- Supabase Realtime supports live application updates.
- External integrations provide mapping, routing and translation capabilities.
- Vercel delivers the frontend through static hosting.

## Security and Privacy

Security is incorporated across the authentication, application and database layers.

The platform implements:

- Role-based authentication and access protection.
- PostgreSQL Row Level Security policies.
- Restricted access to sensitive booking operations.
- Protected booking lifecycle transitions.
- OTP-based arrival verification.
- Private file storage with signed access URLs.
- Restricted identity disclosure before booking confirmation.
- Input validation and duplicate operation protection.
- Configured HTTP security headers.

These mechanisms are designed to protect user information and maintain consistent booking behaviour. Independent security and end-to-end verification remain part of the release validation process.

## Project Structure

```text
QuickFix/
├── assets/
│   ├── fonts/
│   ├── icons/
│   ├── images/
│   └── logos/
├── css/
├── js/
│   ├── auth/
│   ├── common/
│   ├── customer/
│   ├── landing/
│   └── worker/
├── database/
├── docs/
├── sql/
├── supabase/
│   └── functions/
├── landing.html
├── index.html
├── auth.html
├── worker-dashboard.html
├── worker-profile.html
├── 404.html
├── vercel.json
├── README.md
└── LICENSE
```

The structure above highlights the primary customer and professional application components.

## Getting Started

### Prerequisites

- Git
- A modern web browser
- Python 3 or a local development server

### Local Installation

Clone the repository:

```bash
git clone https://github.com/Heet0804/QuickFix-Home-Service.git
cd QuickFix-Home-Service
```

Start a local development server:

```bash
python -m http.server 5500
```

Open the application:

```text
http://localhost:5500/landing.html
```

Alternatively, use the Live Server extension in Visual Studio Code.

No npm installation, package compilation or frontend build step is required.

### Backend Configuration

Running an independent instance requires a configured Supabase environment, database schema, authentication settings, storage policies and external integration credentials.

**Database boundary:** The repository contains the B8 synchronized application-definition snapshot and subsequent security updates. It is not a production migration or a complete disaster-recovery backup. Fresh installation and live verification remain separate requirements.

Refer to the [SQL Guide](sql/README.md) and [Deployment Guide](docs/DEPLOYMENT.md) for configuration details.

Privileged database credentials and external service secrets must never be exposed in frontend code or committed to the repository.

## Deployment

QuickFix is hosted on Vercel with GitHub-integrated deployments.

Changes pushed to the main branch trigger a new deployment, allowing the application to be updated without a separate frontend build process.

The deployment includes HTTPS delivery, clean URL routing and configured security headers.

**Live Application:** https://quickfix-phi-bice.vercel.app/

## Documentation

Additional documentation covers the project requirements, implementation details, architecture and development processes.

| Document | Description |
|---|---|
| [Product Requirements](docs/PRD.md) | Product objectives and functional scope |
| [Software Requirements](docs/SRS.md) | Functional and non-functional requirements |
| [Architecture](docs/ARCHITECTURE.md) | System design and component relationships |
| [Database](docs/DATABASE.md) | Database structure and relationships |
| [API Reference](docs/API.md) | Database functions and integrations |
| [Security](docs/SECURITY.md) | Security mechanisms and policies |
| [Deployment](docs/DEPLOYMENT.md) | Hosting and environment configuration |
| [User Guide](docs/USER_GUIDE.md) | Application usage and workflows |
| [Testing](docs/TESTING.md) | Testing strategy and procedures |
| [Verification](docs/VERIFICATION.md) | Functional verification processes |
| [Roadmap](docs/ROADMAP.md) | Development milestones |
| [Changelog](docs/CHANGELOG.md) | Project development history |

## Project Status

QuickFix is an independently developed and deployed full-stack application.

The core customer and professional workflows have been implemented, including quotation management, negotiation, booking, location tracking, simulated payments and rewards.

The project is currently undergoing final automated testing, authenticated end-to-end verification and release validation.

## Developer

**Heet Lakhani**

Designed and developed as an independent full-stack software development project, with a focus on practical business workflows, database integrity, responsive interfaces and real-time application behaviour.

[GitHub Profile](https://github.com/Heet0804)

## License

This project is licensed under the MIT License.

See the [LICENSE](LICENSE) file for details.

---

<p align="center">
  <strong>QuickFix</strong><br>
  Smart Home Service Booking Platform<br><br>
  Copyright © 2026 Heet Lakhani
</p>

## Latest Stabilization Summary

- B8 synchronized database definitions and subsequent security updates.
- Administrator MFA and restricted sensitive RPC access.
- Responsive payment and booking summary presentation.
- Unified success and error sounds.
- Selective skeleton loading with light/dark and reduced-motion support.
- Reported automated regression: 164/164 passed.
- Responsive skeleton verification: 160/160 passed.
- Git history scan: 687 commits; all 13 findings classified as one public anon JWT.

Final live manual verification remains pending. Production load testing and the latest CLI Lighthouse audit did not produce valid performance measurements.
