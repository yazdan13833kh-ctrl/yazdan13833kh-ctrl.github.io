# Team Rasad — product source repository

This repository is being extended as the single source of truth for the Team Rasad system. Existing GitHub Pages files at the repository root are being preserved unchanged during the initial backend work.

- Product and architecture specification: `docs/phase-0-spec-fa.md`; current implementation notes: `docs/phase-1-progress-fa.md`.
- Backend API: `backend/` (FastAPI, SQLAlchemy, Alembic).
- Mobile app: `mobile/` (Flutter Android/iOS).
- No production secrets or customer data belong in Git. Start from `backend/.env.example` and inject real values through a secret manager/environment.
- Work is performed in short-lived `feature/*` branches and reviewed before merge.

Current status: Phase 1 core is merged to `main`. Phase 2 and later work remain on feature branches; remote pull request/merge state has not been confirmed. Phase 5 is locally committed as `f345bd5` on `feature/phase-5-calls`, approved for code review, but not operationally accepted because no real LiveKit server/device test has been run. Active work is on `feature/phase-6-resilience`. Phase 4 provides consented, shift-scoped location sharing, team/lead-only visibility, a 24-hour retention target, and a foreground map screen. Phase 5 adds team-scoped call sessions, short-lived LiveKit tokens, a backend-controlled PTT floor, and duplex/PTT interfaces. Phase 6 currently adds Android call foreground-service plumbing, iOS background-audio capability, retry/backoff, and resume-triggered chat sync; native builds and device behavior remain unverified. No changes have been pushed or merged to `main`. This is not production-ready: Android/iOS builds, real-device call/location testing, scheduled retention deletion, storage encryption, geofence policy, production map tile provider, push delivery, and real radio interoperability remain unverified.
