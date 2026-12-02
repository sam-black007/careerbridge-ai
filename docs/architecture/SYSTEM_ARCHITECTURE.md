# System Architecture — CareerBridge AI

**Version:** 1.0 (Phase 1: Architecture Discovery & Contract Freeze)  
**Style:** Modular Monolith (Monorepo)  
**Target Environment:** Windows 11 / Node.js `v26.14.0` / npm `11.21.3` (via `npm.cmd`)

---

## 1. Architectural Overview

CareerBridge AI is a campus placement and career-matching platform connecting **Students**, **Recruiters**, and **Placement Administrators**. For the MVP, the system is designed as a **Modular Monolith** organized within a three-part monorepo:

- `frontend/` — Single-Page Application (React, Vite, Tailwind CSS, React Router, Axios)
- `backend/` — REST API & Business Logic (Node.js, Express.js, JWT, bcrypt, Mongoose, Multer, PDF text extraction, Gemini API client)
- `shared/` — Frozen cross-boundary contracts (API route constants, role enums, DTO shapes, validation schemas, error codes)

> **MVP Constraint:** No microservices, Kubernetes, Redis, or Docker are used in the MVP. All domain modules run inside a single Express.js backend process backed by MongoDB Atlas and the Google Gemini API.

---

## 2. Monorepo Layout & Agent Ownership Alignment

Directory boundaries are aligned with [AGENT_OWNERSHIP.md](../orchestration/AGENT_OWNERSHIP.md) so specialist agents can work concurrently without write conflicts:

```text
projedct/
├── AGENTS.md                         # Global engineering, security, AI, and coordination rules
├── GEMINI.md                         # Workspace pointer
├── shared/                           # [Owner: Integration Engineer]
│   ├── contracts/                    # Frozen API routes, DTOs, error codes, enums
│   └── validators/                   # Shared validation constants (file limits, enums)
├── frontend/                         # [Owner: Frontend Engineer]
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── src/
│       ├── api/                      # Axios client + typed endpoint wrappers
│       ├── components/               # Reusable UI components
│       ├── context/                  # AuthContext, NotificationContext
│       ├── pages/                    # Role-based pages (student, recruiter, admin, auth)
│       ├── routes/                   # React Router + ProtectedRoute (RBAC)
│       └── utils/
├── backend/                          # [Owner: Backend Engineer, except services/ai/**]
│   ├── package.json
│   ├── .env.example                  # Placeholder env vars only (never commit .env)
│   └── src/
│       ├── config/                   # Env loader, MongoDB Atlas connection, CORS
│       ├── middleware/               # JWT auth, RBAC, Multer upload, Zod/Joi/custom validation, error handler
│       ├── models/                   # Mongoose schemas (User, StudentProfile, Job, Application, Notification)
│       ├── routes/                   # Express routers (/api/v1/*)
│       ├── controllers/              # HTTP request/response orchestration
│       ├── services/
│       │   ├── auth.service.js
│       │   ├── student.service.js
│       │   ├── job.service.js
│       │   ├── application.service.js
│       │   ├── eligibility.service.js # Deterministic hard-filter engine
│       │   ├── admin.service.js
│       │   ├── notification.service.js
│       │   ├── pdf.service.js         # PDF text extraction
│       │   └── ai/                    # [Exclusive Owner: AI Engineer]
│       │       ├── interfaces.js      # Typed JSDoc/contract interfaces
│       │       ├── geminiClient.js    # Server-side Gemini SDK wrapper + timeouts/retries
│       │       ├── resumeParser.js    # Grounded resume extraction + schema validation
│       │       ├── jobMatcher.js      # Soft ranking/similarity scoring (no protected attrs)
│       │       └── schemas.js         # Strict JSON output validators
│       └── utils/
└── docs/                             # [Owner: Documentation Engineer / Phase 1 Researchers]
    ├── architecture/
    ├── api/
    └── orchestration/
```

---

## 3. System Boundaries & Data Flow

### 3.1 High-Level Component Diagram

