# Changelog - QuickFix

Project milestones are identified using phase numbers rather than fabricated semantic versions.

## Phase 18.31 - Documentation Modernization, Part 1

- Updated the main README and technical documentation.
- Documented the current quotation-first marketplace.
- Updated customer, professional and administrator workflows.
- Updated architecture, deployment, security and testing references.
- Generated database and RPC inventories from repository source.
- Distinguished the historical SQL snapshot from current reported backend behavior.
- Preserved existing historical changelog entries.
- Reserved screenshots and visual documentation for Part 2.

No application functionality, SQL definitions or image assets changed in this documentation update.

## Phase 18.30 and UI/UX Refinement

- Strengthened database access and booking lifecycle protections.
- Updated private booking photo access.
- Improved review authorization and reward protection.
- Strengthened pass reservation and consumption.
- Improved recurring request persistence and duplicate protection.
- Improved payment validation and history protection.
- Applied thirty-one UI/UX corrections.
- Improved accessibility, navigation, authentication and form handling.
- Improved category search and service-selection continuity.
- Improved feedback, error states and FAQ interactions.
- Updated documentation-related release verification requirements.

Reported JavaScript syntax and Git diff checks passed. Full end-to-end verification remains pending.

## Phase 18.29

- Standardized meaningful success and error sounds.
- Removed unnecessary sound feedback.
- Improved notification sound consistency.

## Phase 18.27-18.28

- Implemented clean Vercel application routes.
- Improved role-based routing and access handling.
- Improved metadata, social previews, readability and accessibility.

## Earlier Phase 18 Development

- Improved quotation and booking workflows.
- Standardized the twelve service categories.
- Consolidated AC Repair into Appliance Repair.
- Added decimal professional experience support.
- Refined smart search, themes and customer navigation.
- Improved location tracking, professional availability and emergency monitoring.
- Improved administrator moderation and disciplinary interfaces.

## Historical Development Archive

The original version history below is preserved.

Historical statements describe earlier project states and should not be interpreted as current functionality, security status or remaining work.

# Version History

Ordered chronologically by dependency and by the phase numbering found directly in the source (`docs/ROADMAP.md` §2, §6). Entries before Phase 4.5 are grouped as "Foundational Build," since no phase-numbered comment for Phases 1–4 exists anywhere in the inspected code — their completion is inferred only from the fact that Phase 4.5/4.7 explicitly refine features that must already have existed (`docs/ROADMAP.md` §2.1).

## [Foundational Build] — Unreleased / Pre-Phase-4.5

No phase-numbered comment names this work directly; it is inferred as already complete because Phase 4.5 and Phase 4.7 explicitly build on top of it.

### Added
- Six-page application structure: `landing.html`, `auth.html`, `index.html`, `worker-dashboard.html`, `worker-profile.html`, `admin.html`.
- Customer authentication and booking creation flow.
- Professional authentication, job-acceptance lifecycle (Pending → Accepted → Arrived → Completed), and Arrival/Completion OTP verification.
- Client-side professional-assignment algorithm (area/skill/radius/Haversine-distance eligibility).
- Admin campaign management (Create/Edit/Delete Service Pass campaigns).
- A first working version of GPS-based live tracking and map rendering.
- Supabase as the sole backend: Auth, Postgres, Storage (`worker-documents`, `worker-photos` buckets).
- QuickCoins wallet fields on the `users` table and the crediting mechanism tied to booking completion.
- Service Pass purchase flow (`user_passes` against `campaigns`).
- Post-completion review submission (`reviews` table plus mirrored fields on `bookings`).

**Note.** This document does not assign more granular "Phase 1/2/3/4" boundaries to the items above, since no such boundary is evidenced anywhere in the inspected source — doing so would fabricate a release history the project does not document.

---

## [Phase 4.5] — Tracking Formatting Helpers

### Added
- `_fmtDistance()` and `_fmtDuration()` — pure formatting helpers for tracking-panel display, explicitly scoped by the code's own comment as introducing "no network calls, no map/marker/polyline creation."

---

## [Phase 4.7] — Geoapify Routing and Reverse Geocoding

### Changed
- Replaced OSRM with the **Geoapify Routing API** for road-following routes between professional and customer during live tracking.

