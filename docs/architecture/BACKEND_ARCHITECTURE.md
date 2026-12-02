# CareerBridge AI — Backend Architecture & API Contract

**Status:** Frozen (Phase 1: Architecture Discovery & Contract Freeze)  
**Owner:** Agent B — Backend Architect  
**Runtime & Stack:** Node.js `v26.14.0` (ESM), Express.js, MongoDB + Mongoose, JWT + bcrypt, Zod, Multer, Vitest + Supertest  
**API Base Path:** `/api/v1`

---

## 1. Module & Folder Structure

The backend resides in `backend/` and uses ES Modules (`"type": "module"` in `backend/package.json`). File ownership strictly follows `docs/orchestration/AGENT_OWNERSHIP.md`.

```text
backend/
├── package.json
├── .env.example
├── vitest.config.js
├── src/
│   ├── server.js                      # Process bootstrap, DB connect, graceful shutdown
│   ├── app.js                         # Express app assembly (security headers, CORS, JSON, routes, errorHandler)
│   ├── config/
│   │   ├── env.js                     # Zod-validated environment variables (fails fast on missing secrets)
│   │   ├── db.js                      # Mongoose connection & lifecycle hooks
│   │   └── constants.js               # Roles, application states, pagination defaults, upload limits
│   ├── routes/
│   │   ├── index.js                   # Mounts /api/v1 sub-routers + /health
│   │   ├── auth.routes.js
│   │   ├── student.routes.js
│   │   ├── recruiter.routes.js
│   │   ├── job.routes.js
│   │   ├── application.routes.js
│   │   ├── ai.routes.js
│   │   ├── admin.routes.js
│   │   └── notification.routes.js
│   ├── middleware/
│   │   ├── authenticate.js            # JWT verification, active-user & tokenVersion checks
│   │   ├── authorize.js               # RBAC role guard: authorize(...roles)
│   │   ├── validate.js                # Zod request validation (body, query, params)
│   │   ├── upload.js                  # Multer resume upload middleware (MIME, size, filename sanitization)
│   │   ├── rateLimiter.js             # Route-level rate limiting (auth, AI endpoints)
│   │   ├── requestId.js               # Attaches req.id for tracing & structured error responses
│   │   └── errorHandler.js            # Centralized error normalization & safe response serializer
│   ├── validators/
│   │   ├── common.validator.js        # ObjectId, pagination query, sort helpers
│   │   ├── auth.validator.js
│   │   ├── student.validator.js
│   │   ├── recruiter.validator.js
│   │   ├── job.validator.js
│   │   ├── application.validator.js
│   │   ├── ai.validator.js
│   │   ├── admin.validator.js
│   │   └── notification.validator.js
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── student.controller.js
│   │   ├── recruiter.controller.js
│   │   ├── job.controller.js
│   │   ├── application.controller.js
│   │   ├── ai.controller.js
│   │   ├── admin.controller.js
│   │   └── notification.controller.js
│   ├── services/
│   │   ├── auth.service.js
│   │   ├── student.service.js
│   │   ├── recruiter.service.js
│   │   ├── job.service.js
│   │   ├── application.service.js
│   │   ├── aiOrchestration.service.js # Backend-owned bridge calling services/ai/* interfaces
│   │   ├── admin.service.js
│   │   ├── notification.service.js
│   │   └── ai/                        # EXCLUSIVE WRITE SCOPE: AI Engineer
│   │       ├── interfaces.js          # Frozen AI service contracts, DTO schemas, AI error types
│   │       ├── geminiClient.js
│   │       ├── resumeParser.service.js
│   │       ├── jobMatcher.service.js
│   │       ├── skillGap.service.js
│   │       └── validators.js          # Zod output validators for Gemini responses
│   ├── models/                        # Mongoose schemas & indexes
│   │   ├── User.model.js
│   │   ├── StudentProfile.model.js
│   │   ├── RecruiterProfile.model.js
│   │   ├── Resume.model.js
│   │   ├── ResumeAnalysis.model.js
│   │   ├── Job.model.js
│   │   ├── Application.model.js
│   │   └── Notification.model.js
│   └── utils/
│       ├── errors.js                  # AppError hierarchy & error codes
│       ├── response.js                # sendSuccess(), sendPaginated() helpers
│       ├── pagination.js              # parsePagination(), buildPaginationMeta()
│       ├── jwt.js                     # signAccessToken(), verifyAccessToken()
│       ├── password.js                # bcrypt hash/compare helpers
│       └── resumeTextExtractor.js     # PDF/DOCX text extraction utility
└── tests/
    ├── setup.js                       # Test DB / app setup helpers
    ├── integration/                   # Supertest route & RBAC tests
    └── ai/                            # EXCLUSIVE WRITE SCOPE: AI Engineer
```

