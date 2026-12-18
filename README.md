<div align="center">

# QuickFix

### Smart Home Service Booking Platform

**Discover. Compare. Negotiate. Book. Track.**

A quotation-driven home service marketplace built for transparent pricing,
customer choice and seamless service management.

[![Live Application](https://img.shields.io/badge/Live_Application-Explore_QuickFix-A45D1B?style=for-the-badge&logo=vercel&logoColor=white)](https://quickfix-phi-bice.vercel.app/)

[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white)](https://vercel.com/)
[![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)](LICENSE)

[Features](#key-features) ·
[Screenshots](#application-showcase) ·
[Architecture](#system-architecture) ·
[Documentation](#documentation)

<br>

<img src="assets/images/customer-dashboard.png" alt="QuickFix customer dashboard" width="100%">

</div>

---

## About QuickFix

QuickFix is an independent full-stack project that explores a
quotation-based approach to home service booking.

Unlike fixed-price booking models, QuickFix allows customers to
receive quotations, compare professionals and negotiate service
prices before confirming a booking.

The platform combines location-based discovery, real-time updates,
structured negotiation, service tracking and reward mechanisms
within a unified application.

> QuickFix is a development and demonstration project.
> Payments are simulated, real services are not dispatched,
> and displayed marketing statistics are illustrative.

## Key Features

<table>
<tr>
<td width="50%" valign="top">

### For Customers

- Browse 12 home service categories
- Submit location-based service requests
- Receive and compare quotations
- Negotiate prices across three rounds
- Manage and track bookings
- Verify service arrival through OTP
- Schedule recurring service requests
- Earn and redeem Quick Coins
- Activate and use QuickPass benefits
- Submit ratings and reviews

</td>
<td width="50%" valign="top">

### For Professionals

- Manage professional profiles
- Configure service coverage radius
- Control online and offline availability
- Discover relevant service requests
- Submit and negotiate quotations
- Manage assigned service bookings
- Share location during active bookings
- Monitor earnings and performance
- Track achievements and rewards
- Participate in emergency service shifts

</td>
</tr>
</table>

### Platform Highlights

| | |
| :--- | :--- |
| **Real-Time Updates** | Live quotation, negotiation and booking updates |
| **Location Intelligence** | Map-based location selection, distance and route estimation |
| **Responsive Design** | Desktop, tablet and mobile interfaces |
| **Appearance Modes** | Consistent light and dark themes |
| **Multilingual Support** | Service request translation |
| **Secure Workflows** | Role-based access, OTP verification and database-level validation |

---

## Application Showcase

<table>
<tr>
<td width="50%" align="center" valign="top">
<strong>Customer Dashboard</strong>
<br><br>
<img src="assets/images/customer-dashboard.png" alt="Customer dashboard" width="100%">
<br>
<sub>Service discovery and booking management</sub>
</td>
<td width="50%" align="center" valign="top">
<strong>Dark Mode</strong>
<br><br>
<img src="assets/images/mobile-dark-mode.png" alt="Dark mode interface" width="100%">
<br>
<sub>Alternative appearance across the platform</sub>
</td>
</tr>
<tr>
<td width="50%" align="center" valign="top">
<strong>Quotation Management</strong>
<br><br>
<img src="assets/images/quotation-comparison.png" alt="Quotation management" width="100%">
<br>
<sub>Review, accept, negotiate or decline quotations</sub>
</td>
<td width="50%" align="center" valign="top">
<strong>Live Service Tracking</strong>
<br><br>
<img src="assets/images/live-tracking.png" alt="Live service tracking" width="100%">
<br>
<sub>Professional arrival, distance and estimated time</sub>
</td>
</tr>
<tr>
<td width="50%" align="center" valign="top">
<strong>Price Negotiation</strong>
<br><br>
<img src="assets/images/price-negotiation.png" alt="Price negotiation" width="85%">
<br>
<sub>Structured conversation-based negotiation</sub>
</td>
<td width="50%" align="center" valign="top">
<strong>Professional Dashboard</strong>
<br><br>
<img src="assets/images/professional-dashboard.png" alt="Professional dashboard" width="85%">
<br>
<sub>Availability, earnings and performance management</sub>
</td>
</tr>
<tr>
<td width="50%" align="center" valign="top">
<strong>Landing Page</strong>
<br><br>
<img src="assets/images/landing-page.png" alt="QuickFix landing page" width="85%">
<br>
<sub>Customer and professional onboarding</sub>
</td>
<td width="50%" align="center" valign="top">
<strong>Location Selection</strong>
<br><br>
<img src="assets/images/location-selection.png" alt="Location selection" width="85%">
<br>
<sub>Map-based service location confirmation</sub>
</td>
</tr>
</table>

<sub>
Screenshots contain demonstration data.
Sensitive information and private map locations have been redacted.
</sub>

---

## How QuickFix Works

```mermaid
flowchart TD
    A[Select Service] --> B[Describe the Problem]
    B --> C[Confirm Location and Schedule]
    C --> D[Submit Service Request]
    D --> E[Receive Quotations]
    E --> F{Accept or Negotiate}
    F -->|Negotiate| G[Exchange Counteroffers]
    G --> F
    F -->|Accept| H[Simulated Checkout]
    H --> I[Booking Confirmation]
    I --> J[Live Professional Tracking]
    J --> K[OTP Verification]
    K --> L[Service Execution]
    L --> M[Service Completion]
    M --> N[Review and Rewards]