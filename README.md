# Team Rasad — product source repository

This repository is being extended as the single source of truth for the Team Rasad system. Existing GitHub Pages files at the repository root are being preserved unchanged during the initial backend work.

- Product and architecture specification: `docs/phase-0-spec-fa.md`; current implementation notes: `docs/phase-1-progress-fa.md`.
- Backend API: `backend/` (FastAPI, SQLAlchemy, Alembic).
- Mobile app: `mobile/` (Flutter Android/iOS).
- No production secrets or customer data belong in Git. Start from `backend/.env.example` and inject real values through a secret manager/environment.
- Work is performed in short-lived `feature/*` branches and reviewed before merge.

Current status: Phase 7 is locally committed as `24e228b`, Phase 8 as `7aeb6fd`, Phase 9 as `ba2f231`, and Phase 10 as `28f9c70`; none has been pushed or merged. Active work is on `feature/phase-11-deployment`. The Flutter app has an embedded organization dashboard, tenant-scoped user creation, reversible audited deactivation and foreground-presence indicators. Phase 11 is preparing a single-host Docker Compose stack (Caddy HTTPS, FastAPI, PostgreSQL, Redis, restricted app DB role, migrations and encrypted backup/restore wrappers). No cloud account/domain has been selected and the stack has not run locally because Docker is absent. Remote GitHub Actions run #5 on commit `1e54177` passed the backend job, while the Compose smoke test, operations integration and mobile analysis failed; follow-up fixes and diagnostics are in progress. No production deployment has occurred. Flutter SDK is also absent locally. Actual hosting, store builds/device tests, off-host backup rehearsal, push delivery and radio interoperability remain unverified.
