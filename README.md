# CareerBridge AI

> **AI-powered campus placement management and career intelligence platform** built with the MERN stack and server-side Google Gemini (`@google/genai`), designed with a Carbon Noir editorial interface, strict deterministic eligibility gates, and schema-validated AI workflows.

[![Frontend](https://img.shields.io/badge/Frontend-React%2018%20%2B%20Vite%208-8275FF?style=flat-square)](https://careerbridge-ai-omega.vercel.app/)
[![Backend](https://img.shields.io/badge/Backend-Express%20%2B%20MongoDB-34D399?style=flat-square)](https://careerbridge-backend-0mun.onrender.com)
[![AI](https://img.shields.io/badge/AI-Google%20Gemini%203.5%20Flash%20Lite-FF792F?style=flat-square)](docs/contracts/AI_OUTPUT_CONTRACT.md)
[![Security](https://img.shields.io/badge/npm%20audit-0%20vulnerabilities-34D399?style=flat-square)](docs/security/DEPENDENCY_REMEDIATION_REPORT.md)

---

## Live Deployments & Links

| Surface | URL | Notes |
| --- | --- | --- |
| **Live Web App (Vercel)** | https://careerbridge-ai-omega.vercel.app/ | React 18 + Vite SPA (`frontend/vercel.json`) |
| **Backend API (Render)** | https://careerbridge-backend-0mun.onrender.com | Live Express API (`backend/`) connected to MongoDB Atlas & Gemini |
| **GitHub Repository** | https://github.com/sam-black007/careerbridge-ai | `main` branch |

### Prototype Demo Accounts (Password: `DemoPass123!`)

| Role | Name / Company | Email | Focus |
| --- | --- | --- | --- |
| **Student 1** | Ananya Sharma (`B.Tech CSE`, 8.6 CGPA) | `student.demo@careerbridge.test` | Full-Stack, AI/ML, Cloud |
| **Student 2** | Arjun Patel (`B.Tech MECH`, 8.2 CGPA) | `student2.demo@careerbridge.test` | Robotics, UAV, CAD/CAE (`SolidWorks`, `Fusion 360`, `ROS2`) |
| **Company 1** | Autodesk (`Meenakshi Sundaram`) | `university@autodesk.demo` | CAD Software & Design Engineering |
| **Company 2** | ideaForge Technology (`Anirudh Deshmukh`) | `talent@ideaforge.demo` | UAV & Aerospace Robotics |
| **Placement Admin** | Dr. Meera Iyer (Placement Head) | `admin.demo@careerbridge.test` | Platform Oversight, Moderation & Analytics |

*(Seeded with **37 companies** and **57 open roles** spanning **all academic domains** — Engineering (`CSE`, `AI/ML`, `ECE`, `EEE`, `MECH`, `AERO`, `CIVIL`), Robotics/UAV/CAD, Biotech & Life Sciences, Design & UX, Commerce & Finance, Management/MBA, Arts & Media, and Law & Policy — combining curated profiles in `seedDemoData.js` and live public job imports via `syncRealJobs.js`.)*

---

## Visual Walkthrough (Carbon Noir UI)

### Authentication & Isometric Pipeline Figure
![CareerBridge AI Login Split-Screen](docs/ui-ux/frontend-audit-evidence/01-login-1440x900.png)

### Student Workspace — Readiness, Match Scores & Pipeline
![Student Dashboard](docs/ui-ux/frontend-audit-evidence/02-student-dashboard-1440x900.png)

### Recruiter Workspace — Hiring Funnel & Job Analytics
![Recruiter Dashboard](docs/ui-ux/frontend-audit-evidence/07-recruiter-dashboard-1440x900.png)

### Placement Admin Workspace — Platform Overview & Analytics
![Admin Dashboard](docs/ui-ux/frontend-audit-evidence/10-admin-dashboard-1440x900.png)
![Admin Analytics](docs/ui-ux/frontend-audit-evidence/11-admin-analytics-1440x900.png)

---

## Key Features & Engineering Guarantees

- **Authentication, RBAC & Session Security:**
  - Stateless `HS256`-pinned Bearer JWT with `tokenVersion` revocation (`/logout`, `/password`), `student` / `recruiter` / `admin` role guards, and account status checks (`active`, `suspended`, `deactivated`).
  - `helmet()`, strict `CORS_ORIGIN`, per-route & global `/api/v1` rate limiting (`express-rate-limit`), and `$`/`.` NoSQL operator key sanitization.
- **Two-Layer Deterministic + AI Matching:**
  - **Layer 1 (Deterministic Eligibility Gate):** Hard filters (`minCgpa`, `allowedBranches`, `allowedDegrees`, `graduationYears`, `maxBacklogs`, `requiredSkills`) evaluated deterministically before AI ranking.
  - **Layer 2 (Grounded Gemini Ranking & Skill Gap):** Server-side `@google/genai` (`gemini-3.5-flash-lite`) with Zod schema validation, protected-attribute stripping, and graceful `503 AI_UNAVAILABLE` / `scoringStatus: 'ai_unavailable'` degradation.
- **Student Workflow:**
  - Academic profile management, PDF-only resume upload (≤ 5 MB, `%PDF-` magic-byte check, `pdf-parse` text extraction), grounded AI resume analysis, eligible job discovery, skill-gap radar, and application tracking/withdrawal.
- **Recruiter Workflow:**
  - Company profile management, job creation/editing with hard eligibility criteria, applicant drawer with live AI match refresh, and enforced status transition matrix (`applied → shortlisted → interview → offered / rejected`).
- **Placement Administrator Workflow:**
  - Platform KPI overview, user status management & job moderation backed by an append-only `AuditLog`, cumulative placement funnel analytics, and in-app notifications.

---

## Architecture & Frozen Contracts

- **System Architecture:** [docs/architecture/SYSTEM_ARCHITECTURE.md](docs/architecture/SYSTEM_ARCHITECTURE.md)
- **Frozen Contracts:**
  - [API Contract](docs/contracts/API_CONTRACT.md)
  - [Database Schema](docs/contracts/DATABASE_SCHEMA.md)
  - [AI Output Contract](docs/contracts/AI_OUTPUT_CONTRACT.md)
  - [Authorization Matrix](docs/contracts/AUTHORIZATION_MATRIX.md)
  - [Error Response Contract](docs/contracts/ERROR_RESPONSE_CONTRACT.md)
  - [File Upload Contract](docs/contracts/FILE_UPLOAD_CONTRACT.md)
  - [Environment Variables](docs/contracts/ENVIRONMENT_VARIABLES.md)

---

## Local Setup (Windows PowerShell)

> **Note:** On Windows PowerShell where `npm.ps1` is blocked by execution policy, use `npm.cmd` (or `cmd /c npm ...`).

### 1. Environment Variables
Copy the example templates and fill in your local values (never commit `.env`):
- `backend/.env.example` → `backend/.env` (`MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.5-flash-lite`, `CORS_ORIGIN=http://localhost:5173`)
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

## Verification Status

| Check | Result |
| --- | --- |
| **Backend Tests (`vitest run`)** | **11/11 files, 46/46 tests passed** |
| **Frontend Tests (`vitest run`)** | **2/2 files, 15/15 tests passed** |
| **Frontend Production Build (`vite build`)** | **PASS** (1686 modules) |
| **Dependency Security (`npm audit`)** | **0 vulnerabilities** (`backend/` & `frontend/`) |
| **Live Integrations** | MongoDB Atlas CRUD (`careerbridge_dev`) & Gemini (`gemini-3.5-flash-lite`) verified locally |
