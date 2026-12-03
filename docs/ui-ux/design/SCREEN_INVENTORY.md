# CareerBridge AI — Screen Inventory & Data-Source Specification

**Task ID:** P3-S2-01  
**Status:** Frozen for Phase 3 Frontend Implementation  
**Owner:** ARTISAN  
**Source of Truth:** `frontend/src/App.jsx`, `docs/ui-ux/design/INFORMATION_ARCHITECTURE.md`

---

## 1. Cross-Screen Data & KPI Integrity Rules

1. **Authoritative Counts (`pagination.total` vs. Slice):**
   - Dashboard KPI cards **must never** display `array.length` of a paginated/sliced preview list (e.g., `limit: 5` or `limit: 10`) as a total count.
   - Where an endpoint returns `{ data, pagination: { page, limit, total, totalPages } }`, KPIs must read **`pagination.total`** (or issue dedicated `limit: 1` filtered count queries such as `status=open` or `status=applied`).
   - Where a preview list is intentionally capped (e.g., "Recent 5 Applications"), the card title/subtitle must explicitly label it as recent/preview and link to the full paginated view.
2. **Mandatory Screen States:** Every data-driven screen must implement **Loading** (`LoadingSkeleton`), **Empty** (`EmptyState` with contextual CTA), **Error** (`ErrorBanner` with `onRetry`), **Success/Feedback** (`role="status"`), and **Degraded AI** (`ErrorBanner variant="warning"` when `AI_DEGRADED_CODES` occur).

---

## 2. Public & Authentication Screens

*(Standalone centered layout without `AppLayout` sidebar/topbar)*

| Route | Component | Access | Purpose | Data Source | Required States |
|---|---|---|---|---|---|
| `/` | `RootRedirect` | Public | Redirects to `ROLE_HOME_PATHS[role]` if authenticated, else `/login`. | `AuthContext` (`isAuthenticated`, `isInitializing`, `roleHomePath`) | Initializing (`null` / splash), Immediate `<Navigate replace />` |
| `/login` | `LoginPage` | Public | Email/password sign-in, session-expiry notice, link to `/register`. | `authApi.login` | Idle form, inline field validation, submitting spinner/disabled, auth error (`ErrorBanner role="alert"`), session-expired banner |
| `/register` | `RegisterPage` | Public | Self-registration for `Student` or `Recruiter` only (`Admin` is provisioned). | `authApi.register` | Idle form, role toggle (`student` \| `recruiter`), inline validation, submitting state, conflict/validation `ErrorBanner` |
| `/unauthorized` | `UnauthorizedPage` | Authenticated (wrong role) | 403 RBAC fallback with `Return to Dashboard` CTA. | `AuthContext` (`roleHomePath`) | Static card with `403` mono code and primary CTA link |
| `*` | `NotFoundPage` | Any | 404 fallback with `Go Home` CTA (`roleHomePath` or `/login`). | `AuthContext` (`isAuthenticated`, `roleHomePath`) | Static card with `404` mono code and primary CTA link |

---

## 3. Student Portal (`ROLES.STUDENT`)

**Shell:** `AppLayout` | **Home:** `/student/dashboard` | **Topbar Quick Action:** `Upload Resume` (`/student/resume`) or `Explore Jobs` (`/student/jobs`)

### 3.1 `/student/dashboard` — `StudentDashboard`
- **Breadcrumb:** `Student / Dashboard` | **PageHeader:** `Placement Dashboard`
- **KPIs & Data Sources (Target Fix: `pagination.total` over slice):**
  - *Resumes Uploaded:* `resumesRes.pagination.total` (instead of `resumes.length` capped at `limit: 5`).
  - *Total Applications:* `appsRes.pagination.total` (instead of `applications.length` capped at `limit: 5`).
  - *Active / Shortlisted:* Query `applicationApi.listApplications({ page: 1, limit: 1, status: ... })` or use `appsRes.pagination.total` + explicit status-filtered `pagination.total` rather than counting a 5-item slice.
  - *Top Eligible Matches:* `aiApi.getRecommendations({ page: 1, limit: 5, eligibleOnly: true })` (preview list of top 5, showing `recRes.pagination?.total` if available); falls back to `jobApi.listJobs({ page: 1, limit: 5, status: 'open' })` on `AI_DEGRADED_CODES`.
