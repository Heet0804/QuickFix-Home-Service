# QuickFix — Smart Home Service Booking Platform

QuickFix is a full-stack, quotation-based home service booking platform designed to connect customers with local service professionals through a transparent, location-aware and interactive booking experience.

The platform enables customers to discover services, compare quotations, negotiate prices, manage bookings and track professionals, while providing service professionals with tools to manage requests, availability, earnings and performance.

**[Explore QuickFix](https://quickfix-phi-bice.vercel.app/)**

![Frontend](https://img.shields.io/badge/Frontend-Vanilla_JavaScript-F7DF1E)
![Database](https://img.shields.io/badge/Database-PostgreSQL-4169E1)
![Backend](https://img.shields.io/badge/Backend-Supabase-3FCF8E)
![Deployment](https://img.shields.io/badge/Deployment-Vercel-000000)
![License](https://img.shields.io/badge/License-MIT-blue)

> QuickFix is an independent full-stack development project. Payments are simulated, no real money is collected, and real services are not dispatched.

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Application Screenshots](#application-screenshots)
- [Booking Workflow](#booking-workflow)
- [Supported Services](#supported-services)
- [Service Availability](#service-availability)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Security and Privacy](#security-and-privacy)
- [Project Structure](#project-structure)
- [Local Development](#local-development)
- [Deployment](#deployment)
- [Documentation](#documentation)
- [Project Status](#project-status)
- [Developer](#developer)
- [License](#license)

## Overview

Traditional home service booking platforms often rely on predefined pricing and direct professional assignment. QuickFix explores an alternative approach through a quotation-driven marketplace where customers have greater control over professional selection and service pricing.

The platform focuses on:

- Transparent service pricing.
- Customer-driven professional selection.
- Structured price negotiation.
- Location-based service discovery.
- Real-time booking updates.
- Secure service verification.
- Responsive and accessible user experiences.

## Key Features

### Customer Experience

| Feature | Description |
| --- | --- |
| Service Discovery | Browse and search across 12 home service categories. |
| Service Requests | Submit detailed requests with location and scheduling preferences. |
| Quotation Management | Receive and evaluate quotations from eligible professionals. |
| Price Negotiation | Negotiate service prices through a structured three-round process. |
| Booking Management | Manage upcoming, completed and cancelled bookings. |
| Live Tracking | View professional location, remaining distance and estimated arrival time. |
| OTP Verification | Verify service arrival and completion through one-time passwords. |
| Simulated Payments | Experience cash and digital payment workflows without real transactions. |
| Recurring Requests | Schedule weekly or monthly recurring service requests. |
| Quick Coins | Earn and redeem virtual reward points. |
| QuickPass | Activate and use service passes for eligible bookings. |
| Reviews and Ratings | Submit structured feedback after service completion. |

### Professional Experience

| Feature | Description |
| --- | --- |
| Professional Registration | Register with service expertise, experience and supporting documents. |
| Profile Management | Manage personal information, service category and preferences. |
| Availability Control | Switch between online and offline availability. |
| Service Radius | Configure the preferred service coverage area. |
| Request Discovery | Receive relevant requests based on location and eligibility. |
| Quotation Submission | Submit service quotations with estimated earnings. |
| Price Negotiation | Respond to customer counteroffers within defined pricing rules. |
| Job Management | Manage assigned bookings throughout the service lifecycle. |
| Location Sharing | Share location and access route navigation during active bookings. |
| Performance Dashboard | Monitor ratings, completed jobs, earnings and achievements. |
| Emergency Availability | Participate in eligible emergency service shifts. |

### Platform Experience

- Responsive desktop, tablet and mobile layouts.
- Light and dark appearance modes.
- Persistent authentication sessions.
- Real-time quotation and booking updates.
- Consistent success and error notifications.
- Keyboard-accessible navigation and interactive controls.
- Multilingual service request translation.
- Clean URL routing.
- Centralized error handling and validation.

---

## Application Screenshots

The following screenshots demonstrate the application interface and its primary service workflows. Sensitive information has been redacted where necessary. Displayed marketing figures are illustrative and do not represent verified operational statistics.

### Landing Page

The public entry point introduces the platform, available services and dedicated customer and professional workflows.

<img src="assets/images/landing-page.png" alt="QuickFix landing page" width="800">

### Customer Dashboard

The customer homepage provides service discovery, category navigation, pricing information and access to booking management.

<img src="assets/images/customer-dashboard.png" alt="QuickFix customer dashboard showing 12 service categories" width="900">

### Service Requests and Quotations

Customers can review received quotations, examine pricing details and accept, negotiate or decline individual offers.

<img src="assets/images/quotation-comparison.png" alt="Service request and quotation management interface" width="900">

### Price Negotiation

A conversation-style interface displays initial quotations, customer counteroffers and revised professional quotations.

<img src="assets/images/price-negotiation.png" alt="Structured price negotiation interface" width="500">

### Live Service Tracking

Customers can monitor booking status, professional arrival, estimated travel distance and arrival time.

<img src="assets/images/live-tracking.png" alt="Live professional tracking and booking management" width="900">

### Professional Dashboard

Professionals can manage availability, monitor performance and view service-related statistics through a dedicated dashboard.

<img src="assets/images/professional-dashboard.png" alt="Professional availability and performance dashboard" width="650">

### Location Selection

Map-based location selection allows customers to specify their service location before submitting a request.

<img src="assets/images/location-selection.png" alt="Map-based service location selection" width="450">

### Dark Mode

QuickFix supports an alternative dark appearance across its application interfaces.

<img src="assets/images/mobile-dark-mode.png" alt="QuickFix customer dashboard in dark mode" width="900">

---

## Booking Workflow

```mermaid
flowchart TD
    A[Select a Service] --> B[Describe the Problem]
    B --> C[Confirm Location and Schedule]
    C --> D[Submit Service Request]
    D --> E[Receive Professional Quotations]
    E --> F{Accept or Negotiate}
    F -->|Negotiate| G[Exchange Counteroffers]
    G --> F
    F -->|Accept| H[Simulated Checkout]
    H --> I[Booking Confirmation]
    I --> J[Professional Tracking]
    J --> K[Arrival OTP Verification]
    K --> L[Service Execution]
    L --> M[Completion Verification]
    M --> N[Review and Rewards]
```

The booking process separates service requests, quotation acceptance and booking confirmation to maintain a structured service lifecycle.

A quotation becomes a confirmed booking only after successful simulated checkout.

## Supported Services

QuickFix supports 12 home service categories.

| Category | Category | Category |
| --- | --- | --- |
| Electrician | Plumber | Carpenter |
| Painter | Cleaner | Mason |
| Pest Control | Appliance Repair | Locksmith |
| Packers & Movers | Househelp | Massage & Wellness |

## Service Availability

| Service Mode | Operating Hours |
| --- | --- |
| Standard Services | 8:30 AM – 8:30 PM IST |
| Emergency Services | 8:30 PM – 8:30 AM IST |

Emergency requests are limited to eligible Electrician and Plumber services, subject to professional availability, service radius and applicable eligibility requirements.

### Quick Coins

Quick Coins is a virtual reward system that allows customers to earn points through eligible completed bookings and redeem them against future service costs.

| Quick Coins | Redemption Value |
| ---: | ---: |
| 100 | ₹10 |
| 250 | ₹30 |
| 500 | ₹75 |
| 1,000 | ₹200 |

Quick Coins have no real monetary value and cannot be withdrawn as cash.

### QuickPass

QuickPass provides a service-pass workflow that supports eligible bookings through predefined service benefits.

The system manages pass activation, reservation, consumption and release according to the associated booking lifecycle.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend Platform | Supabase |
| Database | PostgreSQL |
| Authentication | Supabase Auth |
| Database Operations | PostgreSQL Functions and RPCs |
| Server-Side Integrations | Supabase Edge Functions |
| Real-Time Communication | Supabase Realtime |
| File Storage | Supabase Storage |
| Database Security | PostgreSQL Row Level Security |
| Interactive Maps | Leaflet |
| Map Data | OpenStreetMap |
| Geocoding and Routing | Geoapify |
| Language Translation | Sarvam AI |
| QR Code Generation | QRCode.js |
| Hosting | Vercel |
| Version Control | Git and GitHub |

The frontend is built without a JavaScript framework, maintaining a lightweight static deployment architecture while using Supabase for backend functionality.

## System Architecture

```mermaid
flowchart TD
    C[Customer Interface]
    P[Professional Interface]

    C --> F[HTML CSS JavaScript]
    P --> F

    F --> S[Supabase]

    S --> A[Authentication]
    S --> D[PostgreSQL Database]
    S --> R[Realtime]
    S --> ST[Storage]
    S --> E[Edge Functions]

    D --> RLS[Row Level Security]
    D --> RPC[Database Functions and RPCs]

    F --> M[Leaflet and OpenStreetMap]
    F --> GEO[Geoapify]
    E --> T[Translation Services]
```

QuickFix follows a modular architecture that separates presentation, application logic, authentication, database operations and external service integrations.

### Frontend

Page-specific HTML, CSS and JavaScript modules provide the customer and professional interfaces, supported by shared utilities and reusable application components.

### Backend

Supabase provides authentication, database management, storage, real-time communication and server-side integrations.

### Database

PostgreSQL manages application entities, relationships, booking state transitions, quotation rules, rewards and data integrity constraints.

### Real-Time Communication

Supabase Realtime supports updates across service requests, quotations, negotiations, bookings and professional location information.

## Security and Privacy

QuickFix incorporates multiple security and data integrity mechanisms:

- Role-based authentication and access control.
- PostgreSQL Row Level Security policies.
- Database-level permission restrictions.
- Protected booking lifecycle operations.
- Server-side validation through database functions.
- OTP-based service verification.
- Private storage and signed access URLs for protected files.
- Restricted professional identity disclosure before booking.
- Input validation and controlled price negotiation.
- Security-related HTTP response headers.
- Duplicate review and reward protection.
- Session management and password recovery.

These mechanisms are intended to reduce unauthorized access and protect application data. Independent security and authenticated end-to-end verification remain part of the release validation process.

Users should provide fictional information and sample documents when exploring the platform.

---

## Project Structure

```text
QuickFix/
│
├── assets/
│   ├── fonts/
│   ├── icons/
│   ├── images/
│   └── logos/
│
├── css/
├── js/
├── database/
├── docs/
├── sql/
├── supabase/
│   └── functions/
│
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

The structure above highlights the primary application modules and supporting resources.

## Local Development

### Prerequisites

- Git
- Visual Studio Code or an equivalent editor
- A modern web browser
- A local HTTP server
- A separate Supabase project for isolated backend development

### Clone the Repository

```bash
git clone https://github.com/Heet0804/QuickFix-Home-Service.git
cd QuickFix-Home-Service
```

### Start the Application

Open the project directory in Visual Studio Code and launch `landing.html` using the Live Server extension.

Alternatively, use Python's built-in HTTP server:

```bash
python -m http.server 5500
```

Open the following address:

```text
http://localhost:5500/landing.html
```

### Backend Configuration

For independent development, configure a separate Supabase environment and the required external service integrations.

- Configure Supabase authentication.
- Reconcile the database schema and required functions.
- Configure storage buckets and access policies.
- Configure external service credentials securely.
- Set appropriate authentication redirect URLs.

The checked-in SQL files include a historical database snapshot dated December 3, 2026. They must be reconciled with subsequent database changes before being used for a fresh backend installation.

Privileged credentials and provider secrets must never be committed to the repository.

No npm installation or frontend framework build step is required.

## Deployment

QuickFix is hosted on Vercel with GitHub-based deployment integration.

**Live application:** https://quickfix-phi-bice.vercel.app/

Deployment characteristics include:

- Static frontend hosting.
- HTTPS delivery.
- GitHub-integrated deployments.
- Clean application routes.
- Configured HTTP security headers.
- Supabase-hosted backend services.

Updates pushed to the configured production branch trigger the deployment workflow.

## Documentation

The repository includes supporting product, architecture and engineering documentation.

| Document | Description |
| --- | --- |
| [Product Requirements](docs/PRD.md) | Product objectives and functional scope |
| [Software Requirements](docs/SRS.md) | Functional and non-functional requirements |
| [System Architecture](docs/ARCHITECTURE.md) | Application design and component architecture |
| [Database Documentation](docs/DATABASE.md) | Database entities and relationships |
| [API Documentation](docs/API.md) | Database RPCs and server-side integrations |
| [Security Documentation](docs/SECURITY.md) | Security mechanisms and access controls |
| [Deployment Guide](docs/DEPLOYMENT.md) | Hosting and environment configuration |
| [User Guide](docs/USER_GUIDE.md) | Application workflows |
| [Testing Guide](docs/TESTING.md) | Testing methodology and coverage |
| [Verification](docs/VERIFICATION.md) | Application verification procedures |
| [Roadmap](docs/ROADMAP.md) | Development milestones |
| [Changelog](docs/CHANGELOG.md) | Development history |
| [SQL Guide](sql/README.md) | Database setup and snapshot information |

## Project Status

QuickFix is deployed and its core customer and professional workflows have been implemented.

The project has undergone multiple development phases covering functional implementation, interface refinement, responsive design, database integrity, security hardening and performance optimization.

Final independent automated testing, authenticated end-to-end verification and release validation are in progress or pending.

## Developer

**Heet Lakhani**

QuickFix was independently developed as a full-stack software development project, combining frontend engineering, relational database design, authentication, real-time communication, location-based services and cloud deployment.

**GitHub:** [Heet0804](https://github.com/Heet0804)

## License

This project is licensed under the [MIT License](LICENSE).

---

<p align="center">
  <strong>QuickFix</strong><br>
  Smart Home Service Booking Platform<br><br>
  Designed and developed by Heet Lakhani<br>
  © 2026 QuickFix
</p>