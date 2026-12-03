# Recruiter Experience Design Specification — CareerBridge AI

**Task ID:** `CN-03` (Carbon Noir Pivot + Stage 3 Audit Fixes)  
**Status:** Design Specification (Updated)  
**Target Role:** `recruiter` (`ROLES.RECRUITER`)  
**Scope:** End-to-end Recruiter Portal UX covering `Recruiter Dashboard`, `Recruiter Profile`, `Job Creation & Editing`, `Job Management`, `Candidate Discovery & Profiles`, and `Application Management` (`Candidate Management`).  
**Reference Guardrails:**
- [DESIGN_DIRECTION.md](file:///c:/Users/samjo/Downloads/projedct/docs/ui-ux/design/DESIGN_DIRECTION.md)
- [PRODUCT_EXPERIENCE_STRATEGY.md](file:///c:/Users/samjo/Downloads/projedct/docs/ui-ux/design/PRODUCT_EXPERIENCE_STRATEGY.md)
- [INFORMATION_ARCHITECTURE.md](file:///c:/Users/samjo/Downloads/projedct/docs/ui-ux/design/INFORMATION_ARCHITECTURE.md)
- [API_CONTRACT.md](file:///c:/Users/samjo/Downloads/projedct/docs/contracts/API_CONTRACT.md)
- [AI_OUTPUT_CONTRACT.md](file:///c:/Users/samjo/Downloads/projedct/docs/contracts/AI_OUTPUT_CONTRACT.md)
- [DATABASE_SCHEMA.md](file:///c:/Users/samjo/Downloads/projedct/docs/contracts/DATABASE_SCHEMA.md)
- [AUTHORIZATION_MATRIX.md](file:///c:/Users/samjo/Downloads/projedct/docs/contracts/AUTHORIZATION_MATRIX.md)

---

## 0. Recruiter Portal Navigation, Carbon Noir Theme & Global Shell

The Recruiter Portal uses a **Carbon Noir** dark-mode visual system—engineered as a data-dense, pipeline-focused operational workspace visually distinct from the Student portal:

- **Carbon Noir Palette (No Lavender):**
  - **Canvas Background:** `#0B0B10` (Carbon Black)
  - **Primary Surface (Cards, Tables, Sidebar, Topbar, Modals, Drawers):** `#181821` (Graphite)
  - **Elevated / Muted Surface & Hairlines (Inputs, Table Headers, Hover States, Borders):** `#292938` (Slate)
  - **Primary Brand & Interactive Accent:** `#8275FF` (Violet Blue — primary CTAs, active navigation indicator, focus rings, AI match progress bars; hover `#6E60F5`, subtle tint `rgba(130, 117, 255, 0.14)` on `#181821` — **no lavender** tints or backgrounds)
  - **High-Signal Pipeline Accent:** `#FF792F` (Neon Orange — urgent pipeline alerts, pending verification warnings, high-priority triage callouts)
  - **Typography Ink:** `#F4F5F7` (crisp off-white for primary headings, names, KPI values) and `#C5C7D0` (Silver for secondary copy, metadata, table headers, icons)
- **Global Shell (`AppLayout.jsx`, `max-w-7xl` content container on `#0B0B10` canvas):**
  - **Sidebar Groups (`240px` compact fixed on `lg >= 1024px`, `#181821` Graphite with `1px` `#292938` Slate right border; slide-over drawer on `< 1024px`):**
    - **Overview:** `Dashboard` (`/recruiter/dashboard`)
    - **Organization:** `Company Profile` (`/recruiter/profile`)
    - **Hiring Pipeline:** `Job Postings` (`/recruiter/jobs`), `Applicant Review` (`/recruiter/applicants`)
  - **Topbar (`56px` sticky `#181821` Graphite, `1px` `#292938` bottom border):** Dynamic breadcrumb (`Recruiter / <Screen>`), primary quick action (`+ New Job Posting` → `/recruiter/jobs?action=create` in `#8275FF`), `NotificationBell`, and `Recruiter` role badge (`#292938` surface, `#C5C7D0` text).
- **Fairness & AI Guardrail (Global):** Recruiter surfaces **never** display or rank by protected personal attributes (age, gender, race, religion, nationality, marital status). Hard eligibility (`Eligible` / `Ineligible`) is always visually primary and strictly separated from soft AI match scores (`%`).

---

## 1. Major Visual-Reference Screen: Recruiter Dashboard

### 1.1 Screen Name and User Role
- **Screen Name:** `Recruiter Dashboard` (`RecruiterDashboard.jsx`)
- **Route:** `/recruiter/dashboard`
- **Topbar Breadcrumb:** `Recruiter / Dashboard`
- **User Role:** `recruiter` (`ROLES.RECRUITER` only; `student` and `admin` redirected to `/unauthorized`)
- **Purpose:** Give recruiters an immediate, data-dense operational snapshot of organization verification status, accurate hiring pipeline totals, active job postings, and recent applicants requiring triage.

### 1.2 Layout and Component Hierarchy (with ASCII Wireframe)

```text
+---------------------------------------------------------------------------------------------------+
| [Skip to main content]                                                                            |
+-----------------------+---------------------------------------------------------------------------+
| SIDEBAR (240px, lg)   | TOPBAR (56px sticky, #181821): Recruiter / Dashboard  [+ New Job] [Bell]  |
| #181821 / #292938     +---------------------------------------------------------------------------+
| - CareerBridge AI     | MAIN CONTENT (#0B0B10, max-w-7xl, p-4 sm:p-5, space-y-4)                  |
| - [Recruiter]         |                                                                           |
|                       | +-----------------------------------------------------------------------+ |
| Overview              | | PAGE HEADER                                                           | |
| > Dashboard (active)  | | Recruiter Dashboard                       [Company Profile] [+ New Job] | |
|   (#8275FF indicator) | | Hiring pipeline, active roles, and applicants awaiting triage.          | |
| Organization          | +-----------------------------------------------------------------------+ |
|   Company Profile     |                                                                           |
|                       | +-----------------------------------------------------------------------+ |
| Hiring Pipeline       | | VERIFICATION BANNER (conditional: profile.verificationStatus !== 'verified')|
|   Job Postings        | | [AlertTriangle #FF792F] Verification Pending / Rejected / Suspended     | |
|   Applicant Review    | | (Displays rejectionReason when 'rejected')    [Complete Profile ->]   | |
|                       | +-----------------------------------------------------------------------+ |
|                       |                                                                           |
|                       | +----------------+ +----------------+ +----------------+ +--------------+ |
|                       | | KPI 1          | | KPI 2          | | KPI 3          | | KPI 4        | |
|                       | | ACTIVE JOBS    | | TOTAL APPS     | | PENDING REVIEW | | SHORTLISTED  | |
|                       | | 4              | | 128            | | 42             | | 19           | |
|                       | | Open roles     | | Across all jobs| | Status: Applied| | In pipeline  | |
|                       | +----------------+ +----------------+ +----------------+ +--------------+ |
|                       |                                                                           |
|                       | +----------------------------------+ +----------------------------------+ |
|                       | | [Briefcase] Your Job Postings    | | [Users] Recent Applicants        | |
|                       | |                  Manage jobs ->  | |                  Review all ->   | |
|                       | |----------------------------------| |----------------------------------| |
|                       | | Software Engineer Intern         | | Aarav Sharma                     | |
|                       | | Bengaluru · Deadline 15 Dec 2026 | | Software Engineer Intern         | |
|                       | |                         [Open]   | | [Eligible] Match: 88%  [Applied] | |
|                       | |----------------------------------| |----------------------------------| |
|                       | | Backend Developer (full_time)    | | Priya Nair                       | |
|                       | | Remote · Deadline 22 Dec 2026    | | Backend Developer                | |
|                       | |                        [Draft]   | | [Eligible] Match: 81% [Shortlist]| |
|                       | |----------------------------------| |----------------------------------| |
|                       | | Data Analyst                     | | Rohan Verma                      | |
|                       | | Hyderabad · Deadline 30 Dec 2026 | | Data Analyst                     | |
|                       | |                       [Closed]   | | [Ineligible] Match: -- [Applied] | |
|                       | +----------------------------------+ +----------------------------------+ |
+-----------------------+---------------------------------------------------------------------------+
```

**Component Hierarchy:**
1. `AppLayout` (Carbon Noir shell: `#181821` sidebar & topbar, `#0B0B10` main canvas)
2. `PageHeader` (`h1` "Recruiter Dashboard", subtitle in `#C5C7D0`, secondary link to `/recruiter/profile`, primary CTA `+ New Job Posting` in `#8275FF`)
3. `VerificationBanner` (shown whenever `profile?.verificationStatus !== 'verified'`; renders tailored copy and severity for `'pending'`, `'rejected'` with `profile.rejectionReason`, and `'suspended'`)
4. `KpiGrid` (4 compact `StatCard`s on `#181821` Graphite with `1px` `#292938` Slate border using `pagination.total` from dedicated count queries)
5. `TwoColumnPanels` (`grid-cols-1 lg:grid-cols-2 gap-4`):
   - `RecentJobsPanel` (up to 5 recent jobs with `StatusBadge` and `Manage jobs ->` link to `/recruiter/jobs`)
   - `RecentApplicantsPanel` (up to 5 recent applicants with separate `Eligible`/`Ineligible` `StatusBadge` from `eligibilitySnapshot.isEligible`, `Match: XX%` or `--` monospace score from `matchScoreSnapshot`, application `StatusBadge`, and `Review all ->` link to `/recruiter/applicants`)

### 1.3 Typography and Colors (Carbon Noir)
- **Canvas & Surfaces:** Page background `#0B0B10` (Carbon Black), cards `#181821` (Graphite) with `1px` `#292938` (Slate) border and `rounded-lg`. Hover row highlight `#292938`.
- **Page Title (`h1`):** `Inter`, `1.5rem` (`24px`), `font-bold` (`700`), `-0.02em` tracking, `#F4F5F7`.
- **Panel Headings (`h2`):** `Inter`, `0.9375rem`–`1rem` (`15px–16px`), `font-semibold` (`600`), `#F4F5F7`, paired with `16px` `lucide-react` icons (`Briefcase`, `Users`) in `#8275FF` (Violet Blue).
- **KPI Labels & Metadata:** `Inter`, `0.75rem` (`12px`), `font-medium` (`500`), uppercase `tracking-wider`, `#C5C7D0` (Silver).
- **KPI Values & Match Scores:** `JetBrains Mono`, `1.5rem` (`24px`) for KPIs and `0.75rem`–`0.875rem` for inline match scores, `font-semibold` (`600`), `tabular-nums`, `#F4F5F7`.
- **Primary CTA (`+ New Job Posting`):** `#8275FF` (Violet Blue) fill, `#FFFFFF` text, hover `#6E60F5`, `h-9` (`36px` compact density) / `h-10` on mobile, `focus-visible:ring-2 focus-visible:ring-[#8275FF]`.
- **High-Signal Pipeline Accent (`#FF792F` Neon Orange):** Used for `Pending Verification` / `Pending Review` callouts, urgent deadline indicators, and warning banner icons/borders.
- **Semantic Status Badges (always icon + text, never color alone, dark-surface calibrated for `>= 4.5:1` contrast):**
  - `Open` / `Eligible` / `Verified`: `#34D399` (`emerald-400`) text/icon on `rgba(16, 185, 129, 0.14)` with `rgba(52, 211, 153, 0.3)` border
  - `Pending Verification` / `Pending Review` / `Draft` / `Applied`: `#FF792F` (Neon Orange) text/icon on `rgba(255, 121, 47, 0.14)` with `rgba(255, 121, 47, 0.35)` border
  - `Ineligible` / `Rejected` / `Suspended`: `#F87171` (`red-400`) text/icon on `rgba(239, 68, 68, 0.14)` with `rgba(248, 113, 113, 0.35)` border
  - `Closed` / `Withdrawn`: `#C5C7D0` (Silver) text/icon on `#292938` (Slate) with `#3A3A4F` border
  - `AI Match %`: `#8275FF` (Violet Blue) accent text/bar, visually subordinate to `Eligible`/`Ineligible` badge.

### 1.4 Responsive Behavior
- **Mobile (`375px`):**
  - Sidebar hidden behind topbar hamburger trigger; opens as `#181821` slide-over drawer.
  - `PageHeader` stacks title above full-width `+ New Job Posting` CTA (`h-10`).
  - `KpiGrid`: `grid-cols-1` (4 stacked cards, `gap-3`).
  - `TwoColumnPanels`: `grid-cols-1` (Recent Jobs stacked above Recent Applicants); each list item wraps badges cleanly without horizontal overflow.
- **Tablet (`768px` / `md`–`sm`):**
  - Sidebar remains in drawer until `1024px`.
  - `KpiGrid`: `sm:grid-cols-2` (2×2 grid).
  - `TwoColumnPanels`: `grid-cols-1`.
- **Desktop (`1024px`–`1440px` / `lg`–`xl`):**
  - Persistent `240px` left sidebar + `max-w-7xl` main workspace.
  - `KpiGrid`: `lg:grid-cols-4` (4 equal columns).
  - `TwoColumnPanels`: `lg:grid-cols-2` (side-by-side 50/50 split).

### 1.5 Key Interactions
- **Verification Gate Awareness (`profile.verificationStatus !== 'verified'`):**
  - `'pending'`: Non-blocking Neon Orange (`#FF792F`) warning banner linking to `/recruiter/profile` (`Complete Profile ->`). Publishing jobs is disabled (draft-only) until verified.
  - `'rejected'`: High-visibility alert banner displaying `profile.rejectionReason` and linking to `/recruiter/profile` to update organization details.
  - `'suspended'`: Alert banner informing the recruiter their account is suspended by the Placement Cell.
- **Direct Navigation Shortcuts:**
  - Clicking `+ New Job Posting` navigates to `/recruiter/jobs?action=create` (opens the Create Job modal immediately).
  - Clicking `Manage jobs ->` navigates to `/recruiter/jobs`.
  - Clicking `Review all ->` navigates to `/recruiter/applicants`.
  - Clicking a job row in `Your Job Postings` navigates to `/recruiter/applicants?jobId=<jobId>`.
  - Clicking a candidate row in `Recent Applicants` navigates to `/recruiter/applicants?applicationId=<id>` to open the Candidate Detail Drawer.
- **KPI Accuracy:** KPIs reflect true server totals via `pagination.total` rather than array `.length` of a truncated page.

### 1.6 Data Requirements
- **Endpoints Used (all `recruiter` role, scoped to `req.user.id`):**
  - `GET /api/v1/recruiters/profile` — Fetches `companyName`, `designation`, `verificationStatus`, `rejectionReason` (handles `404` gracefully as unconfigured profile).
  - `GET /api/v1/jobs?page=1&limit=5` — Populates `Your Job Postings` list.
  - `GET /api/v1/jobs?page=1&limit=1&status=open` — Provides exact `pagination.total` for **Active Jobs** KPI.
  - `GET /api/v1/applications?page=1&limit=5` — Populates `Recent Applicants` list and provides exact `pagination.total` for **Total Applicants** KPI.
  - `GET /api/v1/applications?page=1&limit=1&status=applied` — Provides exact `pagination.total` for **Pending Review** KPI.
  - `GET /api/v1/applications?page=1&limit=1&status=shortlisted` — Provides exact `pagination.total` for **Shortlisted** KPI.
- **Protected Attributes Rule:** Dashboard applicant cards render only `student.fullName`, `job.title`, `eligibilitySnapshot.isEligible`, `matchScoreSnapshot`, and `status`. Zero protected attributes (age, gender, race, religion, nationality, marital status) are requested or displayed.

### 1.7 Loading, Empty, and Error States
- **Loading State:** `LoadingSkeleton variant="page"` using `#292938` pulse blocks on `#181821` cards (`aria-busy="true"`, `aria-label="Loading recruiter dashboard"`).
- **Empty States:**
  - **No Jobs (`jobs.length === 0`):** `EmptyState` inside `Your Job Postings` with `Briefcase` icon, `"No job postings yet"`, `"Create a job posting with clear hard eligibility criteria."`, and primary CTA `"Create First Job"` → `/recruiter/jobs?action=create`.
  - **No Applicants (`applicants.length === 0`):** `EmptyState` inside `Recent Applicants` with `Users` icon, `"No applicants yet"`, `"Applicants will appear here once students apply to your open jobs."`.
- **Error State:** `ErrorBanner` (`role="alert"`) above the KPI grid with human-readable message and `Retry` button calling `loadData()`. Partial failures via `Promise.allSettled` still render fulfilled sections while surfacing an alert for failed calls.

---

## 2. Major Visual-Reference Screen: Candidate Management (`Applicant Review`)

*(Covers `Application Management` and integrated `Candidate Discovery & Profiles` drawer on `/recruiter/applicants`)*

### 2.1 Screen Name and User Role
- **Screen Name:** `Applicant Review` (`RecruiterApplicantsPage.jsx`)
- **Route:** `/recruiter/applicants`
- **Topbar Breadcrumb:** `Recruiter / Applicants`
- **User Role:** `recruiter` (`ROLES.RECRUITER`; recruiters may only view applications and student profiles for applicants who applied to jobs where `job.recruiterId === req.user.id`).
- **Purpose:** Enable fair, high-throughput candidate triage across job postings—strictly separating deterministic hard eligibility from soft AI match scores, supporting full candidate profile inspection in a slide-over drawer, and enforcing valid `APPLICATION_TRANSITIONS`.

### 2.2 Layout and Component Hierarchy (with ASCII Wireframe)

```text
+---------------------------------------------------------------------------------------------------+
| TOPBAR (56px sticky, #181821): Recruiter / Applicants                       [+ New Job] [Bell]    |
+---------------------------------------------------------------------------------------------------+
| MAIN CONTENT (#0B0B10, max-w-7xl, p-4 sm:p-5, space-y-4)                                          |
|                                                                                                   |
| +-----------------------------------------------------------------------------------------------+ |
| | PAGE HEADER: Applicant Review                                            Showing 1-20 of 128  | |
| | Review candidates by role, verify hard eligibility, and advance qualified applicants.         | |
| +-----------------------------------------------------------------------------------------------+ |
|                                                                                                   |
| +-----------------------------------------------------------------------------------------------+ |
| | UNIFIED FILTER TOOLBAR (bg-[#181821] border border-[#292938] rounded-lg p-3)                  | |
| | [Job: All My Jobs v] [Status: All v] [Elig (page): All v] [Search (page)...] [Clear]          | |
| +-----------------------------------------------------------------------------------------------+ |
|                                                                                                   |
| +--------------------------------------------------------------+--------------------------------+ |
| | APPLICANTS DATA TABLE (#181821 surface, #292938 dividers)    | CANDIDATE DETAIL DRAWER (Sheet)| |
| |--------------------------------------------------------------| (480px slide-over, #181821)    | |
| | Candidate        | Role       | Elig.     | AI Match| Status |--------------------------------| |
| |------------------|------------|-----------|---------|--------| [X] Aarav Sharma               | |
| | Aarav Sharma     | SWE Intern | [Eligible]| [88%]   |[Applied| B.Tech CSE · Grad 2026         | |
| | B.Tech · CSE     |            |           |         |        | CGPA: 8.74 · Backlogs: 0       | |
| | Actions: [Inspect] [Shortlist] [Reject]                      |--------------------------------| |
| |--------------------------------------------------------------| HARD ELIGIBILITY GATE          | |
| | Priya Nair       | Backend    | [Eligible]| [81%]   |[Short- | [CheckCircle] ELIGIBLE         | |
| | B.Tech · IT      |            |           |         | listed]| - Min CGPA >= 7.0 (8.74) [OK] | |
| | Actions: [Inspect] [Interview] [Reject]                      | - Branch in [CSE, IT]    [OK] | |
| |--------------------------------------------------------------| - Max Backlogs <= 0 (0)  [OK] | |
| | Rohan Verma      | Data Anlst | [Inelig.] | [--]    |[Applied| - Work Auth              [OK] | |
| | B.Tech · ECE     |            |           |         |        |--------------------------------| |
| | Actions: [Inspect] [Shortlist] [Reject]                      | AI MATCH & RANKING (Soft)      | |
| |--------------------------------------------------------------| Overall Score: 88% (completed) | |
| | [<- Prev]  Page 1 of 7 (128 total)                [Next ->]  | Matched Skills: React, Node.js | |
| +--------------------------------------------------------------| Missing Required: TypeScript   | |
|                                                                | Explanation: Grounded summary..| |
|                                                                | [Refresh AI Match]             | |
|                                                                |--------------------------------| |
|                                                                | STAGE TRANSITIONS & HISTORY    | |
|                                                                | Current: Applied               | |
|                                                                | Note: [Optional recruiter note]| |
|                                                                | [Shortlist] [Reject]           | |
|                                                                +--------------------------------+ |
+---------------------------------------------------------------------------------------------------+
```

**Component Hierarchy:**
1. `PageHeader` (`h1` "Applicant Review", subtitle, total result badge from `pagination.total`)
2. `ApplicantFilterToolbar`:
   - `JobPostingSelect` (server-side: populated from `GET /api/v1/jobs?page=1&limit=100`, passes `jobId` query param to `GET /api/v1/applications`)
   - `StatusSelect` (server-side: `All`, `applied`, `shortlisted`, `interview`, `offered`, `rejected`, `withdrawn` — passes `status` query param)
   - `EligibilitySelect` (**current-page client-side filter**: `All`, `Eligible Only`, `Ineligible Only` — filters the currently loaded page via `eligibilitySnapshot.isEligible`, labeled clearly with `"Current page"`)
   - `SearchInput` (**current-page client-side filter**: with leading `Search` icon, filters currently loaded rows by candidate name/branch)
   - `ClearFiltersButton` (visible when any filter is active)
3. `DataTable` (desktop/tablet, compact pipeline row density `py-2.5 px-3`) / `ApplicantCardList` (mobile `< 768px`):
   - Columns: `Candidate`, `Applied Role`, `Hard Eligibility` (`eligibilitySnapshot.isEligible` `StatusBadge` primary), `AI Match` (`matchScoreSnapshot` `tabular-nums` + mini `#8275FF` progress bar, or `--` when `null`), `Stage` (`StatusBadge`), `Applied Date`, `Actions` (`Inspect` button + valid `APPLICATION_TRANSITIONS` buttons)
   - `PaginationControls` (`Prev` / `Next`, `Page X of Y`, `pagination.total`)
4. `CandidateDetailDrawer` (`role="dialog"`, `aria-modal="true"`, `480px` slide-over `Sheet` on `#181821` Graphite):
   - Candidate Academic Summary (`StudentProfile` via `GET /api/v1/students/:studentId`)
   - **Hard Eligibility Gate Card** (explicit pass/fail criteria breakdown from `JobMatchResult.eligibility`: `isEligible`, `ineligibilityReasons[]`, `gateChecks.{ cgpa, branch, backlogs, graduationYear, workAuthorization }`)
   - **AI Match & Ranking Card (`JobMatchResult.ranking` per `AI_OUTPUT_CONTRACT.md`):**
     - `ranking.overallScore` (`0–100%` or `null` when `scoringStatus` is `'skipped_ineligible'` / `'ai_unavailable'`)
     - `ranking.breakdown` (`skillRelevance`, `projectRelevance`, `experienceRelevance`, `educationRelevance`)
     - `ranking.matchedSkills` (chips)
     - `ranking.missingRequiredSkills` (chips)
     - `ranking.explanation` (plain-English grounded rationale)
     - `ranking.scoringStatus` (`completed` | `skipped_ineligible` | `ai_unavailable` | `pending`)
     - `Refresh AI Match` action via `POST /api/v1/ai/jobs/:jobId/match`
   - **Stage Transition & Audit History** (optional `note` input + allowed `APPLICATION_TRANSITIONS` buttons + timeline from `GET /api/v1/applications/:applicationId/progress`)
5. `RejectConfirmDialog` (modal confirmation on `#181821` Graphite before executing `rejected` transition, with optional rejection note).

### 2.3 Typography and Colors (Carbon Noir)
- **Table Headers:** `Inter`, `0.75rem` (`12px`), `font-semibold` (`600`), uppercase `tracking-wider`, `#C5C7D0` (Silver) on `#292938` (Slate) header background.
- **Candidate Name:** `Inter`, `0.875rem` (`14px`), `font-medium` (`500`), `#F4F5F7`.
- **Degree / Branch / Date Metadata:** `Inter`, `0.75rem` (`12px`), `#C5C7D0` (Silver).
- **CGPA, Backlogs, Graduation Year, AI Match %:** `JetBrains Mono`, `font-semibold` (`600`), `tabular-nums`.
- **Hard Eligibility vs. AI Match Visual Separation:**
  - `Eligible` badge: `bg-emerald-500/15 text-emerald-400 border-emerald-400/30` + `CheckCircle2` icon.
  - `Ineligible` badge: `bg-red-500/15 text-red-400 border-red-400/35` + `XCircle` icon.
  - `AI Match %`: Rendered in a **separate column** and **separate drawer card** using `#8275FF` (Violet Blue) progress bar + `font-mono` percentage—never merged into the eligibility badge.
- **Transition Buttons:**
  - Positive progression (`shortlisted`, `interview`, `offered`): `border-[#8275FF]/40 bg-[#8275FF]/15 text-[#F4F5F7] hover:bg-[#8275FF]/25` (primary progression in drawer uses solid `#8275FF` fill with `#FFFFFF` text).
  - Rejection (`rejected`): `border-red-400/35 bg-red-500/15 text-red-400 hover:bg-red-500/25` (triggers confirmation dialog).

### 2.4 Responsive Behavior
- **Mobile (`375px`):**
  - Filter toolbar stacks vertically (`grid-cols-1 gap-3`).
  - `DataTable` switches to stacked `ApplicantCardList` cards on `#181821` (each card shows Candidate Name + Degree/Branch, Role, side-by-side `Eligibility` badge & `AI Match %`, `Status` badge, and full-width `Inspect` + transition buttons with `min-h-[40px]`).
  - `CandidateDetailDrawer` opens full-screen (`w-full inset-0`) with sticky top close bar.
- **Tablet (`768px`):**
  - Filter toolbar uses `grid-cols-2 gap-3`.
  - `DataTable` renders with `overflow-x-auto` and `min-w-[720px]`.
  - `CandidateDetailDrawer` opens as `w-[420px]` right-anchored `Sheet` with `#0B0B10/75` backdrop overlay.
- **Desktop (`1024px`–`1440px`):**
  - Filter toolbar renders in a single horizontal row (`flex-wrap lg:flex-nowrap gap-3`).
  - Full `DataTable` visible without horizontal scroll; `CandidateDetailDrawer` opens as `w-[480px]` right-anchored `Sheet` (`Escape` and backdrop click close, returning focus to the triggering `Inspect` button).

### 2.5 Key Interactions
1. **Job Posting Filter:** Selecting a specific job in `JobPostingSelect` updates `?jobId=<id>` and re-fetches `GET /api/v1/applications?page=1&limit=20&jobId=...` so recruiters can review one role's pipeline at a time. `EligibilitySelect` and `SearchInput` filter only the currently loaded page client-side.
2. **Hard Eligibility vs. AI Ranking Separation:**
   - In the table, `eligibilitySnapshot.isEligible` is primary and `matchScoreSnapshot` is secondary.
   - In the drawer, **Hard Eligibility** (`minCgpa`, `allowedBranches`, `allowedDegrees`, `maxBacklogs`, `graduationYears`, `requiredSkills`, `workAuthorizationRequired`) is evaluated deterministically via `JobMatchResult.eligibility` (`isEligible`, `ineligibilityReasons`, `gateChecks`).
   - **AI Match & Ranking** (`JobMatchResult.ranking`) displays `overallScore`, `breakdown`, `matchedSkills`, `missingRequiredSkills`, `explanation`, and `scoringStatus` in a separate card. When `eligibility.isEligible === false`, `ranking.overallScore` is `null` and `ranking.scoringStatus` is `'skipped_ineligible'`.
3. **Enforced `APPLICATION_TRANSITIONS`:**
   - Allowed recruiter transitions are strictly derived from `APPLICATION_TRANSITIONS[app.status]` excluding `'withdrawn'` (student-only):
     - `applied` → `['shortlisted', 'rejected']`
     - `shortlisted` → `['interview', 'rejected']`
     - `interview` → `['offered', 'rejected']`
     - `offered`, `rejected`, `withdrawn` → `[]` (displays `"Finalized"` badge; no transition buttons).
   - Clicking `shortlisted`, `interview`, or `offered` calls `PATCH /api/v1/applications/:applicationId/status` with `{ status, note? }`, disables the row's buttons (`updatingId`), and announces success via `role="status"`.
   - Clicking `rejected` opens `RejectConfirmDialog` requiring explicit confirmation (and optional feedback `note`) before calling `PATCH /api/v1/applications/:applicationId/status`.
4. **Candidate Detail Drawer (`Inspect`):**
   - Clicking `Inspect` (or candidate name) opens the slide-over `Sheet` and fetches:
     - `GET /api/v1/students/:studentId` (academic profile, skills, links—only permitted for applicants to recruiter's own jobs)
     - `GET /api/v1/applications/:applicationId/progress` (full `statusHistory` timeline)
   - Clicking `Refresh AI Match` calls `POST /api/v1/ai/jobs/:jobId/match` with `{ studentId }`. If Gemini returns `429`/`502`/`503` (`AI_UNAVAILABLE` / `AI_RATE_LIMITED`), the drawer displays a non-blocking `#FF792F` warning banner ("AI match service temporarily unavailable. Deterministic eligibility and stage transitions remain fully operational.") without blocking review.

### 2.6 Data Requirements
- **Endpoints:**
  - `GET /api/v1/jobs?page=1&limit=100` — Populate `JobPostingSelect` dropdown (own jobs).
  - `GET /api/v1/applications?page=1&limit=20&jobId=&status=` — Paginated applications list (`eligibilitySnapshot`, `matchScoreSnapshot`); `pagination.total` drives header count and pagination bar.
  - `GET /api/v1/applications/:applicationId` — Detailed application record.
  - `GET /api/v1/applications/:applicationId/progress` — `{ status, statusHistory }` timeline.
  - `PATCH /api/v1/applications/:applicationId/status` — `{ status: "shortlisted" | "interview" | "offered" | "rejected", note? }`.
  - `GET /api/v1/students/:studentId` — Applicant's `StudentProfile` (`rollNumber`, `degree`, `branch`, `graduationYear`, `cgpa`, `activeBacklogs`, `skills`, `workAuthorization`, `portfolioUrl`, `linkedinUrl`).
  - `POST /api/v1/ai/jobs/:jobId/match` — `{ studentId }` -> `JobMatchResult` (`eligibility: { isEligible, ineligibilityReasons, gateChecks }`, `ranking: { overallScore, breakdown, matchedSkills, missingRequiredSkills, explanation, scoringStatus }`).
- **Zero Protected Attributes:** Neither the table nor the Candidate Detail Drawer renders or requests `age`, `dateOfBirth`, `gender`, `race`, `religion`, `nationality`, or `maritalStatus`.

### 2.7 Loading, Empty, and Error States
- **Loading State:** Table renders `LoadingSkeleton` (`#292938` rows on `#181821`) during list fetch; drawer renders 3 section skeletons while fetching `StudentProfile` and `progress`.
- **Empty State:**
  - **No Applications Match Filters:** `EmptyState` with `Users` icon, `"No applicants match your filters"`, and `Clear Filters` button.
  - **No Applications Yet:** `"No applications received yet. Share or open your job postings to start receiving candidates."` with link to `/recruiter/jobs`.
- **Error State:**
  - List or transition error: `ErrorBanner` (`role="alert"`) with error message and `Retry` button; `409 Conflict` (stale/invalid transition) automatically refreshes the list to sync state.
  - AI Match error (`429`/`502`/`503`): Non-blocking `#FF792F` `warning` banner inside drawer; deterministic eligibility and stage transitions remain enabled.

---

## 3. Additional Recruiter Screens (Complete UX Specifications)

### 3.1 Recruiter Profile (`/recruiter/profile` — `RecruiterProfilePage.jsx`)
- **Role & Purpose:** `recruiter` only. Allows the recruiter to maintain their organization identity and monitor Placement Cell verification status.
- **Layout (`max-w-7xl`, 2-column responsive grid `lg:grid-cols-3`, Carbon Noir `#181821` Graphite cards with `#292938` Slate borders):**
  - **Page Header:** `Recruiter / Company Profile`, title `Company Profile`, and prominent `StatusBadge` reflecting `profile.verificationStatus`:
    - `verified`: Emerald badge with `ShieldCheck`
    - `pending`: Neon Orange (`#FF792F`) badge with `Clock`
    - `rejected`: Red badge with `XCircle` + inline callout displaying `profile.rejectionReason`
    - `suspended`: Red badge with `AlertOctagon` + suspension notice
  - **Left Column (`lg:col-span-2`, `#181821` Surface Card):** Form with `Company Name *` (`companyName`), `Your Designation *` (`designation`), `Industry` (`industry`), `Company Website` (`companyWebsite`, URL validation), and `Phone` (`phone`). Inputs use `#0B0B10` / `#292938` dark surfaces with `#C5C7D0` labels. Primary `Save Profile` button (`#8275FF`, `h-10`, loading spinner while saving).
  - **Right Column (`lg:col-span-1`, Guidance Card):** Explains how Placement Cell verification unlocks job publishing and displays a quick checklist (Company Name set, Designation set, Website provided, Verification status).
- **Data Requirements:**
  - `GET /api/v1/recruiters/profile` (treats `404` as first-time profile setup without error banner).
  - `PUT /api/v1/recruiters/profile` with `{ companyName, companyWebsite?, industry?, designation, phone? }`.
- **States:** `LoadingSkeleton` on initial load; inline field errors via `aria-describedby` + `aria-invalid="true"`; `role="status"` success banner on save; `role="alert"` `ErrorBanner` on API failure.

### 3.2 Job Management (`/recruiter/jobs` — `RecruiterJobsPage.jsx`)
- **Role & Purpose:** `recruiter` only. Central pipeline workspace to list, filter, open/close, edit, and soft-delete owned job postings.
- **Layout (Carbon Noir `#181821` surface cards/table on `#0B0B10` canvas):**
  - **Page Header:** `Job Postings` + primary CTA `+ Create Job` (`#8275FF`).
  - **Verification Publish Guard:** If `profile.verificationStatus !== 'verified'`, display a `#FF792F` Neon Orange banner explaining that jobs can only be saved as `draft` until Placement Cell verification is complete, and disable the `Open` publish toggle on draft jobs with a clear tooltip/aria-description.
  - **Unified Filter Toolbar:** Search by title/location (`Search` icon), `Status` select (`All`, `open`, `draft`, `paused`, `closed`, `filled`), `Job Type` select (`All`, `full_time`, `internship`, `part_time`, `contract`), `Clear` button, and `pagination.total` count.
  - **Jobs `DataTable` (Desktop/Tablet) / Card List (Mobile `< 768px`):**
    - Columns: `Role` (`title`, `location`, `jobType`, `workMode`), `Package` (`packageLpa` in `font-mono`), `Eligibility Summary` (`Min CGPA`, `Branches`, `Max Backlogs`), `Deadline`, `Status` (`StatusBadge`), `Moderation` (`approved | pending_review | flagged | removed`), `Actions` (`Edit`, `Open`/`Close` toggle — disabled when `verificationStatus !== 'verified'`, `View Applicants` link to `/recruiter/applicants?jobId=...`, `Delete` soft-close).
- **Key Interactions:**
  - `Open` / `Close` toggle calls `PATCH /api/v1/jobs/:jobId/status` (`{ status: "open" | "closed" }`), blocked when `profile.verificationStatus !== 'verified'`.
  - `Delete` opens a confirmation dialog before calling `DELETE /api/v1/jobs/:jobId` (soft-closes job).
- **Data Requirements:**
  - `GET /api/v1/jobs?page=1&limit=20&search=&jobType=&status=`
  - `PATCH /api/v1/jobs/:jobId/status`
  - `DELETE /api/v1/jobs/:jobId`
- **States:** Loading skeleton rows; empty state `"No job postings yet"` with `+ Create Job` CTA; `role="alert"` error banner with retry.

### 3.3 Job Creation & Editing (Modal / Sheet on `/recruiter/jobs`)
- **Role & Purpose:** `recruiter` only. Structured 3-section form modal (`max-w-2xl`, `#181821` Graphite surface, `1px` `#292938` Slate border, `role="dialog"`, `aria-modal="true"`, `Escape` + backdrop click to close, focus trapped and restored on close) for `POST /api/v1/jobs` and `PUT /api/v1/jobs/:jobId`.
- **Draft-Only Publish Guard (`profile.verificationStatus !== 'verified'`):**
  - Unverified recruiters (`pending`, `rejected`, `suspended`) can create and save jobs **only** with `status: 'draft'`. The `Publish / Open` option/button is disabled with an inline `#FF792F` notice: `"Placement Cell verification is required before publishing a job."`
- **Form Sections (Strictly Separating Hard Eligibility from Preferred Skills):**
  1. **Section 1 — Role Details:** `Title *`, `Location *`, `Work Mode *` (`onsite` | `remote` | `hybrid`), `Job Type *` (`full_time` | `internship` | `part_time` | `contract`), `Package (LPA)` (numeric, `font-mono`), `Application Deadline *` (date picker, future date), `Description *` (textarea).
  2. **Section 2 — Hard Eligibility Gate (Deterministic Filter):** Visually framed callout (`bg-[#0B0B10] border border-[#292938] rounded-lg p-4`) with helper text `"Students who do not meet these criteria are marked Ineligible automatically."`
     - `Min CGPA *` (`0–10`, step `0.1`), `Max Active Backlogs *` (`>= 0`), `Allowed Branches *` (comma-separated / tag input), `Allowed Degrees *`, `Graduation Years *`, `Required Skills` (hard gate skills), `Work Authorization Required` (`eligibility.workAuthorizationRequired`: `[String]` tag/multi-select such as `citizen`, `student_visa`, `work_permit`; empty `[]` = no restriction).
  3. **Section 3 — Preferred Skills (Soft AI Ranking Input):** Visually separate section with helper text `"Used by AI matching to rank eligible candidates; does not disqualify applicants."`
     - `Preferred Skills` (comma-separated / tag input).
- **Validation & Data:**
  - Client-side validation for required fields, `minCgpa` in `[0, 10]`, `maxBacklogs >= 0`, and valid `deadline` before calling `POST /api/v1/jobs` or `PUT /api/v1/jobs/:jobId`.
  - Inline error summary (`role="alert"`) inside modal if backend returns `400 VALIDATION_ERROR`.

### 3.4 Candidate Discovery & Profiles (Integrated Drawer + `/recruiter/applicants`)
- **Role & Purpose:** `recruiter` only. Per `AUTHORIZATION_MATRIX.md`, recruiters do **not** browse unapplied students globally (`GET /api/v1/students/:studentId` is strictly restricted to students who have applied to one of the recruiter's own jobs). Therefore, Candidate Discovery & Profile inspection is anchored inside `Applicant Review` (`/recruiter/applicants`) via:
  1. **Job & Status Filtering + Current-Page Triage:** Server-side filtering across owned jobs (`jobId`) and pipeline stages (`status`), combined with current-page client-side `EligibilitySelect` and `SearchInput` filters.
  2. **Candidate Profile & AI Match Drawer (`CandidateDetailDrawer`):** Displays `StudentProfile` (`rollNumber`, `degree`, `branch`, `graduationYear`, `cgpa`, `activeBacklogs`, `skills[]`, `workAuthorization`, `portfolioUrl`, `linkedinUrl`) alongside the deterministic eligibility breakdown (`JobMatchResult.eligibility`) and on-demand `POST /api/v1/ai/jobs/:jobId/match` evaluation (`JobMatchResult.ranking`).
- **Privacy & Fairness Guardrail:** `403 FORBIDDEN` returned by backend if a recruiter attempts to access a non-applicant student ID; zero protected personal characteristics are ever surfaced in the profile view.