---

## 2. Layered Architecture & Service Boundaries

### 2.1 Request Lifecycle

```text
HTTP Request
  │
  ▼
[requestId] ─► [express.json / cors / helmet] ─► [Route]
  │
  ├─► [authenticate] (if protected)
  ├─► [authorize(...roles)] (if RBAC-restricted)
  ├─► [upload] (if multipart/form-data)
  ├─► [validate(zodSchema)]
  │
  ▼
[Controller]        # Thin HTTP adapter: extracts req.user, validated body/query/params; calls Service; formats HTTP response
  │
  ▼
[Domain Service]    # Business rules, ownership checks, state transitions, Mongoose queries, NotificationService triggers
  │
  ├─► [Mongoose Models]               # Data persistence & schema constraints
  ├─► [NotificationService]           # Side-effect notifications (application status, new applicant, etc.)
  └─► [aiOrchestration.service.js]    # Loads DB entities, strips protected attributes, invokes AI Engineer interface
        │
        ▼
      [services/ai/interfaces.js]     # EXCLUSIVE AI ENGINEER BOUNDARY
```

### 2.2 Layer Responsibilities

| Layer | Allowed Responsibilities | Forbidden Responsibilities |
|---|---|---|
| **Routes** | Bind URL paths, HTTP methods, and middleware chain (`authenticate`, `authorize`, `rateLimiter`, `upload`, `validate`) to controller methods. | Business logic, DB queries, direct `res.json()` responses. |
| **Middleware** | Cross-cutting concerns: JWT verification, RBAC role checks, Zod input validation, file upload filtering, error normalization. | Domain state transitions, multi-model business workflows. |
| **Controllers** | Read `req.user`, `req.validated` (`body`, `query`, `params`), `req.file`; invoke a single Domain Service method; return `sendSuccess` / `sendPaginated`. | Direct Mongoose queries, raw Gemini calls, business rule branching. |
| **Domain Services** | Enforce ownership rules, state-machine transitions, transactions/atomicity, pagination queries, and cross-service orchestration. | Reading/writing `req` or `res` objects; directly importing `@google/genai` or prompt templates. |
| **AI Services (`services/ai/`)** | Prompt construction, Gemini API calls, strict Zod validation of AI output, deterministic eligibility vs. soft ranking separation. | Direct HTTP handling, mutating Mongoose models directly, reading `.env` outside `config/env.js` or injected config. |

### 2.3 Controller -> Service -> AI Service Interface Boundary

Per `docs/orchestration/AGENT_OWNERSHIP.md`, **Backend Engineer** must never edit `backend/src/services/ai/**`, and **AI Engineer** must never edit controllers/routes. The boundary is governed by `backend/src/services/ai/interfaces.js`:

