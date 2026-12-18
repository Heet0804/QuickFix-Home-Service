# Deployment Guide - QuickFix

## Prerequisites

- Git and GitHub.
- A static development server.
- Vercel project.
- Supabase project.
- Node.js for JavaScript syntax validation.
- Supabase CLI when managing database or Edge Function resources through the CLI.

## Local Development

Clone the repository, open it in VS Code and serve the root directory through a static HTTP server.

No frontend framework build or npm dependency installation is required.

Use a separate disposable Supabase project for destructive or isolated integration testing.

## Vercel Deployment

1. Import the GitHub repository into Vercel.
2. Configure the project as a static application.
3. Preserve vercel.json.
4. Deploy the repository root without a custom framework build.
5. Review a preview deployment.
6. Push validated changes to the configured production branch.
7. Verify deployment success and application behavior separately.

## Application Routes

| Route | Source |
| --- | --- |
| / | Redirect to /landing |
| /landing | landing.html |
| /index | index.html |
| /services | Redirect to /index |
| /auth | auth.html |
| /professional/dashboard | worker-dashboard.html |
| /professional/profile | worker-profile.html |

Legacy HTML URLs are redirected according to vercel.json.

## Supabase Setup

Configure the public browser client, email/password authentication, approved recovery redirect URLs, database permissions, storage and required reference data.

Use the synchronized B8 SQL snapshot only in a fresh disposable Supabase project, following sql/README.md.

## Edge Functions

Deploy the repository implementations:

- geoapify-proxy
- translate-request

Provider secret names:

- GEOAPIFY_API_KEY
- SARVAM_API_KEY

The functions also use Supabase runtime configuration as required by their implementations.

Keep privileged values out of frontend files and Git.

## Deployment Verification

- Confirm the intended source commit.
- Verify HTTPS, routes, metadata and social previews.
- Check authentication and recovery redirects.
- Confirm database compatibility.
- Run authenticated customer and professional workflows.
- Check errors, permissions and responsive behavior.

## Rollback

A frontend deployment rollback does not reverse database or Edge Function changes.

Maintain compatible application and backend versions.

Never use sql/rollback.sql against the deployed database. It is a destructive disposable-environment teardown script.

Documentation refreshed on 19 December 2026 against the current repository snapshot.

**Database boundary:** The repository contains the B8 synchronized application-definition snapshot and subsequent security updates. It is not a production migration or a complete disaster-recovery backup. Fresh installation and live verification remain separate requirements.

## Final Deployment Verification

Keep production security protections enabled. Automated requests may encounter Vercel security challenges. A blocked audit is not a valid application performance measurement. Use the synchronized SQL snapshot only for a fresh disposable backend.