### Added
- **Geoapify Reverse Geocoding** — resolves a pinned or destination coordinate to a human-readable building/society name, with a defined field-preference order (`building` → `amenity` → `name` → `housename` → `street` → `suburb` → `locality`).

---

## [Phase 5.3.2] — Shared Supabase Client

### Refactored
- Consolidated all per-page Supabase client instantiation into a single canonical instance, `window.sb`, declared once in `js/common/supabase.js`.

### Changed
- Standardized the Supabase Auth configuration (`persistSession:true`, `autoRefreshToken:true`, `detectSessionInUrl:false`) across every page, replacing what had previously been page-by-page configuration.

---

## [Phase 5.3.3] — Shared Application Configuration

### Refactored
- Centralized `GEOAPIFY_API_KEY`, `RELIABILITY_MIN_ACCEPTED_JOBS`, and `TRACKING_ZOOM` into a single `window.CONFIG` object in `js/common/config.js`, removing three confirmed cases of identical-value duplication between `index.js`/`dashboard.js`/`profile.js`.

### Documentation
- The file's own header records an explicit audit trail of which duplicated constants were centralized and which page-specific constants were deliberately left alone.

---

## [Phase 5.3.4] — Shared Utilities

### Refactored
- Extracted five generic, page-agnostic helper functions (`markErr`, `closeModal`, `getIST`, `_fmtDate`, `escHtml`) — previously duplicated across `auth.js`, `index.js`, `dashboard.js`, `admin.js`, and `profile.js` — into a single shared file, `js/common/utils.js`.

### Fixed
- Nothing was changed in `index.js`'s own separate, unguarded `fmtDate(d)` implementation; it was deliberately left untouched to avoid an unintended behavior change on falsy input, per the file's own comment.

---

## [Phase 5.3.5] — Shared Toast System

### Refactored
- Moved `showToast()` and its backing `_tt` timer handle out of `js/common/utils.js` into a dedicated `js/common/toast.js`, isolating toast-specific code from generic utilities.

---

## [Phase 5.3.6] — Shared Map/Routing Helpers

### Refactored
- Moved six tracking/routing helper functions (`_geoapifyReverseGeocode`, `_fetchRoadRoute`, `_fmtDistance`, `_fmtDuration`, `_metersBetween`, `_animateMarkerTo`) — previously byte-identical, aside from a "W" naming suffix, between `index.js` and `dashboard.js` — into a single shared file, `js/common/maps.js`.

### Improved
- Eliminated a full duplicate implementation of routing/formatting logic using a function-aliasing pattern (canonical name plus a "W"-suffixed alias pointing at the same function object), specifically so neither `index.js`'s nor `dashboard.js`'s existing call sites required renaming.

---

## [Phase 5.3.7.1] — Shared Mobile Nav Toggle

### Refactored
- Moved the byte-identical `toggleMenu()` implementation — previously duplicated between `dashboard.js` and `profile.js` — into a single shared file, `js/common/nav.js`.

### Documentation
- The file's own header explicitly records that `index.js`, `landing.js`, and `admin.js` each retain their own independent mobile-nav implementation, since each operates on different DOM ids, and were deliberately left out of this consolidation's scope.

---

## [Phase 5.4] — Documentation (Current)

### Documentation
- `docs/SRS.md` — Software Requirements Specification, produced and self-audited against the codebase and `docs/PRD.md`; corrected to explicitly flag the PRD's Firebase Realtime Database claim against the codebase's actual Supabase Realtime implementation.
- `docs/ARCHITECTURE.md` — Software Architecture Document, produced and self-audited, documenting the module dependency flow, folder structure, and per-subsystem architecture.
- `docs/DATABASE.md` — Database Architecture and Reference Document, produced and self-audited, reverse-engineering all eleven tables and two Storage buckets directly from client-side reads/writes (no schema file exists in the project).
- `docs/API.md` — API Reference Document, produced and self-audited, cataloging every Supabase SDK call, third-party HTTP call (Geoapify, Nominatim), and Browser API used, explicitly noting that no custom REST/GraphQL API exists in the project.
- `docs/DEPLOYMENT.md` — Deployment and Operations Reference, produced and self-audited, documenting the static-site-plus-Supabase deployment model and flagging the hardcoded-configuration and absent-CI/CD/monitoring/backup gaps.
- `docs/ROADMAP.md` — Program Roadmap and Phase History, produced and self-audited, consolidating completed phases, current status, and future work drawn from all prior documents.
- `docs/CHANGELOG.md` — this document.
- `docs/SECURITY.md` — Security Architecture and Reference Document, produced and self-audited, documenting current security posture and known gaps.

