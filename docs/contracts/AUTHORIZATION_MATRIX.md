# Authorization Matrix — CareerBridge AI

**Status:** FROZEN (Phase 1)  
**Roles:** `student`, `recruiter`, `admin` (stored on `User.role`; never self-assigned to `admin` via public registration).

---

## 1. Authentication Model

- **Mechanism:** Stateless Bearer JWT (`Authorization: Bearer <token>`), signed with `JWT_SECRET` (`JWT_EXPIRES_IN` default `24h`).
- **Revocation:** `User.tokenVersion` integer embedded in JWT payload (`{ sub, role, tokenVersion }`). `POST /api/v1/auth/logout` and `PATCH /api/v1/auth/password` increment `tokenVersion`, immediately invalidating prior tokens.
- **Account Status:** `authenticate` middleware rejects `User.isActive === false` with `401 UNAUTHORIZED` or `403 FORBIDDEN`.
- **Public Registration:** `POST /api/v1/auth/register` accepts only `role: "student" | "recruiter"`. Attempting `role: "admin"` returns `400 VALIDATION_ERROR` or `403 FORBIDDEN`.

---

## 2. Endpoint RBAC & Resource Ownership Matrix

| Resource / Action | Endpoint | `student` | `recruiter` | `admin` | Ownership / Extra Rule |
|---|---|---|---|---|---|
| **Auth: Register / Login** | `POST /api/v1/auth/register`, `/login` | Public | Public | Public | Registration restricted to `student` / `recruiter` |
| **Auth: Me / Logout / Password** | `GET /me`, `POST /logout`, `PATCH /password` | Allow (self) | Allow (self) | Allow (self) | Scoped to `req.user.id` |
| **Student Profile: Own** | `GET/PUT /api/v1/students/profile` | Allow (self) | Deny (`403`) | Deny (`403`) | Scoped to `req.user.id` |
| **Student Profile: View by ID** | `GET /api/v1/students/:studentId` | Self only | Allow (applicants to own jobs) | Allow | Recruiter may view only if student applied to recruiter's job |
| **Resumes: Upload / List / View / Delete** | `POST /api/v1/students/resume`, `GET/DELETE /resumes*` | Allow (own) | Deny (`403`) | Read-only (via Admin) | Ownership: `resume.studentId === req.user.id` |
| **Recruiter Profile: Own** | `GET/PUT /api/v1/recruiters/profile` | Deny (`403`) | Allow (self) | Deny (`403`) | Scoped to `req.user.id` |
| **Jobs: Create** | `POST /api/v1/jobs` | Deny (`403`) | Allow | Deny (`403`) | Recruiter must exist; `recruiterId = req.user.id` |
| **Jobs: List / View** | `GET /api/v1/jobs`, `GET /api/v1/jobs/:jobId` | Allow (active & approved) | Allow (own + active) | Allow (all) | Students see only `status: "open"` and `moderationStatus: "approved"` |
| **Jobs: Update / Status / Delete** | `PUT/PATCH/DELETE /api/v1/jobs/:jobId*` | Deny (`403`) | Allow (owner only) | Moderate only (`PATCH /admin/jobs/:id/moderate`) | Ownership: `job.recruiterId === req.user.id` |
| **Applications: Apply** | `POST /api/v1/applications` | Allow | Deny (`403`) | Deny (`403`) | Job must be `open` & `approved`; duplicate `{ jobId, studentId }` -> `409` |
| **Applications: List / View** | `GET /api/v1/applications*` | Allow (own) | Allow (for own jobs) | Allow (all) | Student: `app.studentId === req.user.id`; Recruiter: `job.recruiterId === req.user.id` |
| **Applications: Update Status** | `PATCH /api/v1/applications/:id/status` | Deny (`403`) | Allow (for own jobs) | Deny (`403`) | Valid transitions enforced (`applied` -> `shortlisted` -> `interview` -> `offered`/`rejected`) |
| **Applications: Withdraw** | `PATCH /api/v1/applications/:id/withdraw` | Allow (own) | Deny (`403`) | Deny (`403`) | Allowed only from `applied`, `shortlisted`, or `interview` |
| **AI: Resume Analysis** | `POST /api/v1/ai/resumes/:resumeId/analyze`, `GET /resumes/analyses*` | Allow (own resume) | Deny (`403`) | Allow (read) | Ownership: `resume.studentId === req.user.id` |
| **AI: Job Match & Skill Gap** | `POST /api/v1/ai/jobs/:jobId/match`, `GET /recommendations`, `POST /skill-gap` | Allow (self) | Allow (`POST /jobs/:jobId/match` for own job) | Deny (`403`) | Recruiter match only for applicants/candidates on own jobs |
| **Admin Endpoints** | `/api/v1/admin/*` | Deny (`403`) | Deny (`403`) | Allow | All admin mutations recorded in `AuditLog` |
| **Notifications** | `GET /api/v1/notifications`, `PATCH /*/read*` | Allow (own) | Allow (own) | Allow (own) | Ownership: `notification.recipientId === req.user.id` |
