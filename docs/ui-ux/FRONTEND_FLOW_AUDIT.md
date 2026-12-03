# CareerBridge AI — Frontend Flow, Architecture & E2E Audit Report

**Audit Date:** 2026-12-03  
**Environment:** Local deterministic E2E (`backend/src/scripts/e2eDevServer.js` on `:5000`, Vite dev server on `:5173`, Playwright MCP with Microsoft Edge `--isolated`)  
**Git Context:** Branch `main`, HEAD `81781d9` (with local uncommitted Stage 9 / security-hardening edits present prior to audit; zero source files modified during this audit)

---

## 1. Application Architecture Verification

- **Routing & Code Splitting (`frontend/src/App.jsx`):** All 15 page modules (`LoginPage`, `RegisterPage`, 5 `Student*`, 4 `Recruiter*`, 4 `Admin*`) load lazily via `React.lazy()` inside `RouteErrorBoundary` + `Suspense`. Role gating uses `ProtectedRoute` (`allowedRoles`) nested with `AppLayout`.
- **Missing Expected Folders:** `frontend/src/layouts/`, `frontend/src/services/`, `frontend/src/hooks/`, and `frontend/src/styles/` do not exist; layout shells live in `frontend/src/components/` (`AppLayout.jsx`, `AuthShell.jsx`), API modules in `frontend/src/api/`, and tokens in `frontend/src/index.css` + `frontend/tailwind.config.js`.
- **Automated Baseline (Executed 2026-12-03):**
  - Backend: `11` test files, **`46 / 46` tests passed** (`vitest run`); `npm.cmd audit --omit=dev`: **`0` vulnerabilities**.
  - Frontend: `2` test files, **`15 / 15` tests passed** (`vitest run`); `npm.cmd run build` (`vite build`): **PASS** (`2.30s`, `1701` modules, `0` warnings); `npm.cmd audit --omit=dev`: **`0` vulnerabilities**.
- **Architectural Risks Observed:**
  - `RouteErrorBoundary` (`App.jsx:26-63`) never resets on route navigation and hardcodes `"Chunk Load Error"` for all render exceptions.
  - `AuthContext.hydrate()` (`AuthContext.jsx:39-61`) clears the user session on *any* error (including 500/network outage), not just 401.
  - `apiClient.unwrapData` (`apiClient.js:172-174`) returns `{ success, data: null }` envelope if `data.data` is `null`.

---

## 2. Student Workflow Results (Live Edge + Code Audit)

- **Authentication & Dashboard:**
  - Password visibility toggle, empty-submit validation, Student login, `Ctrl+K` quick navigation palette, and Logout all **PASS** (`01-login-1440x900.png`, `02-student-dashboard-1440x900.png`).
  - **FAIL (P1 — DEF-005):** `StudentDashboard` shows `"Eligible Jobs: 0"` and `"No eligible matches yet"` (`02-student-dashboard-1440x900.png`) even though the seeded student meets all Layer 1 criteria for `Software Engineer — Full Stack`, because `aiApi.getRecommendations({ eligibleOnly: true })` returns 200 `[]` when no cached `JobMatch` exists instead of falling back to `jobApi.listJobs({ eligibleOnly: 'true' })`.
  - **FAIL (P1 — DEF-002):** `Recent Applications` renders `"Role / Campus Partner"` instead of the populated job title/company because `application.service.js:146` populates `jobId`, not `job`.
- **Student Profile (`/student/profile`):**
  - Save + page reload persistence of `rollNumber` **PASS** (`03-student-profile-1440x900.png`).
  - **FAIL (P1 — DEF-003):** `<label htmlFor="skillInput">` is bound to a `<div>` instead of `<input>` (`{"labelForControlTag":null,"idOwnerTag":"DIV"}`), and `handleSubmit` sends stale `form.skills` dropping unsubmitted `skillDraft` text.
- **Resume Management (`/student/resume`):**
  - Rejecting invalid `.txt` files, auto-uploading valid text-selectable PDF (`qa_audit_resume.pdf`), `Delete` → `Cancel` preservation, and `Delete` → `Confirm` removal all **PASS** (`04-student-resume-1440x900.png`).
  - **FAIL (P2 — DEF-010/DEF-011):** All resumes in `My Resumes (3)` render as `"Resume.pdf"` (reads `filename` instead of `fileName`), and `My Resumes` has no pagination UI.
- **Job Discovery & Application Tracking (`/student/jobs`, `/student/applications`):**
  - `Job Discovery` lists open approved jobs and opens the `Details & Match` drawer (`05-student-jobs-drawer-1440x900.png`).
  - **FAIL (P1 — DEF-002, DEF-006):** `My Applications` table and `Application Progress` drawer (`06-student-applications-1440x900.png`) show `"Role / Campus Partner"`, `"AI Match: —"` (omits `matchScoreSnapshot`), and `"Unknown time"` on every `ActivityTimeline` entry (`statusHistory[].changedAt` vs `event.timestamp`).

