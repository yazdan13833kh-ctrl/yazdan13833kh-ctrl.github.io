# Team Rasad — product source repository

This repository is being extended as the single source of truth for the Team Rasad system. Existing GitHub Pages files at the repository root are being preserved unchanged during the initial backend work.

- Product and architecture specification: `docs/phase-0-spec-fa.md`; current implementation notes: `docs/phase-1-progress-fa.md`.
- Backend API: `backend/` (FastAPI, SQLAlchemy, Alembic).
- Mobile app: `mobile/` (Flutter Android/iOS).
- No production secrets or customer data belong in Git. Start from `backend/.env.example` and inject real values through a secret manager/environment.
- Work is performed in short-lived `feature/*` branches and reviewed before merge.

Current status: Phase 1 core is merged to `main`. Phase 2 and later work remain on feature branches; remote pull request/merge state has not been confirmed. Active work is on `feature/phase-5-calls`, based on the local Phase 4 branch. Phase 4 adds explicitly consented, shift-scoped location sharing, team/lead-only visibility, a 24-hour retention target, and a foreground map screen. Phase 5 now has team-scoped call sessions, short-lived LiveKit tokens, a backend-controlled PTT floor, and a Flutter call interface for both duplex and PTT modes. No LiveKit media server is configured; real audio cannot connect until deployment configuration is supplied. The active branch also includes earlier uncommitted visual refinements. No changes have been merged into `main`. This is not production-ready: Android/iOS native builds, real-device audio/location, scheduled retention deletion, storage encryption, geofence policy, production map tile provider, push delivery, and real radio interoperability remain unverified.
