# API Contract — CareerBridge AI (`/api/v1`)

**Status:** FROZEN (Phase 1)  
**Base Prefix:** `/api/v1`  
**Error & Pagination Envelopes:** Defined in [ERROR_RESPONSE_CONTRACT.md](file:///c:/Users/samjo/Downloads/projedct/docs/contracts/ERROR_RESPONSE_CONTRACT.md)  
**RBAC & Ownership:** Defined in [AUTHORIZATION_MATRIX.md](file:///c:/Users/samjo/Downloads/projedct/docs/contracts/AUTHORIZATION_MATRIX.md)

---

## 1. Health

- `GET /api/v1/health` (Public) -> `200 { success: true, data: { status: "ok", timestamp } }`

---

## 2. Authentication (`/api/v1/auth`)

| Method | Path | Auth / Role | Request Body | Success Response | Errors |
|---|---|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | `{ email, password, fullName, role: "student" \| "recruiter" }` | `201 { success: true, data: { token, user: { id, email, fullName, role } } }` | `400`, `409` |
| `POST` | `/api/v1/auth/login` | Public | `{ email, password }` | `200 { success: true, data: { token, user: { id, email, fullName, role } } }` | `400`, `401`, `429` |
| `POST` | `/api/v1/auth/logout` | Any auth | None | `200 { success: true, data: { message: "Logged out" } }` (increments `tokenVersion`) | `401` |
| `GET` | `/api/v1/auth/me` | Any auth | None | `200 { success: true, data: { id, email, fullName, role, isActive } }` | `401` |
| `PATCH` | `/api/v1/auth/password` | Any auth | `{ currentPassword, newPassword }` | `200 { success: true, data: { message: "Password updated" } }` (increments `tokenVersion`) | `400`, `401` |

---

## 3. Students (`/api/v1/students`)

| Method | Path | Role | Request / Query | Success Response | Errors |
|---|---|---|---|---|---|
| `GET` | `/api/v1/students/profile` | `student` | — | `200 { success: true, data: StudentProfile }` | `401`, `403`, `404` |
| `PUT` | `/api/v1/students/profile` | `student` | `{ rollNumber?, degree, branch, graduationYear, cgpa, activeBacklogs, skills[], workAuthorization?, portfolioUrl?, linkedinUrl? }` | `200 { success: true, data: StudentProfile }` | `400`, `401`, `403` |
| `POST` | `/api/v1/students/resume` | `student` | `multipart/form-data`: `file` (PDF ≤ 5MB), `setAsPrimary?` | `201 { success: true, data: { resume, parseStatus } }` | `400`, `413`, `422` |
| `GET` | `/api/v1/students/resumes` | `student` | `?page=1&limit=20` | `200` paginated `Resume[]` | `401`, `403` |
| `GET` | `/api/v1/students/resumes/:resumeId` | `student` (owner) | — | `200 { success: true, data: Resume }` | `400`, `403`, `404` |
| `DELETE` | `/api/v1/students/resumes/:resumeId` | `student` (owner) | — | `200 { success: true, data: { deleted: true } }` | `403`, `404` |
| `GET` | `/api/v1/students/:studentId` | `recruiter` (applicant), `admin`, self | — | `200 { success: true, data: StudentProfile }` | `403`, `404` |

---

## 4. Recruiters (`/api/v1/recruiters`)

| Method | Path | Role | Request Body | Success Response | Errors |
|---|---|---|---|---|---|
| `GET` | `/api/v1/recruiters/profile` | `recruiter` | — | `200 { success: true, data: RecruiterProfile }` | `401`, `403`, `404` |
| `PUT` | `/api/v1/recruiters/profile` | `recruiter` | `{ companyName, companyWebsite?, industry?, designation, phone? }` | `200 { success: true, data: RecruiterProfile }` | `400`, `401`, `403` |

---

## 5. Jobs (`/api/v1/jobs`)

| Method | Path | Role | Request / Query | Success Response | Errors |
|---|---|---|---|---|---|
| `POST` | `/api/v1/jobs` | `recruiter` | `{ title, description, location, workMode, jobType, packageLpa?, deadline, eligibility: { minCgpa, allowedBranches[], allowedDegrees[], maxBacklogs, graduationYears[], requiredSkills[], workAuthorizationRequired? }, preferredSkills[] }` | `201 { success: true, data: Job }` | `400`, `401`, `403` |
| `GET` | `/api/v1/jobs` | Any auth | `?page=1&limit=20&search=&branch=&jobType=&status=&eligibleOnly=true` | `200` paginated `Job[]` | `400`, `401` |
| `GET` | `/api/v1/jobs/:jobId` | Any auth | — | `200 { success: true, data: Job }` | `400`, `403`, `404` |
| `PUT` | `/api/v1/jobs/:jobId` | `recruiter` (owner) | Same as `POST` (partial/full validated) | `200 { success: true, data: Job }` | `400`, `403`, `404` |
| `PATCH` | `/api/v1/jobs/:jobId/status` | `recruiter` (owner) | `{ status: "open" \| "closed" \| "draft" }` | `200 { success: true, data: Job }` | `400`, `403`, `404` |
| `DELETE` | `/api/v1/jobs/:jobId` | `recruiter` (owner) | — (soft-closes job) | `200 { success: true, data: { deleted: true } }` | `403`, `404` |

---

## 6. Applications (`/api/v1/applications`)

| Method | Path | Role | Request / Query | Success Response | Errors |
|---|---|---|---|---|---|
| `POST` | `/api/v1/applications` | `student` | `{ jobId, resumeId?, coverNote? }` | `201 { success: true, data: Application }` | `400`, `404`, `409`, `422` |
| `GET` | `/api/v1/applications` | `student` (own), `recruiter` (own jobs), `admin` (all) | `?page=1&limit=20&jobId=&status=` | `200` paginated `Application[]` | `400`, `401`, `403` |
| `GET` | `/api/v1/applications/:applicationId` | Owner / job owner / `admin` | — | `200 { success: true, data: Application }` | `403`, `404` |
| `PATCH` | `/api/v1/applications/:applicationId/status` | `recruiter` (job owner) | `{ status: "shortlisted" \| "interview" \| "offered" \| "rejected", note? }` | `200 { success: true, data: Application }` | `400`, `403`, `404`, `409` |
| `PATCH` | `/api/v1/applications/:applicationId/withdraw` | `student` (owner) | `{ note? }` | `200 { success: true, data: Application }` | `403`, `404`, `409` |
| `GET` | `/api/v1/applications/:applicationId/progress` | Owner / job owner / `admin` | — | `200 { success: true, data: { status, statusHistory } }` | `403`, `404` |

---

## 7. AI Services (`/api/v1/ai`)

| Method | Path | Role | Request / Query | Success Response | Errors |
|---|---|---|---|---|---|
| `POST` | `/api/v1/ai/resumes/:resumeId/analyze` | `student` (owner) | — | `200 { success: true, data: ResumeAnalysisResult }` | `403`, `404`, `422`, `429`, `502`, `503` |
| `GET` | `/api/v1/ai/resumes/analyses` | `student` (own) | `?page=1&limit=20` | `200` paginated `ResumeAnalysis[]` | `401`, `403` |
| `GET` | `/api/v1/ai/resumes/analyses/:analysisId` | `student` (owner), `admin` | — | `200 { success: true, data: ResumeAnalysis }` | `403`, `404` |
| `POST` | `/api/v1/ai/jobs/:jobId/match` | `student` (self), `recruiter` (job owner w/ `{ studentId }`) | `{ studentId?, resumeId? }` | `200 { success: true, data: JobMatchResult }` | `403`, `404`, `429`, `502`, `503` |
| `GET` | `/api/v1/ai/jobs/recommendations` | `student` | `?page=1&limit=20&eligibleOnly=true` | `200` paginated `JobMatch[]` | `401`, `403` |
| `POST` | `/api/v1/ai/skill-gap` | `student` | `{ jobId, resumeId? }` | `200 { success: true, data: SkillGapAnalysisResult }` | `400`, `404`, `429`, `502`, `503` |

---

## 8. Administrator (`/api/v1/admin`)

| Method | Path | Role | Request / Query | Success Response | Errors |
|---|---|---|---|---|---|
| `GET` | `/api/v1/admin/overview` | `admin` | — | `200 { success: true, data: { totalStudents, totalRecruiters, openJobs, totalApplications, placedCount } }` | `401`, `403` |
| `GET` | `/api/v1/admin/users` | `admin` | `?page=1&limit=20&role=&isActive=&search=` | `200` paginated `User[]` | `401`, `403` |
| `PATCH` | `/api/v1/admin/users/:userId/status` | `admin` | `{ isActive: boolean, reason? }` | `200 { success: true, data: User }` | `400`, `403`, `404` |
| `GET` | `/api/v1/admin/jobs` | `admin` | `?page=1&limit=20&moderationStatus=&status=` | `200` paginated `Job[]` | `401`, `403` |
| `PATCH` | `/api/v1/admin/jobs/:jobId/moderate` | `admin` | `{ moderationStatus: "approved" \| "flagged" \| "removed", reason? }` | `200 { success: true, data: Job }` | `400`, `403`, `404` |
| `GET` | `/api/v1/admin/applications` | `admin` | `?page=1&limit=20&status=&jobId=` | `200` paginated `Application[]` | `401`, `403` |
| `GET` | `/api/v1/admin/analytics/placements` | `admin` | `?graduationYear=&branch=` | `200 { success: true, data: { placementRate, byBranch, byStatus, topSkills } }` | `401`, `403` |

---

## 9. Notifications (`/api/v1/notifications`)

| Method | Path | Role | Request / Query | Success Response | Errors |
|---|---|---|---|---|---|
| `GET` | `/api/v1/notifications` | Any auth (own) | `?page=1&limit=20&unreadOnly=false` | `200` paginated `Notification[]` | `401` |
| `PATCH` | `/api/v1/notifications/:notificationId/read` | Any auth (owner) | — | `200 { success: true, data: Notification }` | `403`, `404` |
| `PATCH` | `/api/v1/notifications/read-all` | Any auth (own) | — | `200 { success: true, data: { modifiedCount } }` | `401` |