- **Required States:**
  - `LoadingSkeleton variant="page"`
  - Readiness Checklist Banner (shown when `!profile?.degree || totalResumes === 0`)
  - AI Degraded `ErrorBanner variant="warning"` (non-blocking fallback to standard open jobs)
  - `ErrorBanner` with `onRetry` on API failure
  - `EmptyState` for Top Matches and Recent Applications

### 3.2 `/student/profile` — `StudentProfilePage`
- **Breadcrumb:** `Student / Academic Profile` | **PageHeader:** `Academic Profile`
- **Layout:** 12-column split inside `max-w-7xl` (8 cols form + 4 cols deterministic eligibility summary/guidance card).
- **Data Source:** `studentApi.getProfile()`, `studentApi.updateProfile(payload)`.
- **Required States:**
  - `LoadingSkeleton variant="page"`
  - Inline field validation (`FormField` for degree, branch, graduationYear, cgpa, activeBacklogs, skills, workAuthorization, portfolioUrl, linkedinUrl)
  - Submitting state on Save button + `role="status"` success confirmation
  - `ErrorBanner` on load/save failure

### 3.3 `/student/resume` — `StudentResumePage`
- **Breadcrumb:** `Student / Resume & AI` | **PageHeader:** `Resume & Grounded AI`
- **Data Source:** `studentApi.listResumes({ page, limit: 20 })`, `studentApi.uploadResume(file)` (PDF only, `<= 5 MB`), `studentApi.deleteResume(id)`, `aiApi.listResumeAnalyses({ page, limit: 20 })`, `aiApi.analyzeResume(resumeId)`.
- **Required States:**
  - `LoadingSkeleton variant="page"`
  - Client-side file type (`application/pdf`) & size (`<= 5 MB`) validation + upload progress/disabled state
  - Grounded AI Extraction Viewer (renders strictly extracted fields; missing fields shown as `Not provided`, never fabricated)
  - AI Degraded `ErrorBanner variant="warning"` when analysis fails (`AI_DEGRADED_CODES`) without blocking resume upload/management
  - `ConfirmationDialog` (`role="alertdialog"`) before deleting a resume
  - `EmptyState` when no resumes uploaded

### 3.4 `/student/jobs` — `StudentJobsPage`
- **Breadcrumb:** `Student / Job Discovery` | **PageHeader:** `Job Discovery`
- **Data Source:** `jobApi.listJobs` / `aiApi.getRecommendations` (`page`, `limit: 20`, filters: `search`, `eligibleOnly`, `jobType`), `aiApi.getSkillGap(jobId)`, `applicationApi.apply(jobId)`.
- **Required States:**
  - `LoadingSkeleton variant="table"` / card skeletons
  - `FilterToolbar` (Search + `Eligible Only` toggle + `Job Type` + `Clear`)
  - Deterministic `StatusBadge` (`Eligible` / `Ineligible` + unmet criteria tooltip/summary) visually prioritized above AI Match Score (`tabular-nums`)
  - `SlideOverDrawer` for **Skill-Gap Analysis** (matched skills, missing skills, grounded recommendations, or AI degraded warning)
  - Apply button loading/disabled + already-applied state + `ErrorBanner`
  - `EmptyState` when filters yield 0 jobs