```mermaid
flowchart LR
    subgraph Client["Frontend (React + Vite + Tailwind)"]
        UI["Role Views\n(Student / Recruiter / Admin)"]
        AX["Axios Client\n(JWT Interceptor)"]
    end

    subgraph Server["Backend Modular Monolith (Express.js)"]
        MW["Middleware\n(Auth JWT, RBAC, Multer, Validation)"]
        CTRL["Controllers & Domain Services\n(Auth, Student, Job, App, Admin, Notif)"]
        ELIG["Deterministic Eligibility Engine\n(Degree, CGPA, Skills, Work Auth)"]
        PDF["PDF Text Extractor"]
        AI["AI Abstraction Layer\n(backend/src/services/ai/**)"]
    end

    subgraph External["External Services"]
        DB[("MongoDB Atlas\n(Mongoose ODM)")]
        GEM["Google Gemini API\n(Server-Side Only)"]
    end

    UI --> AX
    AX -->|"HTTPS / JSON + Bearer JWT\n(/api/v1/*)"| MW
    MW --> CTRL
    CTRL --> ELIG
    CTRL --> PDF
    CTRL -->|"Typed Interface\n(Text / Sanitized Profile)"| AI
    CTRL --> DB
    AI -->|"Schema-Validated JSON"| CTRL
    AI -->|"HTTPS + Server API Key"| GEM
```

### 3.2 Strict Boundary Rules

1. **Frontend <-> Backend:**
   - Communicates exclusively over REST (`/api/v1/*`) using Axios with a centralized request/response interceptor.
   - Frontend never holds Gemini API keys, MongoDB URIs, or business-critical eligibility rules (client-side checks are UX-only; backend is authoritative).
2. **Backend Domain <-> AI Abstraction Layer (`backend/src/services/ai/**`):**
   - Controllers and domain services interact with AI only through typed interfaces (`resumeParser.analyze(text)`, `jobMatcher.score(sanitizedProfile, jobCriteria)`).
   - Every Gemini response is parsed and schema-validated inside `services/ai/` before returning to callers.
   - Protected attributes (age, gender, race, religion, nationality, marital status, etc.) are stripped **before** data enters the AI boundary.
3. **Backend <-> MongoDB Atlas:**
   - All persistence goes through Mongoose models in `backend/src/models/`.
   - Sensitive fields (`passwordHash`) are excluded by default (`select: false` / DTO projection).

### 3.3 Core End-to-End Data Flows

1. **Resume Upload & AI Parsing Flow:**
   - Student uploads PDF (`multipart/form-data`, max 5 MB) -> Multer validates MIME type & magic bytes/size in memory -> `pdf.service.js` extracts raw text -> `resumeParser.analyze(text)` calls Gemini with strict grounding prompt -> response validated against JSON schema (missing fields stay `null`, never fabricated) -> `StudentProfile` updated in MongoDB -> structured DTO returned.
   - *Graceful Degradation:* If Gemini is unavailable or rate-limited, the extracted raw text and manual profile fields remain saved, and the API returns an explicit `AI_UNAVAILABLE` warning state without failing the profile or non-AI workflows.
2. **Job Matching & Application Flow:**
   - **Step 1 (Deterministic Eligibility):** `eligibility.service.js` evaluates hard requirements (minimum CGPA/degree, mandatory skills, graduation year, work authorization/location) and outputs `isEligible: boolean` + `failedCriteria: string[]`.
   - **Step 2 (AI Soft Ranking):** Only sanitized, non-protected profile data (skills, projects, experience summary, education degree/major) and job description are passed to `jobMatcher.score(...)` for a `0–100` relevance score + grounded explanation.
   - **Step 3 (Persistence & Notification):** Application stores both the deterministic eligibility result and optional AI score separately, then triggers an in-app notification for the recruiter/student.

---

## 4. Application Modules

| Module | Primary Role(s) | Core Responsibilities |
|---|---|---|
| **Auth & Identity** | All | Registration, login, `bcrypt` password hashing, JWT issuance/verification, role-based access control (`student`, `recruiter`, `admin`), `/auth/me` session hydration. |
| **Student** | `student` | Profile management (academic details, skills, links), PDF resume upload & parsing trigger, viewing eligible/recommended jobs, applying to jobs, tracking application status. |
| **Recruiter** | `recruiter` | Company profile, creating/updating/closing job postings with explicit hard eligibility criteria, viewing applicants with separated eligibility status & AI match score, updating application pipeline (`applied`, `shortlisted`, `interview`, `offered`, `rejected`). |
| **Placement Administrator** | `admin` | Approving/verifying recruiters and job postings, overseeing campus placement drives, viewing aggregate placement analytics/metrics, managing user status (activate/deactivate). |
| **AI Services** | Internal (`services/ai/**`) | Server-side Gemini client, grounded resume extraction, job-candidate soft scoring, strict output schema validation, rate-limit/timeout handling, bias-free prompt sanitization. |
| **Notifications** | All | In-app notification persistence (MongoDB), unread count & list retrieval, mark-as-read, event hooks triggered by application status changes, job approvals, and resume parse completion. |

---

## 5. Key Architectural Decisions (ADRs)

