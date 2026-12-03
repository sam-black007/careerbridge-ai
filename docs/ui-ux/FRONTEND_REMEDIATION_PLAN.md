# CareerBridge AI — Frontend Remediation Plan

> **Scope:** Prioritized correction plan derived from `FRONTEND_DEFECT_REGISTER.md`. No source files have been modified yet; awaits approval.

---

## Wave 1 — Shared Contracts, Overlays & Primitives (Low Regression Risk, High Leverage)
1. **Shared Data Helpers (`frontend/src/utils/formatters.js` or `domainHelpers.js`):**
   - Extract `getApplicationJobTitle(app)`, `getApplicationCompany(app)`, `getApplicationScore(app)`, and `extractEntityId(val)` (`val?._id || val?.id || (typeof val === 'string' ? val : null)`) to eliminate `DEF-001`, `DEF-002`, `DEF-006`, `DEF-015`.
   - Extract `buildCumulativeFunnelStages(statusCounts)` to eliminate `DEF-007`.
2. **Chart & Timeline Fixes:**
   - `ActivityTimeline.jsx`: Read `event.timestamp || event.changedAt` (`DEF-006`).
3. **Overlay & A11y Core (`Modal.jsx`, `SlideOverDrawer.jsx`, `ConfirmationDialog.jsx`, `DataTable.jsx`, `AppLayout.jsx`):**
   - Implement lightweight overlay stack / z-layer manager so `ConfirmationDialog` over `SlideOverDrawer` traps focus properly and `Escape` closes only the top-most layer (`DEF-009`).
   - Add a dedicated `children` / `formSlot` outside `<p id={descId}>` in `ConfirmationDialog.jsx` (`DEF-017`).
   - Remove duplicate top-bar primary CTA from `AppLayout.jsx` (`DEF-019`) and add keyboard support (`tabIndex={0}`, `Enter`/`Space`) to clickable `DataTable` rows (`DEF-018`).
   - Fix `RouteErrorBoundary` path reset & generic error messaging (`App.jsx`) + `AuthContext.hydrate()` non-401 handling (`DEF-018`).

## Wave 2 — Parallel Role-Portal Corrections (3 Disjoint Writers)
- **Track A — Student Portal (`StudentDashboard`, `StudentProfilePage`, `StudentResumePage`, `StudentJobsPage`, `StudentApplicationsPage`):**
  - `StudentDashboard.jsx`: Fallback to `jobApi.listJobs({ eligibleOnly: 'true' })` when `aiApi.getRecommendations` returns empty (`DEF-005`), fix `BarDistributionChart` score lookup (`DEF-015`), use shared application helpers (`DEF-002`), and remove `→` on `Explore Jobs` (`DEF-020`).
  - `StudentProfilePage.jsx`: Convert `skillInput` `<FormField>` to render-prop and flush `skillDraft` synchronously on submit (`DEF-003`).
  - `StudentResumePage.jsx`: Read `resume.fileName` (`DEF-010`), wire `My Resumes` pagination (`DEF-010`), migrate `Analysis History` to `DataTable`, and surface errors (`DEF-011`).
  - `StudentJobsPage.jsx`: Clear `?jobId=` after opening (`DEF-008`), allow reading `Role Description` with 0 resumes (`DEF-016`), replace synthetic `90/15` radar coordinates (`DEF-016`), and avoid masking fetch errors as `0 resumes` (`DEF-008`).
  - `StudentApplicationsPage.jsx`: Use shared job/score helpers (`DEF-002`, `DEF-006`).
- **Track B — Recruiter Portal (`RecruiterDashboard`, `RecruiterProfilePage`, `RecruiterJobsPage`, `RecruiterApplicantsPage`):**
  - `RecruiterDashboard.jsx`: Use shared application job/score helpers (`DEF-002`).
  - `RecruiterJobsPage.jsx`: Add `openingsCount` numeric field to modal (`DEF-012`), debounce search 300ms, add `paused`/`filled` status support (`DEF-012`), and avoid forcing `'pending'` on transient profile fetch errors (`DEF-008`).
  - `RecruiterApplicantsPage.jsx`: Extract string `jobId` & `studentId` (`DEF-001`), rethrow errors in `executeTransition` (`DEF-004`), add rejection note input in `ConfirmationDialog` (`DEF-004`), fix `<p>` inside `<button>` (`DEF-017`), and add `AbortController`/sequence guard on drawer loads.
- **Track C — Admin Portal & Token Unification (`AdminDashboard`, `AdminUsersPage`, `AdminJobsPage`, `AdminAnalyticsPage` + shared components):**
  - `AdminAnalyticsPage.jsx`: Switch `PipelineFunnel` to `buildCumulativeFunnelStages(statusCounts)` (`DEF-007`) and show hero loading state on re-filter.
  - `AdminUsersPage.jsx` & `AdminJobsPage.jsx`: Debounce user search 300ms, add search bar to `AdminJobsPage`, deep-link `?jobId=` from `AdminDashboard` `Review` (`DEF-013`), and move audit `<textarea>` out of `<p>` (`DEF-017`).
  - Unify legacy `#181821`/`#292938`/`#F4F4F8`/`#8E92A4` tokens across the 32 drifting files (`DEF-019`).

## Wave 3 — Regression Tests & Browser Re-Verification
- Add Vitest unit tests for `extractEntityId`, `buildCumulativeFunnelStages`, `ActivityTimeline` (`changedAt`), and `StudentProfilePage` skill submission.
- Re-run `backend`: `npm.cmd test`, `frontend`: `npm.cmd test` + `npm.cmd run build`, and re-execute the 3-role Edge Playwright E2E suite verifying 0 HTTP 400s, real job/candidate names, valid timestamps, and clean accessibility checks.