**Status.** Complete. `docs/SECURITY.md` — Security Architecture and Reference Document, produced and self-audited against the client-side source and every prior Phase 5.4 document, documenting the current security posture, unverifiable RLS enforcement, plaintext client-side API keys, and client-side business-logic risks — was completed after this entry was originally drafted; this changelog was not updated at the time. It now exists as a full document, not a placeholder.

---

# Current Release

The project's current state, as of Phase 5.4, is a **functionally complete, six-page marketplace application** — customer booking, professional job management, and admin campaign oversight are all fully implemented and cross-verified against a now-complete, self-audited six-document documentation set (SRS, Architecture, Database, API, Deployment, Roadmap). The application runs entirely client-side against a Supabase backend, with no custom application server. Known, explicitly documented gaps carried into this release include: unverifiable Row Level Security enforcement, plaintext client-side API keys, no automated test suite or CI pipeline, no backup/recovery procedure, and two independently coded OTP-verification paths with differing side effects. Per `docs/ROADMAP.md` §8.3, the project is **not yet production-ready** against its own documented production checklist.

---

# Next Planned Release

Per `docs/ROADMAP.md` §4 and §9, the next planned work is:

- **Remaining Phase 5.4 work** — authoring `docs/SECURITY.md`.
- **SQL schema and migration generation** — an authoritative, provisionable database script, since none currently exists.
- **Phase 6 — Backend Hardening** (`PRD.md` §21.2) — Row Level Security policy hardening; relocating booking-price, professional-assignment, and QuickCoins-crediting logic server-side; secured API key handling; database query optimization; support for concurrent users at production scale.
- **Code-quality work** — consolidating the dual OTP-verification paths; completing in-app professional-registration persistence; reducing the remaining duplicate mobile-nav implementations.
- **Testing and CI** — introducing an automated test suite and a CI pipeline, neither of which currently exists.
- **Deployment improvements** — an environment-variable/build-time configuration system, a server-side Geoapify proxy, deployment cache-busting, and a defined backup/recovery procedure.
- **Phase 7 — QuickCoins Ecosystem** (`PRD.md` §21.3) — a redemption write path for `users.quickcoins_redeemed` and expanded campaign/offer tooling.

No release date is committed for any of the above anywhere in `PRD.md`, `SRS.md`, or `ROADMAP.md`; this document does not fabricate one.

---

## [Phase 5.6] — Code Quality

### Changed
- Consolidated remaining hardcoded delay/interval/countdown literals in `admin.js`, `index.js`, `landing.js`, `toast.js`, and `dashboard.js` into named entries on `window.CONSTANTS` (`js/common/constants.js`), with no change to any value or behavior.
- Added `js/common/constants.js` to the `<script>` load order of `admin.html` and `landing.html`, which previously did not load it.
- Added a header banner comment to `landing.js`, the one page script that was missing one.

### Added
- `.editorconfig`, encoding the indentation/line-ending/whitespace conventions the codebase already followed in practice.

### Verified
- No `console.log` debug statements or commented-out dead code found anywhere in the JS codebase.
- Function/variable naming left as-is where renaming risked breaking existing call sites, consistent with the precedent set in `maps.js`/`nav.js`.
- Checked every `.js`/`.css` file for tabs, trailing whitespace, and line-ending consistency: all clean, 100% spaces, 100% CRLF. The single/double-quote mix is not an inconsistency — it's the correct, uniformly-applied convention (single quotes for JS strings, double quotes for HTML attributes inside template literals).

### Status
Complete.

## [Phase 5.7] — GitHub Professionalization

### Added
- `.gitignore` at repo root.
- License section and corrected badges in root `README.md`.

