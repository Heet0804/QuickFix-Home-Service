# Deployment Guide - QuickFix

## Vanilla Edition

Serve the repository root using Python HTTP Server or VS Code Live Server.

    python -m http.server 5500

Use http://localhost:5500/landing.html for local navigation.

For Vercel, retain static deployment configuration and vercel.json. No npm frontend build is required.

## Next.js Edition

Use the Node.js environment and locked dependencies required by the Next.js project.

    npm ci
    npm run typecheck
    npm run dev

For release validation:

    npm run build
    npm run start

Review the build output and test the production server.

Preserve next.config.mjs, proxy.ts and the security baseline configuration.

## Application Routes

| Purpose | Vanilla | Next.js |
|---|---|---|
| Landing | /landing | /landing |
| Authentication | /auth | /auth |
| Customer | /index | /customer |
| Compatibility customer URL | /index.html | /index redirects to /customer |
| Professional dashboard | /professional/dashboard | /professional/dashboard |
| Professional profile | /professional/profile | /professional/profile |
| Administrator | /admin | /admin |

The customer destination is not the landing page. Unauthorized administrator access, wrong-role routing, guest access and direct professional dashboard navigation must be tested against the intended role behavior.

## Backend Setup

Both editions use Supabase.

Configure authentication, approved recovery URLs, reference data, RLS, grants, private storage and the required Edge Functions.

Provider secrets include GEOAPIFY_API_KEY and SARVAM_API_KEY. Store them only in protected backend configuration.

The reconciled SQL snapshot and Pricing V2 definitions are versioned. Fresh installation has not yet been verified.

Use a fresh disposable Supabase environment for installation verification. Never apply historical installation SQL to the active database.

## Hosting

Vanilla HTML/CSS/JavaScript: https://app.getquickfix.in/

Next.js/React: https://getquickfix.in/

These references do not certify current deployment availability or version parity.

## Deployment Verification

1. Record the exact commit and target backend.
2. Verify frontend/backend compatibility.
3. Run syntax checks or Next.js typecheck/build as applicable.
4. Deploy to the intended preview environment.
5. Test public routes and authenticated customer, professional and administrator flows.
6. Verify security headers, storage access and simulated payment behavior.
7. Correct genuine defects and repeat regression tests.
8. Verify the intended production deployment and record sign-off.

## Rollback

A frontend rollback does not revert database changes.

Maintain compatible frontend and backend versions. Never use historical destructive database teardown scripts on the active project.

Both projects deploy independently and share Supabase. Neither frontend requires files from the other repository.
