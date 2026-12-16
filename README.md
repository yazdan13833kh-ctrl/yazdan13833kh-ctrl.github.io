# Team Rasad — product source repository

This repository is being extended as the single source of truth for the Team Rasad system. Existing GitHub Pages files at the repository root are being preserved unchanged during the initial backend work.

- Product and architecture specification: `docs/phase-0-spec-fa.md`; current implementation notes: `docs/phase-1-progress-fa.md`.
- Backend API: `backend/` (FastAPI, SQLAlchemy, Alembic).
- Mobile app: `mobile/` (Flutter Android/iOS).
- No production secrets or customer data belong in Git. Start from `backend/.env.example` and inject real values through a secret manager/environment.
- Work is performed in short-lived `feature/*` branches and reviewed before merge.

Current status: Phase 7 is locally committed as `24e228b`; approved Phase 8 is locally committed as `7aeb6fd`. Both remain unpushed and unmerged. Active work is on `feature/phase-9-operations-readiness`. Phase 7 adds validated manual/Excel device imports; no authorized radio SDK/protocol has been provided, so real hardware integration remains an evaluation/documentation item. Phase 8 adds API security controls, readiness, encrypted PostgreSQL backup/restore tooling, and scheduled expired-location cleanup. Phase 9 is adding disposable PostgreSQL/Redis CI integration, real backup/restore verification in CI, and an operations runbook. CI integration against live services has not yet been run in this local environment. Production deployment, customer-data restore rehearsal, mobile native builds/device tests, and radio interoperability still require their real infrastructure and devices; do not treat them as verified.