### 3.5 `/student/applications` — `StudentApplicationsPage`
- **Breadcrumb:** `Student / Applications` | **PageHeader:** `My Applications`
- **Data Source:** `applicationApi.listApplications({ page, limit: 20, status })`, `applicationApi.withdraw(id)`.
- **Required States:**
  - `LoadingSkeleton variant="table"`
  - `FilterToolbar` (status filter across `APPLICATION_STATUSES` + `Clear`)
  - `DataTable` with `pagination` (`pagination.total`, `page`, `totalPages`), eligibility snapshot, AI score snapshot (`tabular-nums`), and `StatusBadge`
  - `ConfirmationDialog` before withdrawing an application (allowed only for `applied`, `shortlisted`, `interview` per `APPLICATION_TRANSITIONS`)
  - `EmptyState` + `ErrorBanner`

---

## 4. Recruiter Portal (`ROLES.RECRUITER`)

**Shell:** `AppLayout` | **Home:** `/recruiter/dashboard` | **Topbar Quick Action:** `+ New Job Posting` (`/recruiter/jobs`)

### 4.1 `/recruiter/dashboard` — `RecruiterDashboard`
- **Breadcrumb:** `Recruiter / Dashboard` | **PageHeader:** `Recruiter Dashboard`
- **KPIs & Data Sources (Target Fix: `pagination.total` over slice):**
  - *Active Jobs:* Dedicated `jobApi.listJobs({ page: 1, limit: 1, status: 'open' })` → `pagination.total` (instead of filtering a 20-item slice).
  - *Total Applicants:* `appsRes.pagination.total` (instead of `applicants.length` capped at `limit: 10`).
  - *Pending Review:* Dedicated `applicationApi.listApplications({ page: 1, limit: 1, status: 'applied' })` → `pagination.total`.
  - *Preview Lists:* Recent Job Postings (top 5) & Recent Applicants (top 5) clearly labeled as recent previews with `View all` links.
- **Required States:**
  - `LoadingSkeleton variant="page"`
  - Verification Pending `ErrorBanner variant="warning"` when `profile?.verificationStatus !== 'verified'`
  - `ErrorBanner` with `onRetry`
  - `EmptyState` for zero jobs / zero applicants

### 4.2 `/recruiter/profile` — `RecruiterProfilePage`
- **Breadcrumb:** `Recruiter / Company Profile` | **PageHeader:** `Company Profile`
- **Layout:** 12-column split inside `max-w-7xl` (8 cols form + 4 cols Verification & Placement Cell Status card).
- **Data Source:** `recruiterApi.getProfile()`, `recruiterApi.updateProfile(payload)`.
- **Required States:**
  - `LoadingSkeleton variant="page"`
  - Inline validation (`FormField` for companyName, designation, industry, website, phone)
  - Verification `StatusBadge` (`Verified` / `Pending Verification`)
  - Submitting state + `role="status"` success feedback + `ErrorBanner`

### 4.3 `/recruiter/jobs` — `RecruiterJobsPage`
- **Breadcrumb:** `Recruiter / Job Postings` | **PageHeader:** `Job Postings`
- **Data Source:** `jobApi.listJobs({ page, limit: 20, status })`, `jobApi.createJob(payload)`, `jobApi.updateJob(id, payload)`.
- **Required States:**
  - `LoadingSkeleton variant="table"`
  - `FilterToolbar` (status filter: `draft`, `open`, `closed`)
  - `DataTable` with `pagination` (`pagination.total`), `StatusBadge` for job status & moderation status
  - Create / Edit Job Modal (`role="dialog"`, `aria-modal="true"`) split into Role Details, Hard Eligibility Criteria, and Preferred Skills
  - Open/Close quick toggle with loading state
  - `EmptyState` + `ErrorBanner`

### 4.4 `/recruiter/applicants` — `RecruiterApplicantsPage`
- **Breadcrumb:** `Recruiter / Applicants` | **PageHeader:** `Applicant Review`
- **Data Source:** `applicationApi.listApplications({ page, limit: 20, jobId, status })`, `applicationApi.updateStatus(id, nextStatus)`.
- **Required States:**
  - `LoadingSkeleton variant="table"`
  - `FilterToolbar` (Job Posting `<select>`, Application Status `<select>`, `Clear`)
  - `DataTable` showing deterministic eligibility (`Eligible`/`Ineligible`) first, AI match score (`tabular-nums`), and valid `APPLICATION_TRANSITIONS` actions
  - `SlideOverDrawer` for **Candidate Detail & AI Match Snapshot** (strictly excludes protected attributes; shows deterministic eligibility breakdown + AI rationale)
  - `ConfirmationDialog` (`role="alertdialog"`) before destructive `rejected` transition
  - `EmptyState` + `ErrorBanner`

