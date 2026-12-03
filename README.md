# CareerBridge AI

AI-powered campus placement management and career intelligence platform built with React, Vite, Tailwind CSS, Node.js, Express, MongoDB/Mongoose, and server-side Google Gemini integration.

---

## Architecture & Contracts

- **System & Module Architecture:** [docs/architecture/SYSTEM_ARCHITECTURE.md](docs/architecture/SYSTEM_ARCHITECTURE.md)
- **Frozen Contracts:** [docs/contracts/API_CONTRACT.md](docs/contracts/API_CONTRACT.md), [DATABASE_SCHEMA.md](docs/contracts/DATABASE_SCHEMA.md), [AI_OUTPUT_CONTRACT.md](docs/contracts/AI_OUTPUT_CONTRACT.md), [AUTHORIZATION_MATRIX.md](docs/contracts/AUTHORIZATION_MATRIX.md), [ERROR_RESPONSE_CONTRACT.md](docs/contracts/ERROR_RESPONSE_CONTRACT.md), [FILE_UPLOAD_CONTRACT.md](docs/contracts/FILE_UPLOAD_CONTRACT.md)

---

## Local Setup (Windows PowerShell)

> **Note:** PowerShell blocks `npm.ps1` by default on this environment. Use `npm.cmd` (or `cmd /c npm ...`).

### 1. Environment Variables
Copy the example files and fill in your local values (never commit `.env`):
- `backend/.env.example` → `backend/.env` (`MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, `CORS_ORIGIN`)
- `frontend/.env.example` → `frontend/.env` (`VITE_API_BASE_URL=http://localhost:5000/api/v1`)

### 2. Backend
```powershell
cd backend
npm.cmd install
npm.cmd test
npm.cmd run dev
```

### 3. Frontend
```powershell
cd frontend
npm.cmd install
npm.cmd test
npm.cmd run build
npm.cmd run dev
```

---

## Key Features Implemented

- **Authentication & RBAC:** Stateless Bearer JWT with `tokenVersion` revocation (`/logout`, `/password`), `student` / `recruiter` / `admin` role guards, and account status checks.
- **Student Workflow:** Profile management, PDF-only resume upload (≤ 5 MB, `%PDF-` magic-byte check, `pdf-parse` extraction), grounded AI resume analysis, deterministic job eligibility + AI match scoring, skill-gap analysis, and application tracking/withdrawal.
- **Recruiter Workflow:** Company profile, job creation/editing with separated hard eligibility filters vs. preferred skills, applicant review, and enforced application status transitions.
- **Placement Administrator Workflow:** Platform overview, user status toggling & job moderation with append-only `AuditLog`, placement analytics, and in-app notifications.
