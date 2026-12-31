# Read-only browser regression tests

Open this directory in a terminal.

Run npm install, npx playwright install chromium, then npm test.

Optional environment variables:
QF_CUSTOMER_EMAIL and QF_CUSTOMER_PASSWORD
QF_WORKER_EMAIL and QF_WORKER_PASSWORD
QF_ADMIN_EMAIL and QF_ADMIN_PASSWORD

Never commit credentials.

QF_BASE_URL overrides the deployment URL.

Tests cover public pages, guest access, customer and worker login, role isolation and the administrator MFA gate.

These tests do not create bookings, modify database records, perform payments or verify physical GPS movement. Full booking lifecycle testing requires dedicated fixtures.
