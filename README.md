# Team Rasad — product source repository

This repository is being extended as the single source of truth for the Team Rasad system. Existing GitHub Pages files at the repository root are being preserved unchanged during the initial backend work.

- Product and architecture specification: `docs/phase-0-spec-fa.md`; current implementation notes: `docs/phase-1-progress-fa.md`.
- Backend API: `backend/` (FastAPI, SQLAlchemy, Alembic).
- Mobile app: `mobile/` (Flutter Android/iOS).
- No production secrets or customer data belong in Git. Start from `backend/.env.example` and inject real values through a secret manager/environment.
- Work is performed in short-lived `feature/*` branches and reviewed before merge.

Current status: Phase 1 core is merged to `main`. Phase 2 is on `feature/phase-2-radio-device`; its pull request has not been confirmed created/merged. Phase 3 chat work is in progress on `feature/phase-3-chat`, based on Phase 2. Chat includes scoped text conversations, offline outbox, and consent-based voice notes with a 30-day server retention target. This is not production-ready; Android native build is blocked in this workspace because no Android SDK is installed, and live deployment, scheduled media deletion, storage encryption, push delivery, and real radio interoperability remain unverified.