### Fixed
- Root `README.md`'s "Notifications" entry incorrectly listed Firebase Realtime Database; the codebase uses only Supabase Realtime (confirmed — zero Firebase references anywhere in source). Corrected.
- Root `README.md`'s Project Structure section updated to reflect the actual `css/`, `js/common/`, `js/<section>/`, `sql/`, `docs/` folder layout from Phase 5.1 onward.
- The SQL package's own `README.md` (previously colliding in name with the project root README) correctly placed at `sql/README.md`.

### Skipped
- `CONTRIBUTING.md` intentionally not created — single-developer project, no external contributors to onboard.

### Status
Complete.

## [Phase 5.8] — Final Verification

### Added
- `docs/VERIFICATION.md` — manual end-to-end sign-off checklist covering landing, auth, customer, professional, and admin flows, plus cross-cutting checks.

### Status
Pending manual sign-off against `docs/VERIFICATION.md`.

---

## [Phase 8] — Structured Reviews, Professional Ban Escalation & Verification

### Added
- Structured review feedback: pill-shaped positive tags (well-mannered, punctual, professional, well-spoken, skilled, clean & tidy, good value, friendly), negative tags (late, rude, unprofessional, poor quality, overcharged, left a mess), and an "Other" pill that reveals a free-text comment field — replacing the previously always-visible open comment box.
- Animated happy-face / sad-face SVG outcome modal shown immediately after review submission, chosen automatically based on whether any negative tag was selected.
- Professional ban system: `workers.banned_until`, `workers.ban_count`, `workers.last_ban_duration_label` columns; a new `worker_bans` table logging every ban permanently (duration label, banned-at timestamp, banned-until timestamp), independent of the professional's current/latest ban state.
- Admin "Ban" action on a review row, with a duration input supporting minutes/hours/days/weeks and a suggested amount that escalates with the professional's prior ban count (1st: 5 hours, 2nd: 1 day, 3rd+: 5 days) — always overridable by the admin.
- Real-time forced logout: a Supabase Realtime channel on the professional's own `workers` row detects an incoming ban and immediately signs the professional out client-side, with a poll-based fallback for missed events.
- Login-time ban gate in `auth.js`: a professional whose `banned_until` is still in the future is blocked from signing in and shown the exact unban time.
- Professional verification workflow: `workers.verification_status` column (`pending` / `approved` / `rejected`), reviewable by admin from a new admin "Professionals" tab showing the professional's uploaded government-ID document (served via a short-lived signed URL, since `worker-documents` is a private Storage bucket) and profile photo (served via its existing public URL), with Approve/Reject pill actions.
- Positive-streak and bonus system: `workers.positive_streak` and `workers.bonus_balance` columns, plus a new `worker_bonuses` history table; a server-side Postgres trigger (`handle_review_streak`, fired `AFTER INSERT ON reviews`) increments the streak on any review with no negative tags, resets it to zero on a negative tag, and credits a bonus every 5th consecutive positive review — computed entirely server-side, never client-writable.
- New admin tabs: "Banned Professionals" (per-professional ban count and full ban history) and "Users" (customer profile, QuickCoins balance, completed-booking count).
- Job (professional skill) and Service (specific booked item) columns added to the admin Reviews tab, resolved from the review's linked booking.
- Supabase Realtime subscriptions added on `reviews` (INSERT), `users` (`*`), and `workers` (`*`) so the admin dashboard's Reviews, Users, Professionals, and Banned Professionals tabs reflect changes immediately, without a manual refresh, for any row-level change (a `TRUNCATE` does not emit `postgres_changes` events and still requires a manual refresh or targeted `DELETE`).

### Changed
- Admin ban/verification/reject/approve confirmations now use in-app modals with an animated SVG tick (green, success) or cross (red, ban/reject), replacing native `alert()` popups.
- Admin Reviews tab: the "Ban" action is now hidden when the professional is already actively banned (shows a "Banned" badge instead), when the review has no negative tags, or when the review is rated 4–5 stars.
- After a customer submits a review and dismisses the outcome modal, they are returned to the Home/Dashboard tab instead of remaining on My Bookings.
- Customer-side `index.js` auth boot now checks the `admins` table before creating/using a `users` row, redirecting an admin account to `admin.html` instead of onboarding it as a customer.
- Admin dashboard tab order changed: Analytics now appears directly after User Passes.

