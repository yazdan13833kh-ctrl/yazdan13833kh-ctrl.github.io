# Team Rasad — product source repository

This repository is being extended as the single source of truth for the Team Rasad system. Existing GitHub Pages files at the repository root are being preserved unchanged during the initial backend work.

- Product and architecture specification: `docs/phase-0-spec-fa.md`; current implementation notes: `docs/phase-1-progress-fa.md`.
- Backend API: `backend/` (FastAPI, SQLAlchemy, Alembic).
- Mobile app: `mobile/` (Flutter Android/iOS).
- No production secrets or customer data belong in Git. Start from `backend/.env.example` and inject real values through a secret manager/environment.
- Work is performed in short-lived `feature/*` branches and reviewed before merge.

Current status: Phase 1 is in progress. Backend auth/RBAC and first mobile login/home/management slices exist; this is not production-ready and later modules remain unimplemented.
