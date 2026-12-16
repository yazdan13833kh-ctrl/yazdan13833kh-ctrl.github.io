# Team Rasad — product source repository

This repository is being extended as the single source of truth for the Team Rasad system. Existing GitHub Pages files at the repository root are being preserved unchanged during the initial backend work.

- Product and architecture specification: `docs/phase-0-spec-fa.md`; current implementation notes: `docs/phase-1-progress-fa.md`.
- Backend API: `backend/` (FastAPI, SQLAlchemy, Alembic).
- Mobile app: `mobile/` (Flutter Android/iOS).
- No production secrets or customer data belong in Git. Start from `backend/.env.example` and inject real values through a secret manager/environment.
- Work is performed in short-lived `feature/*` branches and reviewed before merge.

Current status: Phase 7 is locally committed as `24e228b`, Phase 8 as `7aeb6fd`, and Phase 9 as `ba2f231`; none has been pushed or merged. Active work is on `feature/phase-10-admin-console`. The embedded Flutter management area now has an organization overview and tenant-scoped user administration; backend presence is based on foreground app heartbeats, and user removal is an audited, reversible deactivation. Phase 9 added disposable PostgreSQL/Redis CI and backup/restore checks, but remote Actions have not been run from this unpushed branch. Phase 10 backend tests and SQLite migration upgrade/downgrade passed locally; Flutter SDK is not present here. Cloud deployment, Android/iOS builds and device tests, staging restore rehearsal, push delivery and radio interoperability remain unverified; simulated radio counts are labeled and do not imply real hardware connection.
