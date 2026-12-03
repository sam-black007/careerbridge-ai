# CareerBridge AI — Frontend Defect Register

All defects below were verified by source inspection and/or live Microsoft Edge browser testing on 2026-12-03.

| ID | Sev | Role | Page / Component | Summary |
|---|---|---|---|---|
| **DEF-001** | **P1** | Recruiter | `RecruiterApplicantsPage.jsx:140, 207-208` | Passes populated `app.jobId` object (`[object Object]`) to `aiApi.matchJob`, causing HTTP 400 `"Request validation failed."` |
| **DEF-002** | **P1** | Student / Recruiter | `StudentDashboard.jsx`, `StudentApplicationsPage.jsx`, `RecruiterDashboard.jsx`, `RecruiterApplicantsPage.jsx` | Reads `app.job?.title` / `app.student?.fullName` while `application.service.js:146` populates `app.jobId` (and leaves `studentId` unpopulated), showing `"Role"`, `"Campus Partner"`, and `"Candidate"` |
| **DEF-003** | **P1** | Student | `StudentProfilePage.jsx:192-217, 431-460` | Stale closure drops newly typed `skillDraft` on save; `<label htmlFor="skillInput">` binds to a `<div>` instead of `<input>` |
| **DEF-004** | **P1** | Recruiter | `RecruiterApplicantsPage.jsx:233-294, 927-941` | `executeTransition` swallows errors so failed reject closes `ConfirmationDialog` silently; `rejectNote` has no input in dialog |
| **DEF-005** | **P1** | Student | `StudentDashboard.jsx:93-125` | `Eligible Jobs: 0` & `"No eligible matches yet"` shown when `aiApi.getRecommendations` returns 200 `[]` (no fallback to `jobApi.listJobs`) |
| **DEF-006** | **P1** | Student / Recruiter | `ActivityTimeline.jsx:31-37`, `StudentApplicationsPage.jsx:195, 372, 479` | `ActivityTimeline` reads `event.timestamp` instead of `statusHistory[].changedAt` (shows `"Unknown time"`); `StudentApplicationsPage` omits `matchScoreSnapshot` (shows `—`) |
| **DEF-007** | **P1** | Admin | `AdminAnalyticsPage.jsx:122-130` | Non-cumulative `statusCounts` passed to `PipelineFunnel`, producing `0%` step/total conversion when `applied === 0` |
| **DEF-008** | **P1** | Student / Recruiter | `StudentJobsPage.jsx:189-191, 331-340`, `RecruiterJobsPage.jsx:140-142` | `?jobId=` never cleared from URL (drawer re-opens on close/apply); transient fetch failures force false `0 resumes` / `pending` blockers |
| **DEF-009** | **P1** | All | `SlideOverDrawer.jsx`, `ConfirmationDialog.jsx`, `Modal.jsx`, `AppLayout.jsx` | Stacked `ConfirmationDialog` over `SlideOverDrawer` closes both on single `Escape` and strips `#root` `inert`; `Ctrl+K` fires behind open overlays |
| **DEF-010** | **P2** | Student | `StudentResumePage.jsx` | Displays `"Resume.pdf"` for all resumes (reads `filename` instead of `fileName` from `Resume.model.js`) and omits `My Resumes` pagination |
| **DEF-011** | **P2** | Student | `StudentResumePage.jsx:61-64, 171-173`, `StudentDashboard.jsx:69-91`, `NotificationBell.jsx` | Silent `.catch()` / ignored `Promise.allSettled` errors hide backend failures |
| **DEF-012** | **P2** | Recruiter | `RecruiterJobsPage.jsx:55, 337-338, 529-534` | Missing `openingsCount` input in job modal; un-debounced search; `paused` & `filled` job statuses omitted from filter/toggle |
| **DEF-013** | **P2** | Admin | `AdminUsersPage.jsx:105-108`, `AdminJobsPage.jsx:273-305`, `AdminDashboard.jsx:448` | Un-debounced search in `AdminUsersPage`; no search bar in `AdminJobsPage`; `AdminDashboard` `Review` link omits `?jobId=` |
| **DEF-014** | **P2** | Student / Recruiter | `StudentJobsPage.jsx:238-243`, `StudentApplicationsPage.jsx:95-103`, `RecruiterApplicantsPage.jsx:296-321` | Client-only filters hide pagination when current page filters to 0 rows despite `totalPages > 1` |
| **DEF-015** | **P2** | Student | `StudentDashboard.jsx:654, 672` | `BarDistributionChart` omits `item.matchScore`, rendering `0%` when `ranking.overallScore` is absent |
| **DEF-016** | **P2** | Student | `StudentJobsPage.jsx:56-112, 308, 658` | `RadarSkillChart` plots synthetic `90/15/100/70/85/10` values for boolean skill match; 0-resume gate blocks reading `Role Description` |
| **DEF-017** | **P2** | Admin / Recruiter | `ConfirmationDialog.jsx:132`, `RecruiterApplicantsPage.jsx:332-344` | Invalid HTML: `<label>`/`<textarea>` nested inside `<p>` (`Admin*`); `<p>` nested inside `<button>` (`RecruiterApplicantsPage`) |
| **DEF-018** | **P2** | All | `DataTable.jsx:86-94`, `App.jsx:26-63`, `AuthContext.jsx:39-61` | Clickable `<tr>` lacks keyboard/ARIA handlers; `RouteErrorBoundary` doesn't reset on route change; `hydrate()` logs out on 500/network errors |
| **DEF-019** | **P2** | All | `AppLayout.jsx` + 32 files in `frontend/src/` | Duplicated primary CTAs (`AppLayout` vs `PageHeader`); 32 files retain legacy `#181821`/`#292938`/`#F4F4F8`/`#8E92A4` tokens |
| **DEF-020** | **P3** | All | `FilterToolbar.jsx`, `StudentDashboard.jsx:228`, `AdminAnalyticsPage.jsx`, `RecruiterJobsPage.jsx` | Static `filter-${key}` IDs; residual `->` arrow on `Explore Jobs`; `uppercase` header drift; missing `aria-live` on count badges & `aria-busy` on spinners |

