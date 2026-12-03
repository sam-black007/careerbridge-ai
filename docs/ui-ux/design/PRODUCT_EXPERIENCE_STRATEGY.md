# CareerBridge AI — Product Experience Strategy (Phase 3)

**Document ID:** `P3-S1-01-STRATEGY`  
**Status:** Draft for Stage 1–2 Design & Implementation  
**Scope:** SaaS Product Experience Strategy & Frontend UX Audit (`frontend/src/**`)  
**Frozen Guardrails:** Preserves all existing REST API contracts (`docs/contracts/API_CONTRACT.md`), RBAC (`docs/contracts/AUTHORIZATION_MATRIX.md`), and deterministic eligibility vs. AI ranking separation (`AGENTS.md` §4).

---

## 1. Current State UX & Visual Audit (`frontend/src/`)

An audit of `frontend/src/App.jsx`, `frontend/src/components/` (8 shared components), and `frontend/src/pages/` (15 pages) confirms that Phase 2 delivered a functional, accessible baseline using React 18, Tailwind CSS, and `lucide-react`. However, several structural, usability, and visual inconsistencies prevent it from feeling like a cohesive, high-trust enterprise SaaS platform.

### 1.1 Inventory of Current Screens

| Role / Surface | Route | Component | Primary Purpose |
|---|---|---|---|
| **Public / Auth** | `/` | `RootRedirect` | Redirects to `/login` or `roleHomePath` |
| **Public / Auth** | `/login` | `LoginPage.jsx` | Email/password sign-in + session banner |
| **Public / Auth** | `/register` | `RegisterPage.jsx` | Student / Recruiter self-registration |
| **Public / Auth** | `/unauthorized`, `*` | `UnauthorizedPage`, `NotFoundPage` | 403 / 404 fallback cards |
| **Student** | `/student/dashboard` | `StudentDashboard.jsx` | Readiness banner, 4 KPIs, top 5 matches, recent apps |
| **Student** | `/student/profile` | `StudentProfilePage.jsx` | Academic profile form (degree, branch, CGPA, skills) |
| **Student** | `/student/resume` | `StudentResumePage.jsx` | PDF upload (≤5 MB), resume list, AI extraction view |
| **Student** | `/student/jobs` | `StudentJobsPage.jsx` | Job search/filters, eligibility + match badges, Skill-Gap drawer |
| **Student** | `/student/applications` | `StudentApplicationsPage.jsx` | Applications `DataTable` with withdraw action |
| **Recruiter** | `/recruiter/dashboard` | `RecruiterDashboard.jsx` | Verification banner, 4 KPIs, recent jobs & applicants |
| **Recruiter** | `/recruiter/profile` | `RecruiterProfilePage.jsx` | Company profile form + verification status badge |
| **Recruiter** | `/recruiter/jobs` | `RecruiterJobsPage.jsx` | Jobs `DataTable` + Create/Edit job modal |
| **Recruiter** | `/recruiter/applicants` | `RecruiterApplicantsPage.jsx` | Applicants `DataTable` + stage transitions |
| **Admin** | `/admin/dashboard` | `AdminDashboard.jsx` | 5 platform KPIs + 3 quick-link cards |
| **Admin** | `/admin/users` | `AdminUsersPage.jsx` | User search/role filter + Activate/Suspend |
| **Admin** | `/admin/jobs` | `AdminJobsPage.jsx` | Job moderation queue (Approve/Flag/Remove) |
| **Admin** | `/admin/analytics` | `AdminAnalyticsPage.jsx` | Overall rate, branch table, funnel list, skill chips |

### 1.2 Observed Usability Gaps & Visual Inconsistencies

1. **Missing Page Headers & Breadcrumbs:** `AppLayout.jsx` renders a static portal title (`Student Portal`, `Recruiter Portal`, `Placement Cell Admin`) in the sticky top bar. Inner pages render their own `<h2>` headers—except `StudentDashboard.jsx` and `RecruiterDashboard.jsx`, which omit page headings entirely and start directly with banners/KPIs.
2. **Misleading KPI Counts on Dashboards:**
   - `StudentDashboard.jsx` displays `Eligible Matches` using `matches.length` from a `limit: 5` request, capping the displayed KPI at `5` even when more matches exist.
   - `RecruiterDashboard.jsx` displays `Recent Applicants` using `applicants.length` from a `limit: 10` request.
3. **Missing Destructive/Irreversible Action Confirmations:**
   - `StudentResumePage.jsx` deletes resumes immediately on click without confirmation.
   - `StudentApplicationsPage.jsx` withdraws applications immediately without confirmation.
   - `AdminUsersPage.jsx` suspends/activates users immediately, and `AdminJobsPage.jsx` executes `Approve` / `Flag` / `Remove` without confirmation or optional moderation reason.
4. **Incomplete Filtering & Pagination Parity:**
   - `StudentJobsPage.jsx` has no pagination controls (hardcoded `page: 1, limit: 20`) and no sort selector.
   - `StudentApplicationsPage.jsx` has pagination but no status filter or search.
   - `RecruiterJobsPage.jsx` has pagination but no status filter or search.
   - `RecruiterApplicantsPage.jsx` filters `eligibilityFilter` client-side on the current 20-row page and lacks a job-posting filter or candidate detail drawer to inspect AI match breakdowns.
