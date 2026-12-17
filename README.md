# QuickFix - Smart Home Service Booking Platform

QuickFix is a full-stack home-services marketplace that connects customers with service professionals through a quotation-based booking system.

Customers describe their problems, compare quotations, negotiate prices and manage bookings from request creation through service completion.

**[Explore QuickFix](https://quickfix-phi-bice.vercel.app/)**

> QuickFix is a personal development project. All payments are simulated, no real money is collected, and real services are not dispatched. Use fictional information and sample documents only.

## Key Features

### Customer

- Account registration, authentication and password recovery.
- Service discovery with smart category search.
- Location-based service requests.
- Saved booking drafts.
- Multiple professional quotations.
- Price negotiation for up to three rounds.
- Simulated cash and digital checkout.
- Live professional location tracking and estimated arrival.
- Arrival and completion OTP verification.
- Booking cancellation and service request history.
- Weekly and monthly recurring service requests.
- QuickCoins rewards and redemption.
- QuickPass service passes.
- Ratings, structured reviews and service feedback.

### Professional

- Professional registration and document verification.
- Profile, availability and service radius management.
- Configurable preferred language.
- Relevant service requests based on eligibility.
- Quotation submission and negotiation.
- Assigned booking and job lifecycle management.
- Location sharing and route navigation.
- OTP-verified arrival and completion.
- Earnings, achievements and performance statistics.
- Customer feedback and emergency shift management.

### Administrator

- Customer and professional management.
- Professional verification and moderation.
- Emergency availability monitoring.
- Disciplinary action and worker restrictions.
- Service campaign and QuickPass management.
- Pricing configuration.
- Review and dispute management.
- Platform analytics.

## How It Works

1. The customer chooses a service and describes the problem.
2. Eligible professionals receive the request.
3. The customer compares quotations and negotiates if required.
4. The customer accepts a quotation and completes simulated checkout.
5. The assigned professional carries out the service workflow.
6. Arrival and completion are verified using OTPs.
7. The customer submits a review and receives applicable rewards.

An agreed quotation becomes a confirmed booking only after successful checkout.

## Supported Services

| | | |
| --- | --- | --- |
| Electrician | Plumber | Carpenter |
| Painter | Cleaner | Mason |
| Pest Control | Appliance Repair | Locksmith |
| Packers & Movers | Househelp | Massage & Wellness |

Normal service hours: 8:30 AM to 8:30 PM IST.

Emergency hours are reserved for eligible Electrician and Plumber requests. Availability depends on professional eligibility, location and configured service areas.

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Database | PostgreSQL through Supabase |
| Authentication | Supabase Auth |
| Backend | PostgreSQL RPCs and Supabase Edge Functions |
| Access control | Row Level Security and database permissions |
| Realtime updates | Supabase Realtime |
| File storage | Supabase Storage |
| Maps | Leaflet and OpenStreetMap |
| Geocoding and routing | Geoapify |
| Request translation | Sarvam AI |
| QR generation | QRCode.js |
| Deployment | Vercel |
| Version control | Git and GitHub |

## Project Structure

- landing.html - Public introduction and entry points.
- index.html - Customer application.
- auth.html - Authentication and account recovery.
- worker-dashboard.html - Professional dashboard.
- worker-profile.html - Professional profile.
- admin.html - Administration.
- 404.html - Not-found page.
- css/ - Shared and page-specific stylesheets.
- js/ - Shared utilities and application logic.
- assets/ - Branding, fonts and static resources.
- supabase/functions/ - Edge Function implementations.
- sql/ - Historical database definition snapshot.
- docs/ - Product and technical documentation.
- vercel.json - Deployment routing and response headers.

## User Experience

QuickFix includes responsive layouts, light and dark themes, accessible navigation, keyboard interactions, loading and error states, consistent success/error sounds and animated FAQ interactions.

## Local Development

1. Clone or download the repository.
2. Open the project root in Visual Studio Code.
3. Start a static HTTP server, such as Live Server.
4. Open landing.html.
5. Configure a separate Supabase project for isolated development and testing if required.

The frontend does not require an npm installation or framework build step.

Do not expose privileged database credentials or provider secrets in frontend files. The included SQL snapshot must be reconciled with the current backend before installing it into a new environment.

## Documentation

| Document | Description |
| --- | --- |
| [PRD](docs/PRD.md) | Product requirements |
| [SRS](docs/SRS.md) | Software requirements |
| [Architecture](docs/ARCHITECTURE.md) | System design |
| [Database](docs/DATABASE.md) | Database model |
| [API](docs/API.md) | RPC and Edge Function reference |
| [Security](docs/SECURITY.md) | Security design |
| [Deployment](docs/DEPLOYMENT.md) | Deployment instructions |
| [User Guide](docs/USER_GUIDE.md) | Role-based application guide |
| [Testing](docs/TESTING.md) | Testing strategy |
| [Verification](docs/VERIFICATION.md) | Release verification |
| [Roadmap](docs/ROADMAP.md) | Project milestones |
| [Changelog](docs/CHANGELOG.md) | Development history |
| [SQL Guide](sql/README.md) | Database snapshot instructions |

## Project Status

Phase 18.30 application hardening and the subsequent 31 UI/UX corrections have been applied.

All 14 JavaScript files passed the reported syntax validation. Full independent authenticated end-to-end testing and final release verification remain pending.

Phase 18.31 focuses on documentation and visual presentation.

## Developer

Developed by **Heet Lakhani** as a personal full-stack development project.

## License

This project is licensed under the [MIT License](LICENSE).

Documentation baseline: source commit `bb49549`. Updated in Phase 18.31, Part 1.

**Database boundary:** The checked-in SQL is a 2026-12-03 snapshot, not a verified export of the current live database. Later frontend and database changes require reconciliation before a fresh deployment.
