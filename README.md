# Team Rasad — product source repository

This repository is being extended as the single source of truth for the Team Rasad system. Existing GitHub Pages files at the repository root are being preserved unchanged during the initial backend work.

- Product and architecture specification: `docs/phase-0-spec-fa.md`; current implementation notes: `docs/phase-1-progress-fa.md`.
- Backend API: `backend/` (FastAPI, SQLAlchemy, Alembic).
- Mobile app: `mobile/` (Flutter Android/iOS).
- No production secrets or customer data belong in Git. Start from `backend/.env.example` and inject real values through a secret manager/environment.
- Work is performed in short-lived `feature/*` branches and reviewed before merge.

Current status: Phase 1 core is merged to `main`. Phase 2 and later work remain on feature branches; remote pull request/merge state has not been confirmed. Phase 5 is locally committed as `f345bd5` and Phase 6 as `6ceca3b`; both are on local feature branches and have not been pushed or merged. Phase 5 is approved for code review, but real LiveKit/device checks remain open. Active work is on `feature/phase-7-import-hardware`. Phase 4 provides consented, shift-scoped location sharing, team/lead-only visibility, a 24-hour retention target, and a foreground map screen. Phase 5 adds scoped calls, short-lived LiveKit tokens, server-controlled PTT floor, and duplex/PTT interfaces. Phase 6 adds Android call foreground-service plumbing, iOS background-audio capability, reconnect/backoff and resume-triggered chat sync; native builds and device behavior remain unverified. Phase 7 adds manual/Excel device registration with validation, preview and row-level import reporting; no authorized radio SDK/protocol has been provided, so real hardware integration remains an evaluation/documentation item. This is not production-ready: Android/iOS builds, real-device call/location/stability testing, scheduled retention deletion, storage encryption, geofence policy, production map tile provider, push delivery, and radio interoperability remain unverified.