5. **Modal & Drawer Accessibility Gaps:**
   - `AppLayout.jsx` (mobile drawer) and `NotificationBell.jsx` support `Escape` key and backdrop click-to-close, but the `Skill-Gap Analysis` drawer in `StudentJobsPage.jsx` and the `Create/Edit Job` modal in `RecruiterJobsPage.jsx` do not handle `Escape`, backdrop click, or focus trapping.
6. **Inconsistent Container Widths & Filter Bar Styling:**
   - `StudentProfilePage.jsx` (`max-w-3xl`) and `RecruiterProfilePage.jsx` (`max-w-2xl`) use narrow centered containers, while all other pages span `max-w-7xl`.
   - `AdminUsersPage.jsx` and `AdminJobsPage.jsx` use `py-1.5` inputs without leading search icons or unified focus-ring tokens, whereas `StudentJobsPage.jsx` uses `py-2` inputs with icons and `focus:ring-[#8275FF]/25`.
7. **Analytics & Data Visualization Gap:**
   - `AdminAnalyticsPage.jsx` renders raw tables and plain lists for `Placement by Branch` and `Application Funnel` with no visual bar/progress indicators or comparative rate percentages.
8. **Mobile Ergonomics:**
   - `DataTable.jsx` relies solely on horizontal scrolling (`overflow-x-auto`) on narrow viewports.
   - `NotificationBell.jsx` uses a fixed `w-80` popover anchored `right-0`, risking horizontal overflow on `< 360px` viewports.

---

## 2. SaaS Product Experience Strategy

### 2.1 Core Positioning & Aesthetic Direction
CareerBridge AI serves three distinct personas inside a university placement ecosystem: **Students** (high-clarity career readiness and job matching), **Recruiters** (high-throughput pipeline triage and fair screening), and **Placement Cell Admins** (governance, compliance, and institutional analytics).

- **Visual Personality:** High-contrast, precision **Carbon Noir** dark-mode SaaS (`#0B0B10` Carbon Black canvas, `#181821` Graphite elevated surfaces with `1px` `#292938` Slate borders, `#8275FF` Violet Blue primary actions, `#FF792F` Neon Orange high-signal alerts/warnings, `#C5C7D0` Silver secondary metadata, and **tabular monospace (`font-mono tabular-nums`)** for all scores, CGPAs, packages, and counts). The **Placement Cell Admin** portal is rendered as a **governance-dense Carbon Noir console**, visually distinct from the Student and Recruiter portals.
- **Zero Dark-Pattern / Zero-Fabrication AI UX:** Every AI-assisted surface (Resume Extraction, Job Recommendations, Skill-Gap Analysis) must visually communicate:
  1. **Groundedness:** Extracted skills/education reflect only the uploaded PDF.
  2. **Graceful Degradation:** When Gemini is unavailable (`503`/`429`), non-AI workflows (manual profile editing, browsing open jobs, applying, managing pipelines) remain 100% functional with a non-blocking `warning` banner.

### 2.2 Non-Negotiable Architectural & Fairness Pillars

1. **Deterministic Eligibility vs. AI Ranking Separation:**
   - **Hard Eligibility Gate** (degree, branch, CGPA, active backlogs, graduation year, required skills, work authorization) is ALWAYS rendered as an explicit, deterministic status (`Eligible` / `Not Eligible`) with pass/fail criteria visibility.
   - **Soft AI Match Score** (`0–100%`) is ALWAYS rendered in a separate visual badge/meter—never merged into a single opaque "fit" number, and never used to override hard ineligibility.
   - **Protected Attributes Exclusion:** Candidate review surfaces (`RecruiterApplicantsPage`) never display or rank by age, gender, race, religion, nationality, or marital status.
2. **Strict Role-Based Access Control (RBAC):**
   - Navigation, quick actions, and route guards strictly enforce `student`, `recruiter`, and `admin` boundaries per `AUTHORIZATION_MATRIX.md`.
   - Recruiter verification state (`verificationStatus !== 'verified'`) is surfaced clearly on both dashboard and job-posting workflows.
3. **API Contract Preservation:**
   - All UI/UX upgrades operate strictly on top of existing endpoints in `frontend/src/api/*.js` (`auth`, `student`, `recruiter`, `job`, `application`, `ai`, `admin`, `notification`) without altering request/response schemas.

### 2.3 Experience Principles for Stage 2–4 Implementation

| Principle | Concrete UX Standard |
|---|---|
| **1. Progressive Disclosure** | Keep tables scannable; move dense details (AI skill-gap breakdown, candidate match explanation, full job description) into accessible slide-over drawers (`Sheet`). |
| **2. Guided Readiness** | Students see a clear readiness checklist (Academic Profile + PDF Resume + AI Extraction) until complete; Recruiters see Verification Status + First Job CTA. |
| **3. Safe State Transitions** | Destructive or irreversible actions (Delete Resume, Withdraw Application, Suspend User, Flag/Remove Job, Reject Candidate) require explicit `role="alertdialog"` confirmation modals. |
| **4. Unified Filter & Table Toolbar** | Every list/table view shares a standardized toolbar (Search with icon, Role/Status/Eligibility selects, Clear Filters pill, Result count, and Pagination). |
| **5. Accessible by Default** | Full keyboard navigation, `Escape` to close all drawers/modals, `focus-visible` rings, `aria-live` status regions, and WCAG 2.2 AA contrast. |
