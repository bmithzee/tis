# Tertiary Management System API

Node.js and PostgreSQL service for the TIS dashboard. It provides OIDC sign-in, server-side role checks, institution and user administration, application settings, admissions records, KPI/policy/report resources, and audit history.

## Local setup

1. Install Node.js 20 or newer and Docker Desktop.
2. Copy `.env.example` to `.env`. Change `SESSION_SECRET` and the development administrator password.
3. Start PostgreSQL with `docker compose up -d postgres`.
4. Run `npm install` and `npm run migrate`. In development, migration creates the configured local super-admin if the email does not already exist.
5. Run `npm run seed:demo` to add repeatable sample records across the database tables (development only).
6. Start the API with `npm run dev` (port 4000 by default).
7. Start the portal from the parent project with `npm run dev`.

For development, local email/password sign-in is enabled only when `NODE_ENV` is not `production` and `LOCAL_AUTH_ENABLED=true`. The initial administrator comes from the environment and is never hard-coded; the migration inserts it only when the email is absent and does not change an existing account. Production sign-in uses the configured OpenID Connect provider. Register `OIDC_REDIRECT_URI` with that provider and set the client ID, secret, issuer URL, and a strong session secret. Run `npm run seed:admin` once with the production administrator email/name and OIDC environment values to create the first super-admin record; it has no local password.

The portal sends its session cookie to the API; configure `FRONTEND_ORIGIN` to the exact portal origin. Set `SESSION_COOKIE_SECURE=true` and use HTTPS in production. Password changes for OIDC accounts belong to the identity provider. Account roles are assigned in PostgreSQL and checked by the API on every protected request.

## Routes

- `/api/auth/config`, `/api/auth/login`, `/api/auth/callback`, `/api/auth/local`, `/api/auth/me`, `/api/auth/logout`
- `/api/users` and `/api/users/:id`
- `/api/settings` and `/api/institutions`
- `/api/admissions`
- `/api/workspace/kpis`, `/api/workspace/policies`, `/api/workspace/schedules`, `/api/workspace/integrations`
- `/api/health`

Scheduled reports are generated as CSV snapshots by the backend worker and can be downloaded from the Reports page. Sending those files by email requires a separately configured mail service. The OIDC provider, PostgreSQL instance, and institution-specific data feeds must be supplied by the deploying organisation. No credentials or production integration endpoints are included in this repository.
