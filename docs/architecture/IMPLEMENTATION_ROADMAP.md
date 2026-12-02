# 3-Day MVP Implementation Roadmap — CareerBridge AI

**Execution Rules:** Follow `AGENTS.md`, `docs/orchestration/AGENT_OWNERSHIP.md`, `docs/orchestration/INTEGRATION_PROTOCOL.md`, and run `git init` before concurrent `Workspace: "branch"` work. Use `npm.cmd` in PowerShell.

---

## Day 1 — Backend Foundation, Auth, Profiles & Jobs
- **Milestone 1.1 (Integration / Setup):** Initialize `backend/`, `frontend/`, `shared/`, `.env.example`, and `git init`.
- **Milestone 1.2 (Backend Engineer):**
  - Express app setup, MongoDB Atlas connection, Zod validation middleware, canonical error handler, `/api/v1/health`.
  - `User`, `StudentProfile`, `RecruiterProfile`, `Job`, `AuditLog` Mongoose models matching `DATABASE_SCHEMA.md`.
  - `/api/v1/auth/*` (register, login, logout, me, password) with bcrypt + JWT + `tokenVersion`.
  - `/api/v1/students/profile`, `/api/v1/recruiters/profile`, `/api/v1/jobs/*` (CRUD, pagination, filters, ownership).
- **Milestone 1.3 (Frontend Engineer — parallel after contracts):**
  - Vite + React + Tailwind + React Router + Axios `apiClient` + `ProtectedRoute` + `AppLayout`.
  - Auth pages (Login, Register) and Student/Recruiter Profile forms.
- **Day 1 Gate:** Supertest auth/RBAC/jobs tests pass + frontend builds cleanly (`npm.cmd run build`).

---

## Day 2 — Resume Upload, AI Intelligence, Matching & Applications
- **Milestone 2.1 (Backend Engineer):**
  - `Resume` & `Application` models + `/api/v1/students/resume` (PDF-only, 5 MB, `%PDF-`, `pdf-parse`).
  - `/api/v1/applications/*` (apply with duplicate `409` guard, list, status transitions, withdraw, progress).
- **Milestone 2.2 (AI Engineer — parallel in `backend/src/services/ai/**`):**
  - Gemini provider abstraction (`geminiClient.ts/js`, `MockAIProvider`), `ResumeAnalysis` & `JobMatch` Zod schemas.
  - `resumeParser` (grounded extraction), `jobMatcher` (Layer 1 deterministic eligibility + Layer 2 weighted score), `skillGapAnalyzer`.
  - Unit tests in `backend/tests/ai/` covering schema validation, bias exclusion, and `AI_UNAVAILABLE` graceful degradation.
- **Milestone 2.3 (Backend + Frontend Integration):**
  - Wire `/api/v1/ai/*` endpoints via `aiOrchestration.service`.
  - Build Student Resume & AI Analysis page, Job Discovery (Eligibility badge + Match score + Skill Gap), and Applications Tracker; Recruiter Applicant Review.
- **Day 2 Gate:** End-to-end resume upload -> AI analysis -> job match -> apply -> status update verified with Supertest + mocked AI.

---

## Day 3 — Admin Analytics, Notifications, QA & Release Readiness
- **Milestone 3.1 (Backend + Frontend):**
  - `/api/v1/admin/*` (overview, user management, job moderation, placement analytics) + `Admin` dashboard pages.
  - `/api/v1/notifications/*` (list, mark read, read-all) + `NotificationBell` UI (time-boxed; keep core placement flow priority).
- **Milestone 3.2 (QA & Security Engineer — `/workflow-qa`):**
  - Full RBAC/IDOR security verification, PDF upload edge-case tests, AI reliability/fairness checks, full Supertest suite + `frontend` production build.
- **Milestone 3.3 (Integration & Documentation — `/workflow-integration`, `/workflow-release`):**
  - Verify all `/api/v1/*` contracts, `.env.example`, `README.md`, setup/testing docs, and produce Release Readiness Report.