### Fixed
- Admin ban actions previously appeared to succeed (no error returned, success message shown) but silently failed to update the `workers` row, because the existing `workers_update` RLS policy only permitted a professional to update their own row. Added an admin-scoped `UPDATE` policy on `workers`, and `confirmBanWorker()` now verifies via `.select()` that a row was actually affected before reporting success.
- Removed a stray admin-account row from the customer `users` table (admins are tracked exclusively in the `admins` table).
- Fixed the new admin Professionals tab showing "No professionals yet" despite professionals existing — `loadWorkersFull()` was ordering by a `created_at` column that does not exist on `workers`, causing every request to fail with an HTTP 400.
- Fixed broken document-image previews in the admin Professionals tab — `worker-documents` is a private Storage bucket, so the stored public URL never resolved; document viewing now generates a signed URL on demand.

### Documentation
- `docs/CHANGELOG.md` — this entry.

### Status
Complete, pending manual sign-off against an updated `docs/VERIFICATION.md`.

## [Post-Phase-8] — Performance, Accessibility, Live ETA, Notifications and Demo Safety

### Performance
- Removed render-blocking resources on every page: fonts and Leaflet CSS now load without blocking first paint, Leaflet and Supabase scripts are deferred (with every dependent page script deferred too), and the Supabase library is pinned to a fixed version with integrity hashes.
- Measured with Lighthouse (mobile, Slow 4G, deployed copy): `landing.html` 97 / 95 / 100 / 100 and `index.html` 99 / 95 / 100 / 100 for Performance / Accessibility / Best Practices / SEO (originally 51 / 90 / 100 / 90).

### Accessibility and SEO
- Added a `<main>` landmark to every page, accessible names to icon-only buttons, and crawlable links to the breadcrumb anchors.

### Added
- Notification sound (short two-tone beep) when a professional receives a new job and when a customer's booking is accepted. Browsers play it only after the first click or tap on the page.
- Live, speed-based ETA in the customer's tracking panel: speed is measured from consecutive GPS fixes, smoothed, filtered for glitches, and falls back to the routing estimate when the professional is slow, stopped or data is missing. Distance Remaining now updates on every fix.
- Prominent before/after photo cards (with preview and a clear "Photo added" state) in the professional's arrival and completion popups.
- "Demo only — no real payments" notice in both payment popups and at the top of `README.md`.

### Changed
- All user-facing wording changed from "worker" to "professional" across the application and documentation. Database tables, columns, roles and stored status values keep their original names.
- QuickCoins are now a random 2%–8% of the booking price (average 5%, minimum 5, maximum 200 coins), decided once per booking inside `award_quickcoins()`.
- Demo QR codes now use a non-routable payment ID (`quickfix.demo@invalid`), so a real UPI app cannot send money to anyone.
- `sql/functions.sql`, `sql/migrations.sql`, `sql/rollback.sql` and `sql/README.md` now record the live database definitions for sign-up and admin rules (`is_admin()`, `handle_new_user`, cross-role phone check, worker protection triggers, `award_quickcoins`, and the `workers` column permissions).

### Fixed
- The booking payment QR disappeared after about 12 ms because `PAYMENT_POLL_INTERVAL_MS` and `PAYMENT_POLL_MAX_ATTEMPTS` were never defined. They now exist, and the demo payment confirms after 8 seconds.
- Professional GPS retry fired immediately after a temporary GPS error because `GPS_RETRY_DELAY_MS` was undefined; it now waits 5 seconds.
- Professional sign-up crashed with a `ReferenceError` (a phone-number check ran before the database insert it depended on); the check now runs after the insert and shows a clear message.
- A photo selected and then cancelled in the arrival or completion popup could upload to a different booking; the selection is now cleared each time the popup opens.
- Removed debug logging of the full login profile.

### Documentation
- `README.md`, `docs/DATABASE.md`, `docs/ARCHITECTURE.md`, `docs/SRS.md`, `docs/TESTING.md` and this changelog updated to match the changes above.

### Status
Complete.

Documentation baseline: source commit `bb49549`. Updated in Phase 18.31, Part 1.