1. **`aiOrchestration.service.js`** (Backend-owned) fetches the required Mongoose documents (`Resume`, `StudentProfile`, `Job`), **strips protected personal characteristics** (age, gender, race, religion, nationality, marital status, photo, etc. per `AGENTS.md` §4), and passes plain sanitized DTOs to the AI service.
2. **AI Service Interface** (`backend/src/services/ai/interfaces.js`, AI Engineer-owned) exposes three primary async contracts:
   - `resumeParser.analyze({ resumeText, targetRole })` -> returns validated `ResumeAnalysisDTO` (extracted skills, education, experience summary, strengths, improvement areas, grounded strictly in `resumeText` with `null` for missing fields).
   - `jobMatcher.evaluate({ studentProfile, resumeAnalysis, job })` -> returns validated `JobMatchDTO` with **separate** mandatory eligibility (`eligible: boolean`, `eligibilityChecks: [...]`) and soft ranking (`matchScore: 0..100`, `matchedSkills`, `missingSkills`, `rationale`).
   - `skillGap.analyze({ currentSkills, targetRole, targetJob })` -> returns validated `SkillGapDTO` (`missingRequiredSkills`, `missingPreferredSkills`, `learningRecommendations`).
3. **Explicit AI Error Mapping:**
   - AI services throw typed errors defined in `services/ai/interfaces.js`: `AIUnavailableError` (`503`), `AIRateLimitError` (`429`), `AIValidationError` (`502` / `500`), `AIInputError` (`400`).
   - **Graceful Degradation:** Non-AI endpoints (profile updates, resume upload, job creation, job application) **must never fail** if the AI service is down. For example, `POST /api/v1/students/resume` persists the resume and extracted text first; if optional auto-analysis is requested and AI is unavailable, the resume upload still succeeds with `analysisStatus: "pending"` or `"failed"`.

---

## 3. Authentication, RBAC & Ownership Model

### 3.1 Roles

| Role | Description | Self-Registration |
|---|---|---|
| `student` | Builds profile, uploads resumes, runs AI resume/skill-gap/match tools, applies to jobs, tracks applications. | Yes |
| `recruiter` | Manages company profile, posts/updates/closes jobs, reviews applicants, updates application statuses. | Yes |
| `admin` | Platform oversight: user status management, job moderation, application monitoring, placement analytics. | **No** (seeded or promoted by existing admin) |

### 3.2 JWT & Logout Strategy

- **Token Format:** Signed JWT (`HS256`) passed via `Authorization: Bearer <token>`.
- **Claims:** `{ sub: userId, role: user.role, tokenVersion: user.tokenVersion, iat, exp }`.
- **Expiration:** Configurable via `JWT_EXPIRES_IN` (default `7d` for MVP; `15m`–`1d` recommended for production).
- **Password Hashing:** `bcrypt` with cost factor `12` (`SALT_ROUNDS = 12`). `passwordHash` has `select: false` on the Mongoose schema and is never returned in any API response.
- **Stateful Revocation via `tokenVersion`:**
  - `User` stores `tokenVersion: { type: Number, default: 0 }`.
  - `authenticate` middleware verifies the JWT, fetches `{ _id, email, role, isActive, tokenVersion }` from `User`, rejects inactive accounts (`403 ACCOUNT_SUSPENDED`), and rejects tokens where `payload.tokenVersion !== user.tokenVersion` (`401 TOKEN_REVOKED`).
  - `POST /api/v1/auth/logout` and `PATCH /api/v1/auth/password` atomically increment `user.tokenVersion` (`$inc: { tokenVersion: 1 }`), immediately invalidating all previously issued tokens without requiring a separate Redis blocklist.

### 3.3 Middleware Guards