### ADR-01: Modular Monolith over Microservices
- **Decision:** Build a single Express.js backend organized by domain modules (`auth`, `student`, `job`, `application`, `admin`, `notification`, `ai`) rather than separate microservices, Redis queues, or Docker/Kubernetes orchestration.
- **Rationale:** Minimizes operational overhead for MVP, keeps local Windows development fast, enables atomic transactions/consistent Mongoose models, and allows clean extraction of `services/ai/` later if scaling requires it.

### ADR-02: Stateless JWT Authentication + RBAC
- **Decision:** Use short-lived stateless JWTs (`Authorization: Bearer <token>`) signed with `JWT_SECRET` and passwords hashed with `bcrypt` (cost factor >= 10).
- **Rationale:** Eliminates the need for Redis session storage in MVP while cleanly enforcing `student`, `recruiter`, and `admin` route guards via Express middleware.

### ADR-03: Strict Server-Side AI Abstraction Boundary
- **Decision:** Isolate all Gemini API calls inside `backend/src/services/ai/**` behind typed interfaces and schema validators.
- **Rationale:** Enforces `AGENTS.md` security and AI reliability rules: no API keys on the frontend, mandatory schema validation of LLM outputs, strict grounding (no fabricated qualifications), and graceful degradation when Gemini fails or rate-limits.

### ADR-04: In-Memory PDF Upload & Text Extraction
- **Decision:** Accept PDFs via `multer` using `memoryStorage` (capped at 5 MB, `application/pdf` only), extract text in-process, and store structured profile fields + extracted text in MongoDB without storing raw binary blobs in Atlas.
- **Rationale:** Avoids local disk cleanup races on Windows, keeps MongoDB Atlas free/shared-tier storage lean, and prevents path-traversal vulnerabilities.

### ADR-05: Deterministic Eligibility vs. AI Ranking Separation
- **Decision:** Hard eligibility filters (degree, CGPA threshold, required skills, location/work authorization) are evaluated deterministically in `eligibility.service.js`. Gemini is used only for soft semantic ranking and explanation, with all protected personal attributes stripped from prompts.
- **Rationale:** Guarantees auditable, reproducible, and legally/ethically compliant screening—AI never overrides mandatory eligibility or ranks on protected characteristics.

### ADR-06: Contract-First Shared Layer (`shared/`)
- **Decision:** Freeze API routes, DTO shapes, role enums, and error codes in `shared/` before parallel frontend/backend/AI implementation.
- **Rationale:** Prevents integration drift across concurrent subagents.

---

## 6. Technical Risks & Mitigations

| Risk | Impact | Likelihood | Mitigation |
|---|---|---|---|
| **Gemini API Latency, Rate Limits, or Outages** | Resume parsing or ranking stalls or fails | High | Enforce strict request timeouts (e.g., 15s), bounded exponential backoff for transient 429/5xx errors, and graceful degradation returning explicit `AI_UNAVAILABLE` status so non-AI flows (manual profile edit, deterministic eligibility, applications) continue working. |
| **Malformed or Hallucinated Gemini Output** | Invalid data persisted to MongoDB or fabricated skills | Medium | Use structured JSON output mode + strict runtime schema validation in `services/ai/schemas.js`; reject/retry malformed responses; instruct prompt to return `null`/empty arrays for missing fields; never invent qualifications. |
| **PDF Parsing Edge Cases** | Scanned/image-only PDFs, encrypted PDFs, or multi-column layouts yield empty or garbled text | High | Validate extracted text length/readability; if empty/scanned, return a clear `PDF_TEXT_UNREADABLE` error prompting the student to upload a text-based PDF or fill fields manually. |
| **Windows PowerShell `npm.ps1` Execution Policy** | `npm` commands fail in PowerShell | High | Always invoke `npm.cmd` (or `cmd /c npm ...`) in scripts, docs, and agent commands rather than altering global execution policies. |
| **MongoDB Atlas Connectivity & Cold Starts** | Backend fails to start or drops connections | Medium | Use Mongoose connection pooling with retry/backoff, explicit startup health check, clear `.env.example` documentation (IP allowlist / SRV URI), and separate test/local DB URIs from production. |
| **Security & Input Validation Gaps** | Unauthorized access, oversized uploads, or secret leaks | Medium | Centralize input validation middleware, enforce RBAC on every non-public route, cap Multer file size/MIME, configure strict CORS, and never log `.env` secrets or raw tokens. |

---

## 7. MVP Non-Goals (Deferred)

- Real-time WebSocket/SSE push notifications (MVP uses REST polling / fetch-on-navigation).
- Distributed job queues (BullMQ/Redis) or microservice split.
- Cloud object storage (S3/GCS) for raw PDF archiving.
- Automated OCR (Tesseract/Vision) for scanned image-only PDFs.