---

## 5. Placement Cell Admin Portal (`ROLES.ADMIN`)

**Shell:** `AppLayout` (**Carbon Noir** governance-dense dark console: `#0B0B10` Carbon Black canvas, `#181821` Graphite surfaces, `#292938` Slate borders, `#8275FF` Violet Blue primary actions, `#FF792F` Neon Orange moderation/governance alerts, `#C5C7D0` Silver secondary labels — visually distinct from Student and Recruiter portals) | **Home:** `/admin/dashboard` | **Topbar Quick Action:** `Moderate Jobs` (`/admin/jobs`)

### 5.1 `/admin/dashboard` — `AdminDashboard`
- **Breadcrumb:** `Admin / Overview` | **PageHeader:** `Placement Cell Overview`
- **KPIs & Data Sources:** `adminApi.getOverview()` returning authoritative platform totals: `totalStudents`, `totalRecruiters`, `openJobs`, `totalApplications`, `placedCount` (all rendered with `font-mono tabular-nums`).
- **Required States:**
  - `LoadingSkeleton variant="page"`
  - 5-column KPI grid (`lg:grid-cols-5`) + 3 operational quick-link cards
  - `ErrorBanner` with `onRetry`

### 5.2 `/admin/users` — `AdminUsersPage`
- **Breadcrumb:** `Admin / Users` | **PageHeader:** `User Management`
- **Data Source:** `adminApi.listUsers({ page, limit: 20, search, role })`, `adminApi.updateUserStatus(id, isActive)`.
- **Required States:**
  - `LoadingSkeleton variant="table"`
  - `FilterToolbar` (Search by name/email + Role `<select>` including `recruiter` for Recruiter Moderation via `/admin/users?role=recruiter` + `Clear`)
  - `DataTable` with `pagination` (`pagination.total`), Role `StatusBadge`, Active/Suspended `StatusBadge`
  - `ConfirmationDialog` (`role="alertdialog"`) before **Suspend** or **Activate** user account
  - `EmptyState` + `ErrorBanner`

### 5.3 `/admin/jobs` — `AdminJobsPage`
- **Breadcrumb:** `Admin / Job Oversight` | **PageHeader:** `Job Oversight`
- **Data Source:** `adminApi.listJobs({ page, limit: 20, moderationStatus })`, `adminApi.moderateJob(id, moderationStatus, reason)`.
- **Required States:**
  - `LoadingSkeleton variant="table"`
  - `FilterToolbar` (Moderation Status `<select>`: `pending_review`, `approved`, `flagged`, `removed`)
  - `DataTable` with `pagination` (`pagination.total`), Job & Moderation `StatusBadge`
  - `SlideOverDrawer` for **Job Moderation Preview** (full description & hard eligibility criteria without leaving queue)
  - `ConfirmationDialog` (`role="alertdialog"`) before **Flag** or **Remove** job
  - `EmptyState` + `ErrorBanner`

### 5.4 `/admin/analytics` — `AdminAnalyticsPage`
- **Breadcrumb:** `Admin / Analytics` | **PageHeader:** `Placement Analytics`
- **Data Source:** `adminApi.getPlacementAnalytics()` (overall placement rate, branch breakdown, application funnel stages, top in-demand skills).
- **Required States:**
  - `LoadingSkeleton variant="page"`
  - KPI summary + accessible horizontal progress bars with `tabular-nums` percentages and counts
  - `EmptyState` when no placement cycle data exists + `ErrorBanner` with `onRetry`