- **`authenticate`**: Requires valid Bearer JWT; attaches `req.user = { id, email, role, tokenVersion }`. Returns `401 UNAUTHORIZED` if missing/invalid/expired/revoked.
- **`authorize(...allowedRoles)`**: Must run after `authenticate`. Returns `403 FORBIDDEN` if `!allowedRoles.includes(req.user.role)`.
- **Ownership Checks (Resource-Level Authorization):**
  - Enforced in Domain Services (or dedicated ownership middleware) using `req.user.id` and `req.user.role`.
  - Never trust client-supplied `userId`, `studentId`, or `recruiterId` in `req.body` for ownership.
  - Rules:
    - **Student resources** (`StudentProfile`, `Resume`, `ResumeAnalysis`): only owning `student` (or `admin` read-only). Recruiters may view a student's profile/resume **only** if that student has applied to a job owned by that recruiter.
    - **Recruiter resources** (`RecruiterProfile`, `Job`): only owning `recruiter` may create/update/close; `admin` may moderate/close.
    - **Applications**: `student` may view/withdraw own applications; owning `recruiter` (via `job.recruiterId === req.user.id`) may view and transition status; `admin` has read access.
    - **Notifications**: only `notification.userId === req.user.id` may read or mark as read.

---

## 4. Complete `/api/v1` REST API Specification

### 4.1 System & Health

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/v1/health` | Public | Returns service health, uptime, and MongoDB connection state (`connected` / `disconnected`). |

---

### 4.2 Authentication (`/api/v1/auth`)

| Method | Path | Auth / Role | Request Body / Params | Success Response |
|---|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public (Rate-limited) | `{ email, password, fullName, role: "student" \| "recruiter" }` | `201`: `{ user, token }` |
| `POST` | `/api/v1/auth/login` | Public (Rate-limited) | `{ email, password }` | `200`: `{ user, token }` |
| `POST` | `/api/v1/auth/logout` | Authenticated | — | `200`: `{ message: "Logged out successfully" }` (increments `tokenVersion`) |
| `GET` | `/api/v1/auth/me` | Authenticated | — | `200`: `{ user, profile }` (includes StudentProfile or RecruiterProfile if applicable) |
| `PATCH` | `/api/v1/auth/password` | Authenticated | `{ currentPassword, newPassword }` | `200`: `{ message: "Password updated", token }` (rotates `tokenVersion` & issues fresh token) |

> **Security Note:** `register` explicitly rejects `role: "admin"` with `400 VALIDATION_ERROR`. `login` returns a generic `401 INVALID_CREDENTIALS` for both unknown email and wrong password to prevent account enumeration.

---

### 4.3 Students (`/api/v1/students`)

| Method | Path | Auth / Role | Request / Query / Body | Success Response |
|---|---|---|---|---|
| `GET` | `/api/v1/students/profile` | `student` | — | `200`: `{ profile }` |
| `PUT` | `/api/v1/students/profile` | `student` | `{ headline, bio, university, degree, major, graduationYear, gpa, skills, preferredRoles, preferredLocations, workAuthorization, portfolioLinks }` | `200`: `{ profile }` |
| `POST` | `/api/v1/students/resume` | `student` | `multipart/form-data`: `file` (PDF/DOCX, max 5MB), optional `title`, `setAsActive` (boolean) | `201`: `{ resume }` (extracts text, stores metadata, marks active if requested) |
| `GET` | `/api/v1/students/resumes` | `student` | Query: `page`, `limit` | `200` Paginated: `{ data: Resume[], pagination }` |
| `GET` | `/api/v1/students/resumes/:resumeId` | `student`, `recruiter`*, `admin` | Params: `resumeId` | `200`: `{ resume }` (*recruiter only if student applied to recruiter's job) |
| `DELETE` | `/api/v1/students/resumes/:resumeId` | `student` | Params: `resumeId` | `200`: `{ message: "Resume deleted" }` |
| `GET` | `/api/v1/students/:studentId` | `recruiter`*, `admin` | Params: `studentId` | `200`: `{ student, profile }` (*recruiter only if student applied to recruiter's job) |

---

### 4.4 Recruiters (`/api/v1/recruiters`)

| Method | Path | Auth / Role | Request Body | Success Response |
|---|---|---|---|---|
| `GET` | `/api/v1/recruiters/profile` | `recruiter` | — | `200`: `{ profile }` |
| `PUT` | `/api/v1/recruiters/profile` | `recruiter` | `{ companyName, companyWebsite, industry, companySize, headquarters, description, contactEmail, contactPhone }` | `200`: `{ profile }` |

---

### 4.5 Jobs (`/api/v1/jobs`)

| Method | Path | Auth / Role | Request / Query / Body | Success Response |
|---|---|---|---|---|
| `POST` | `/api/v1/jobs` | `recruiter` | `{ title, description, jobType, workMode, location, salaryMin, salaryMax, currency, requiredSkills, preferredSkills, requiredDegree, minExperienceYears, workAuthorizationRequired, applicationDeadline }` | `201`: `{ job }` |
| `GET` | `/api/v1/jobs` | Public / Optional Auth | Query: `page`, `limit`, `search`, `jobType`, `workMode`, `location`, `skills` (comma-separated), `minSalary`, `maxSalary`, `status` (defaults to `open` for public/students), `recruiterId`, `sortBy` (`createdAt`, `salaryMax`), `sortOrder` (`asc`, `desc`) | `200` Paginated: `{ data: Job[], pagination }` |
| `GET` | `/api/v1/jobs/:jobId` | Public / Optional Auth | Params: `jobId` | `200`: `{ job }` |
| `PUT` | `/api/v1/jobs/:jobId` | `recruiter` (owner), `admin` | Same fields as `POST /jobs` (partial or full update) | `200`: `{ job }` |
| `PATCH` | `/api/v1/jobs/:jobId/status` | `recruiter` (owner), `admin` | `{ status: "open" \| "paused" \| "closed" }` | `200`: `{ job }` |
| `DELETE` | `/api/v1/jobs/:jobId` | `recruiter` (owner), `admin` | Params: `jobId` | `200`: `{ message: "Job deactivated", job }` (soft-closes job to preserve application history) |

---

### 4.6 Applications (`/api/v1/applications`)

#### Valid Application State Machine

```text
submitted ──► under_review ──► shortlisted ──► interview_scheduled ──► offered ──► hired
    │              │                │                   │                │
    ├──► rejected  ├──► rejected    ├──► rejected       ├──► rejected    ├──► rejected
    └──► withdrawn └──► withdrawn   └──► withdrawn      └──► withdrawn   └──► withdrawn