---

## 3. Recruiter Workflow Results (Live Edge + Code Audit)

- **Dashboard (`/recruiter/dashboard`):**
  - `TelemetryRail`, cumulative `Hiring Pipeline Funnel`, `Applications per Active Job`, and `Your Job Postings` render cleanly (`07-recruiter-dashboard-1440x900.png`).
  - **FAIL (P1 — DEF-002):** `Recent Applicants` displays `"Candidate / Role · AI Match 88%"` instead of candidate/job names.
- **Company Profile & Job Management (`/recruiter/profile`, `/recruiter/jobs`):**
  - Profile loads seeded `Acme Cloud Systems` (**PASS**). Creating a job (`QA Verification Engineer`) and soft-closing/deleting it **PASS** (`08-recruiter-jobs-modal-1440x900.png`).
  - **FAIL (P2 — DEF-012):** Job modal omits an `openingsCount` input field (`count=0` in DOM) despite submitting `openingsCount` in the payload; search is un-debounced; `paused`/`filled` job statuses are omitted.
- **Applicant Review (`/recruiter/applicants`):**
  - **FAIL (P1 — DEF-001, DEF-002, DEF-004):** Table renders `"Candidate / Degree N/A · Branch N/A / Role"`, and opening the `Candidate Details` drawer or clicking `Refresh AI Match` triggers **HTTP 400 `"Request validation failed."`** (`09-recruiter-applicants-1440x900.png`) because `app.jobId` (an object) is passed directly into `POST /api/v1/ai/jobs/[object Object]/match`. Additionally, `executeTransition` swallows errors so failed rejections silently close the confirmation dialog.

---

## 4. Administrator Workflow Results (Live Edge + Code Audit)

- **Dashboard (`/admin/dashboard`):** `TelemetryRail`, `Operational Queues`, `Pending Job Moderation Queue` (`Platform Intern`), cumulative `Application Pipeline Snapshot`, `Overall Placement Rate`, and `Placement by Branch` all render with live seeded data (`10-admin-dashboard-1440x900.png`).
- **User Management (`/admin/users`) & Job Oversight (`/admin/jobs`):** Both list seeded records and open inspection drawers (**PASS**), though `AdminUsersPage` search is un-debounced, `AdminJobsPage` lacks a search bar, and moderation dialogs nest `<textarea>` inside `<p>`.
- **Placement Analytics (`/admin/analytics`):** `Placement by Branch` and `Data Table` toggle **PASS** (`11-admin-analytics-1440x900.png`).
  - **FAIL (P1 — DEF-007):** `Application Funnel` passes non-cumulative raw counts (`applied: 0`, `shortlisted: 1`), rendering `1. Applied: 0 (0% total)` and `2. Shortlisted: 1 (0% step, 0% total)` (`11-admin-analytics-1440x900.png`), contradicting `AdminDashboard.jsx`.

---

## 5. Navigation, AI, Data Visualization, Responsive & Accessibility Summary

- **Navigation & RBAC:** Logged-out `/admin/dashboard` → `/login`, Student `/admin/dashboard` → `/unauthorized`, `Ctrl+K` quick jump, and role logouts all **PASS**. However, `AppLayout` duplicates primary CTAs (`Upload Resume`, `New Job Posting`, `Moderate Jobs`) already present in `PageHeader` (`02`, `07`, `10`).
- **AI Experience:** Layer 1 vs. Layer 2 distinction is architecturally clean, and `StudentJobsPage` / `StudentResumePage` handle 503 degradation gracefully when invoked with valid IDs; however, `RecruiterApplicantsPage` breaks `matchJob` with `[object Object]` (DEF-001), `StudentDashboard` ignores `item.matchScore` in `BarDistributionChart` (DEF-015), and `StudentJobsPage` plots synthetic `90/15/100` values in `RadarSkillChart` (DEF-016).
- **Responsive Sweep (Admin Dashboard & Analytics):** Measured `hasOverflow: false` across all 5 required viewports (`1440×900`, `1366×768`, `768×1024`, `390×844`, `320×720`) with mobile drawer verified at `320×720` (`12-mobile-nav-320x720.png`, `13-admin-tablet-768x1024.png`).
- **Accessibility:** `StudentProfile` `skillInput` label is unbound (DEF-003), stacked `SlideOverDrawer` + `ConfirmationDialog` suffer `Escape` & `inert` collision (DEF-009), `RecruiterApplicantsPage` nests `<p>` inside `<button>` (DEF-017), `DataTable` clickable rows lack keyboard handlers (DEF-018), and **32 files** still contain legacy `#181821`/`#292938` palette drift (DEF-019).