---

## Key Defect Details & Recommended Corrections

- **DEF-001 (Recruiter AI Match 400 Error):**
  - *Reproduce:* Login as Recruiter → `/recruiter/applicants` → Click `Inspect` (`09-recruiter-applicants-1440x900.png`).
  - *Expected:* Candidate compatibility score refreshes or degrades gracefully on 503.
  - *Actual:* `Request validation failed.` (HTTP 400) because `jobId` resolves to `{ _id, title, ... }` instead of `app.jobId?._id || app.jobId`.
  - *Fix:* Extract `const jobId = app.job?._id || app.jobId?._id || app.jobId;` and `const studentId = app.student?._id || app.studentId?._id || app.studentId;`.
- **DEF-002 (Generic `"Role"` / `"Candidate"` / `"Campus Partner"` Labels):**
  - *Reproduce:* View `Recent Applications` (`02-student-dashboard-1440x900.png`), `My Applications` (`06-student-applications-1440x900.png`), `Recent Applicants` (`07-recruiter-dashboard-1440x900.png`), or `Applicant Review` (`09-recruiter-applicants-1440x900.png`).
  - *Fix:* Read `app.jobId?.title || app.job?.title || app.jobTitle` and `app.jobId?.companyName || app.job?.companyName`; for recruiter applicant names, read populated `studentId?.fullName` (if contract/service populates it) or hydrate from `studentProfile` cache cleanly without displaying misleading `"Candidate"`/`"Role"` placeholders when `jobId.title` is already present.
- **DEF-003 (`StudentProfilePage` Skill Save & Label Binding):**
  - *Fix:* Use `<FormField id="skillInput">` render-prop `(a11yProps) => <input {...a11yProps} ... />`, and compute merged `nextSkills` synchronously inside `handleSubmit` before calling `studentApi.updateProfile`.
- **DEF-006 (`ActivityTimeline` `"Unknown time"` & Missing Score Snapshot):**
  - *Fix:* In `ActivityTimeline.jsx`, resolve `event.timestamp || event.changedAt`; in `StudentApplicationsPage.jsx`, resolve `row.matchScoreSnapshot ?? row.matchScore ?? row.rankingSnapshot?.overallScore`.
- **DEF-007 (`AdminAnalyticsPage` Funnel Math):**
  - *Fix:* Share a single `buildCumulativeFunnelStages(statusCounts)` helper between `AdminDashboard.jsx` and `AdminAnalyticsPage.jsx`.
- **DEF-009 (Stacked Overlay Focus & `Escape` Collision):**
  - *Fix:* Track an overlay stack (or close/pause `SlideOverDrawer` `Escape`/`inert` while a child `ConfirmationDialog` is open).