```

- **Recruiter transitions:**
  - `submitted` -> `under_review` | `shortlisted` | `rejected`
  - `under_review` -> `shortlisted` | `interview_scheduled` | `rejected`
  - `shortlisted` -> `interview_scheduled` | `offered` | `rejected`
  - `interview_scheduled` -> `offered` | `rejected`
  - `offered` -> `hired` | `rejected`
- **Student transitions:**
  - Any non-terminal state (`submitted`, `under_review`, `shortlisted`, `interview_scheduled`, `offered`) -> `withdrawn`
- **Terminal states:** `hired`, `rejected`, `withdrawn` (no further transitions allowed; returns `422 INVALID_STATE_TRANSITION`).

#### Endpoints

| Method | Path | Auth / Role | Request / Query / Body | Success Response |
|---|---|---|---|---|
| `POST` | `/api/v1/applications` | `student` | `{ jobId, resumeId?, coverLetter? }` | `201`: `{ application }` (validates job is `open`, prevents duplicate `(jobId, studentId)` with `409 DUPLICATE_APPLICATION`) |
| `GET` | `/api/v1/applications` | `student`, `recruiter`, `admin` | Query: `page`, `limit`, `status`, `jobId` (recruiter/admin), `sortOrder` | `200` Paginated: `{ data: Application[], pagination }` (scoped by role) |
| `GET` | `/api/v1/applications/:applicationId` | `student` (owner), `recruiter` (job owner), `admin` | Params: `applicationId` | `200`: `{ application }` |
| `PATCH` | `/api/v1/applications/:applicationId/status` | `recruiter` (job owner) | `{ status, note? }` | `200`: `{ application }` (validates transition, appends to `statusHistory`, triggers Notification) |
| `PATCH` | `/api/v1/applications/:applicationId/withdraw` | `student` (owner) | `{ note? }` | `200`: `{ application }` (transitions to `withdrawn`, appends to `statusHistory`) |
| `GET` | `/api/v1/applications/:applicationId/progress` | `student` (owner), `recruiter` (job owner), `admin` | Params: `applicationId` | `200`: `{ applicationId, currentStatus, statusHistory }` |

---

### 4.7 AI Services (`/api/v1/ai`)

All AI endpoints are rate-limited and enforce strict Zod schema validation on Gemini outputs.

| Method | Path | Auth / Role | Request / Query / Body | Success Response |
|---|---|---|---|---|
| `POST` | `/api/v1/ai/resumes/:resumeId/analyze` | `student` (owner) | Params: `resumeId`; Body: `{ targetRole? }` | `200`: `{ analysis }` (`ResumeAnalysis` persisted) |
| `GET` | `/api/v1/ai/resumes/analyses` | `student` | Query: `page`, `limit`, `resumeId?` | `200` Paginated: `{ data: ResumeAnalysis[], pagination }` |
| `GET` | `/api/v1/ai/resumes/analyses/:analysisId` | `student` (owner), `admin` | Params: `analysisId` | `200`: `{ analysis }` |
| `POST` | `/api/v1/ai/jobs/:jobId/match` | `student`, `recruiter` (job owner) | Params: `jobId`; Body: `{ studentId?, resumeId? }` (`student` uses own profile; `recruiter` passes applicant `studentId`) | `200`: `{ eligible, eligibilityChecks, matchScore, matchedSkills, missingSkills, rationale }` |
| `GET` | `/api/v1/ai/jobs/recommendations` | `student` | Query: `page`, `limit` | `200` Paginated: `{ data: RecommendedJob[], pagination }` |
| `POST` | `/api/v1/ai/skill-gap` | `student` | `{ jobId?, targetRole? }` (at least one required) | `200`: `{ currentSkills, targetSkills, missingRequiredSkills, missingPreferredSkills, recommendations }` |

---

### 4.8 Administrator (`/api/v1/admin`)

All `/api/v1/admin/*` routes require `authenticate` + `authorize('admin')`.

| Method | Path | Query / Body | Success Response |
|---|---|---|---|
| `GET` | `/api/v1/admin/overview` | — | `200`: `{ totalUsers, usersByRole, activeJobs, totalApplications, hiredCount, placementRate }` |
| `GET` | `/api/v1/admin/users` | Query: `page`, `limit`, `role`, `isActive`, `search` | `200` Paginated: `{ data: User[], pagination }` |
| `PATCH` | `/api/v1/admin/users/:userId/status` | `{ isActive: boolean, reason? }` | `200`: `{ user }` (if `isActive: false`, increments `tokenVersion` to revoke sessions) |
| `GET` | `/api/v1/admin/jobs` | Query: `page`, `limit`, `status`, `recruiterId`, `search` | `200` Paginated: `{ data: Job[], pagination }` |
| `PATCH` | `/api/v1/admin/jobs/:jobId/moderate` | `{ status: "open" \| "closed", moderationNote? }` | `200`: `{ job }` |
| `GET` | `/api/v1/admin/applications` | Query: `page`, `limit`, `status`, `jobId`, `studentId` | `200` Paginated: `{ data: Application[], pagination }` |
| `GET` | `/api/v1/admin/analytics/placements` | Query: `from?`, `to?`, `major?`, `graduationYear?` | `200`: `{ summary, byMajor, byIndustry, byMonth }` |

---

### 4.9 Notifications (`/api/v1/notifications`)

| Method | Path | Auth / Role | Request / Query / Params | Success Response |
|---|---|---|---|---|
| `GET` | `/api/v1/notifications` | Authenticated | Query: `page`, `limit`, `isRead?` (`true` \| `false`) | `200` Paginated: `{ data: Notification[], unreadCount, pagination }` |
| `PATCH` | `/api/v1/notifications/:notificationId/read` | Authenticated (owner) | Params: `notificationId` | `200`: `{ notification }` |
| `PATCH` | `/api/v1/notifications/read-all` | Authenticated | — | `200`: `{ modifiedCount }` |

---

## 5. Validation, Pagination & Error-Handling Standards

### 5.1 Request Validation (`validate.js` + Zod)

- Every route accepting `body`, `query`, or `params` uses `validate({ body?: ZodSchema, query?: ZodSchema, params?: ZodSchema })`.
- Validation runs **before** the controller; unknown keys are stripped (`.strip()`), and validated values are attached to `req.validated = { body, query, params }`.
- All `:id` route parameters (`jobId`, `resumeId`, `applicationId`, `analysisId`, `userId`, `studentId`, `notificationId`) are validated against MongoDB `ObjectId` regex (`/^[0-9a-fA-F]{24}$/`).
- File uploads (`upload.js`) allow only `application/pdf` and `application/vnd.openxmlformats-officedocument.wordprocessingml.document` up to `5 MB`.

### 5.2 Pagination Contract

- **Query Parameters:**
  - `page`: positive integer, default `1`
  - `limit`: integer `1..100`, default `20`
- **Response Envelope:**
```json
{
  "success": true,
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 42,
    "totalPages": 3
  }
}
```

### 5.3 Standard Success & Error Envelopes

**Single-Resource / Action Success:**
```json
{
  "success": true,
  "data": {},
  "message": "Optional status message"
}
```

**Structured Error Response:**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [
      { "field": "body.email", "message": "Invalid email address" }
    ],
    "requestId": "req_01J..."
  }
}
```

### 5.4 Canonical Error Codes & HTTP Status Mapping

| Error Class | HTTP Status | `error.code` | Trigger |
|---|---|---|---|
| `ValidationError` | `400` | `VALIDATION_ERROR` | Zod validation failure, invalid ObjectId, invalid file type/size |
| `UnauthorizedError` | `401` | `UNAUTHORIZED` / `INVALID_CREDENTIALS` / `TOKEN_REVOKED` | Missing/expired/revoked JWT or wrong login credentials |
| `ForbiddenError` | `403` | `FORBIDDEN` / `ACCOUNT_SUSPENDED` | RBAC role mismatch, resource ownership violation, suspended user |
| `NotFoundError` | `404` | `NOT_FOUND` | Resource ID does not exist |
| `ConflictError` | `409` | `CONFLICT` / `DUPLICATE_EMAIL` / `DUPLICATE_APPLICATION` | Unique index violation or duplicate job application |
| `UnprocessableEntityError` | `422` | `INVALID_STATE_TRANSITION` / `JOB_NOT_OPEN` | Invalid application status transition or applying to closed job |
| `RateLimitError` | `429` | `RATE_LIMITED` / `AI_RATE_LIMITED` | Express rate limiter or Gemini quota limit |
| `ServiceUnavailableError` | `503` | `AI_UNAVAILABLE` / `SERVICE_UNAVAILABLE` | Gemini API unreachable or DB disconnected |
| Unhandled Error | `500` | `INTERNAL_SERVER_ERROR` | Unexpected exception (stack trace hidden outside `development`) |

---

## 6. Environment & Security Guardrails

- **Environment Validation (`config/env.js`):** Required variables (`NODE_ENV`, `PORT`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN`, `GEMINI_API_KEY`) are parsed with Zod at startup.
- **No Secret Leakage:** `errorHandler.js` and loggers never print `JWT_SECRET`, `MONGODB_URI`, `GEMINI_API_KEY`, or `passwordHash`.
- **Frontend Isolation:** All Gemini API and MongoDB operations are strictly server-side behind `/api/v1`.
