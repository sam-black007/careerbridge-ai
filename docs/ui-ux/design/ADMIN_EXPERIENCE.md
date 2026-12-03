# CareerBridge AI — Admin Experience Design Specification

**Task ID:** `P3-S2-02C`  
**Owner:** ADMIN UX Designer  
**Status:** Design Specification (Phase 3, Stage 2)  
**Design Tokens & Shell:** [DESIGN_DIRECTION.md](file:///c:/Users/samjo/Downloads/projedct/docs/ui-ux/design/DESIGN_DIRECTION.md) · [INFORMATION_ARCHITECTURE.md](file:///c:/Users/samjo/Downloads/projedct/docs/ui-ux/design/INFORMATION_ARCHITECTURE.md) · [PRODUCT_EXPERIENCE_STRATEGY.md](file:///c:/Users/samjo/Downloads/projedct/docs/ui-ux/design/PRODUCT_EXPERIENCE_STRATEGY.md)  
**API Contract:** [API_CONTRACT.md](file:///c:/Users/samjo/Downloads/projedct/docs/contracts/API_CONTRACT.md) (`§8 Administrator`, `§9 Notifications`)

---

## 0. Admin Portal Architecture & Governance Principles

1. **Carbon Noir Governance Console (Visually Distinct from Student & Recruiter):** The Admin Portal uses a high-density, dark-mode **Carbon Noir** governance palette (`#0B0B10` Carbon Black canvas, `#181821` Graphite elevated cards/sidebar/topbar, `#292938` Slate `1px` borders and table headers, `#8275FF` Violet Blue primary actions and focus rings, `#FF792F` Neon Orange high-signal moderation/governance alerts, `#C5C7D0` Silver secondary labels, `#FFFFFF` primary text, and `JetBrains Mono` `tabular-nums` for all counts, rates, dates, and IDs). This governance-dense console is intentionally visually distinct from the Student and Recruiter portals.
2. **Database-Derived Metrics Only:** Every KPI, chart bar, queue count, and table row comes strictly from `/api/v1/admin/*` and `/api/v1/notifications`. No synthetic or hardcoded placeholder figures.
3. **AuditLog-Backed State Transitions:** Account activation/suspension (`PATCH /api/v1/admin/users/:userId/status`) and job moderation (`PATCH /api/v1/admin/jobs/:jobId/moderate`) write append-only `AuditLog` entries (`user.activated`, `user.suspended`, `job.moderated`) on the backend. Every irreversible or high-impact admin action requires an explicit `role="alertdialog"` confirmation modal with an optional `reason` field (`maxLength: 500`) before dispatching.
4. **No Uncontracted Endpoints or Routes:** Recruiter moderation uses the filtered `/admin/users?role=recruiter` route backed by `/api/v1/admin/users?role=recruiter` and `/api/v1/admin/jobs` (no `/admin/recruiters` or `/admin/notifications` routes exist); application oversight uses `/api/v1/admin/applications`; notifications use the topbar `NotificationBell` popover backed by `/api/v1/notifications/*`.

---

## 1. Visual-Reference Screen: Admin Dashboard (`/admin/dashboard`)

### 1.1 Screen Name & User Role
- **Screen Name:** Placement Cell Overview (`AdminDashboard`)
- **Route:** `/admin/dashboard` (Topbar Breadcrumb: `Admin / Overview`)
- **User Role:** `ROLES.ADMIN` (University Placement Cell Administrator)
- **Topbar Quick Action:** `Moderate Jobs` → navigates to `/admin/jobs?moderationStatus=pending_review`

### 1.2 Layout & Component Hierarchy (with ASCII Wireframe)

All authenticated admin screens live inside `AppLayout` (`256px` fixed left sidebar on `lg+`, `64px` sticky topbar, `max-w-7xl` `#main-content` container).

```text
+---------------------------------------------------------------------------------------------------+
| [Skip to main content]                                                                            |
+-----------------------+---------------------------------------------------------------------------+
| CareerBridge AI       |  Admin / Overview                        [Moderate Jobs]  [Bell(3)] [Admin] |
| University Placement  +---------------------------------------------------------------------------+
|                       |                                                                           |
| [Admin]               |  Placement Cell Overview                                                  |
|                       |  Platform-wide metrics across students, recruiters, and hiring cycles.    |
| OVERVIEW              |                                                                           |
|  > Overview           |  +--------------+ +--------------+ +--------------+ +--------------+ +----+|
|                       |  | STUDENTS     | | RECRUITERS   | | OPEN JOBS    | | APPLICATIONS | |PLCD||
| GOVERNANCE            |  | [Users]      | | [Building2]  | | [Briefcase]  | | [FileText]   | |[Aw]||
|  - User Management    |  |   1,240      | |      48      | |      32      | |   3,890      | | 412||
|  - Recruiters (?role) |  +--------------+ +--------------+ +--------------+ +--------------+ +----+|
|  - Job Oversight      |                                                                           |
|                       |  OPERATIONAL QUEUES & SHORTCUTS                                           |
| INSIGHTS              |  +-------------------------+ +-------------------------+ +---------------+ |
|  - Placement Analytics|  | [Users] User Governance | | [Shield] Job Moderation | | [BarChart3]   | |
|                       |  | Activate or suspend     | | Review pending_review   | | Placement     | |
|                       |  | student & recruiter     | | & flagged job postings  | | Analytics     | |
|                       |  | accounts (AuditLog).    | | [N pending badge]       | | Branch &      | |
|                       |  | Manage Users ->         | | Open Queue ->           | | Funnel bars ->| |
|                       |  +-------------------------+ +-------------------------+ +---------------+ |
|                       |                                                                           |
|                       |  RECENT MODERATION & PIPELINE SNAPSHOT (2-col on lg+)                     |
|                       |  +-----------------------------------+ +---------------------------------+ |
|                       |  | Pending Job Moderation Queue      | | Application Pipeline Snapshot   | |
|                       |  | - Role | Company | Status | Act   | | Applied     [==========] 1,820  | |
|                       |  | - SWE Intern | Acme | [Approve]   | | Shortlisted [======    ]   940  | |
|                       |  | - Data Analyst | Beta | [Review]  | | Interview   [====      ]   510  | |
|                       |  | View all pending jobs ->          | | Offered     [===       ]   412  | |
|                       |  +-----------------------------------+ +---------------------------------+ |
+-----------------------+---------------------------------------------------------------------------+
| Signed in as Admin    |                                                                           |
| admin@univ.edu [Out]  |                                                                           |
+-----------------------+---------------------------------------------------------------------------+
```

**Component Hierarchy:**
1. `AppLayout` (`<aside>` sidebar + `<header>` sticky topbar + `<main id="main-content">`)
2. `PageHeader`: `<h1>` (`Placement Cell Overview`), subtitle, optional `Refresh` button
3. `ErrorBanner` (conditional `role="alert"` with `Retry` CTA)
4. `KpiStrip`: 5-card responsive grid (`Total Students`, `Total Recruiters`, `Open Jobs`, `Total Applications`, `Placed Students`) with `lucide-react` icons (`Users`, `Building2`, `Briefcase`, `FileText`, `Award`)
5. `QuickActionGrid`: 3 interactive navigation cards (`User Management`, `Job Moderation` with live pending count pill, `Placement Analytics`)
6. `OperationalSnapshotGrid` (`grid-cols-1 lg:grid-cols-2 gap-6`):
   - `PendingJobsCard`: Top 5 jobs where `moderationStatus=pending_review` with inline `Review` / `Approve` trigger (opens confirmation dialog)
   - `PipelineFunnelCard`: Horizontal visual progress bars derived from `getPlacementAnalytics().byStatus`

### 1.3 Typography & Colors (Carbon Noir)

| Element | Font | Size / Weight | Color Token |
|---|---|---|---|
| Canvas Background | — | — | `#0B0B10` (Carbon Black) |
| Surface (Cards, Sidebar, Topbar) | — | `1px` `#292938` (Slate) border | `#181821` (Graphite) |
| Page Title (`h1`) | `Inter` | `1.5rem` (`24px`) / `700` (`-0.02em`) | `#FFFFFF` |
| Section Heading (`h2`) | `Inter` | `1.125rem` (`18px`) / `600` | `#FFFFFF` |
| Card Title (`h3`) | `Inter` | `1rem` (`16px`) / `600` | `#FFFFFF` |
| KPI Label / Metadata | `Inter` | `0.75rem` (`12px`) / `500` uppercase `tracking-wider` | `#C5C7D0` (Silver) |
| KPI Value | `JetBrains Mono` | `1.5rem`–`1.875rem` / `600` `tabular-nums` | `#FFFFFF` |
| Primary CTA / Active Nav / Focus Ring | `Inter` | `0.875rem` / `500` | `#8275FF` (Violet Blue), hover `#6F61F0` |
| Governance Alert / Moderation Signal | `Inter` + icon | `0.75rem` / `500` | `#FF792F` (Neon Orange) on `#181821` with `#FF792F`/30 border |
| Status — Approved / Active / Placed | `Inter` + icon | `0.75rem` / `500` | `#34D399` (`emerald-400`) on `#064E3B`/40 |
| Status — Pending / Flagged | `Inter` + icon | `0.75rem` / `500` | `#FF792F` (Neon Orange) on `#FF792F`/15 |
| Status — Removed / Suspended | `Inter` + icon | `0.75rem` / `500` | `#F87171` (`red-400`) on `#7F1D1D`/40 |
| Funnel / Branch Progress Fill | — | `h-2 rounded-full` | `#8275FF` (Violet Blue) or `#FF792F` (Neon Orange) on `#292938` (Slate) track |

### 1.4 Responsive Behavior (`mobile`, `tablet`, `desktop`)
- **Mobile (`375px`, `< 640px`):**
  - Sidebar hidden behind hamburger drawer (`AppLayout`); topbar shows hamburger button, `Admin / Overview`, and viewport-clamped `NotificationBell`.
  - KPI strip: `grid-cols-1` (or `grid-cols-2` for compact 2-up with 5th card spanning `col-span-2`).
  - Quick-link cards & Operational Snapshot cards stack `grid-cols-1`.
  - Pending jobs list switches from table rows to stacked cards with `40px` (`h-10`) touch targets.
- **Tablet (`768px`, `sm`–`md`):**
  - Sidebar remains in slide-over drawer (`< 1024px`).
  - KPI strip: `sm:grid-cols-2` (or `md:grid-cols-3` + 2).
  - Quick-link cards: `md:grid-cols-3`.
  - Operational Snapshot cards: `grid-cols-1` until `lg`.
- **Desktop (`1024px`–`1440px`, `lg`+):**
  - Persistent `256px` left sidebar + `max-w-7xl` fluid main area.
  - KPI strip: `lg:grid-cols-5` single horizontal row.
  - Quick-link cards: `md:grid-cols-3`.
  - Operational Snapshot: `lg:grid-cols-2` side-by-side.

### 1.5 Key Interactions
1. **Confirmation Dialogs (User Suspend/Activate & Job Moderation with Reason):**
   - Clicking `Approve`, `Flag`, or `Remove` on any job (or `Suspend` / `Activate` on any user) opens an accessible confirmation modal (`role="alertdialog"` for destructive/high-impact actions such as `Suspend`, `Flag`, and `Remove`; `aria-modal="true"`, `Escape` and backdrop click to close, focus trapped and restored on close).
   - Dialog displays target entity summary (e.g., job title + company, or user fullName + email), action severity badge, an optional `<textarea>` for `reason` (`placeholder="Optional audit reason (recorded in AuditLog)..."`), and `Cancel` + action-colored `Confirm` button (`Confirm Suspend` in `#DC2626` / `red-600`, `Confirm Remove` in `#DC2626` / `red-600`, `Confirm Flag` in `#FF792F` Neon Orange, `Confirm Approve` in `#8275FF` Violet Blue).
2. **AuditLog-Backed Actions:**
   - Every confirmed mutation displays a subtle helper note in the dialog: *"This action is logged to the immutable placement audit trail."*
   - On success, a non-blocking `role="status"` toast/banner confirms the update and refreshes the affected list/KPI counts from the backend.
3. **Analytics Visual Bars:**
   - Pipeline Snapshot and Analytics panels render proportional horizontal bars (`width: ${(count / maxCount) * 100}%`) with `role="progressbar"` or semantic `aria-label` + right-aligned `font-mono tabular-nums` counts and percentages.
   - Respects `@media (prefers-reduced-motion: reduce)` (disables bar width transitions).

### 1.6 Data Requirements
- `GET /api/v1/admin/overview` → `{ totalStudents, totalRecruiters, openJobs, totalApplications, placedCount }`
- `GET /api/v1/admin/jobs?page=1&limit=5&moderationStatus=pending_review` → `{ data: Job[], pagination: { total, ... } }` (drives pending badge & preview list)
- `GET /api/v1/admin/analytics/placements` → `{ placementRate, byBranch, byStatus, topSkills }` (drives Pipeline Snapshot bars)
- `PATCH /api/v1/admin/jobs/:jobId/moderate` → `{ moderationStatus, reason? }` (for inline dashboard moderation)

### 1.7 Loading, Empty, and Error States
- **Loading:** `LoadingSkeleton` matching the 5-card KPI grid + 3 quick-link cards + 2-column snapshot skeleton (`bg-[#292938] animate-pulse` on `#181821` Graphite cards). Action buttons inside confirmation dialogs show spinner + `disabled` while in flight.
- **Empty:**
  - When all KPIs are `0`, render `0` in `font-mono` (never `—`) with a subtle info note: *"No placement cycle records yet."*
  - When `pending_review` jobs = `0`, Pending Moderation card shows `CheckCircle2` icon + *"All caught up — no job postings awaiting review."*
- **Error:**
  - `ErrorBanner` (`role="alert"`) with backend error message and `Retry` button (`loadOverview`). Partial failures (e.g., analytics fails while overview succeeds) isolate the error banner to the failed card rather than blanking the entire dashboard.

---

## 2. User Management (`/admin/users`)

- **Role & Purpose:** `ROLES.ADMIN` — Governance over all `student`, `recruiter`, and `admin` accounts.
- **Layout:** `PageHeader` (`User Management`) → Unified Filter Toolbar (`Search` input with leading `Search` icon for name/email, `Role` `<select>`, `Account Status` `<select>` for `active` / `suspended`, `Clear Filters` button, total result count) → `DataTable` (desktop) / stacked cards (`< 768px`) → `Pagination`.
- **Columns:** `User` (`fullName`, `email`), `Role` (`StatusBadge`), `Account Status` (`Active` / `Suspended` with icon + label), `Joined` (`formatDate(createdAt)`), `Actions` (`Suspend` / `Activate` button, `h-9` min target).
- **Key Interactions:**
  - Clicking `Suspend` or `Activate` opens the **Account Status Confirmation Dialog** (`role="alertdialog"`, `aria-modal="true"`) with optional `reason` input.
  - Suspending invalidates active user sessions server-side (`tokenVersion += 1`) and records `user.suspended` / `user.activated` in `AuditLog`.
- **Endpoints:**
  - `GET /api/v1/admin/users?page=1&limit=20&role=&isActive=&search=`
  - `PATCH /api/v1/admin/users/:userId/status` (`{ isActive: boolean, reason?: string }`)
- **States:** Table skeleton during fetch; empty state with `Clear Filters` CTA when search/filters match 0 users; `ErrorBanner` on fetch/mutation failure.

---

## 3. Recruiter Moderation (`/admin/users?role=recruiter`)

- **Role & Purpose:** `ROLES.ADMIN` — Filtered governance view of `/admin/users?role=recruiter` for reviewing recruiter accounts without introducing a separate `/admin/recruiters` route.
- **Contract Alignment:** Uses frozen endpoints only—no uncontracted `/admin/recruiters` route or `/admin/recruiters/verify` endpoint is assumed.
  - Recruiter account list: `GET /api/v1/admin/users?role=recruiter&page=1&limit=20&isActive=&search=`
  - Recruiter account suspend/activate: `PATCH /api/v1/admin/users/:userId/status` (`{ isActive, reason? }`)
  - **Job Lookup Constraint:** `GET /api/v1/admin/jobs` has **no `recruiterId` server query parameter** (it only accepts `page`, `limit`, `moderationStatus`, `status`). When navigating to Job Oversight (`/admin/jobs`) or inspecting jobs via `GET /api/v1/admin/jobs?page=1&limit=20&moderationStatus=`, do not pass `recruiterId` to the backend.
- **Layout & Interactions:**
  - **Filter Toolbar:** Search recruiter name/email, `Account Status` (`All`, `Active`, `Suspended`).
  - **Table / Cards:** Recruiter `fullName`, `email`, `Account Status` badge, `Joined` date, and actions: `Job Oversight` (links to `/admin/jobs`) + `Suspend` / `Activate` (opens `role="alertdialog"` AuditLog-backed confirmation modal with `reason`).
- **States:** Skeleton rows while loading; empty state if no recruiters match filter; `ErrorBanner` with retry.

---

## 4. Job Moderation (`/admin/jobs`)

- **Role & Purpose:** `ROLES.ADMIN` — Compliance review queue for recruiter job postings (`pending_review`, `approved`, `flagged`, `removed`).
- **Layout:** `PageHeader` (`Job Oversight`) → Unified Filter Toolbar (`Moderation Status` `<select>`, `Job Status` `<select>` for `open`/`closed`/`draft`, `Clear` button, result count) → `DataTable` / mobile cards → `Pagination` + **Job Detail Slide-Over Drawer (`Sheet`)**.
- **Columns:** `Job` (`title`, `companyName · location`), `Job Status` (`open` / `closed` / `draft`), `Moderation` (`pending_review` / `approved` / `flagged` / `removed`), `Deadline`, `Moderation Actions` (`Inspect`, `Approve`, `Flag`, `Remove`).
- **Key Interactions:**
  - **Job Inspection Drawer (`Sheet`):** Clicking a job row or `Inspect` opens a slide-over drawer showing full description, eligibility criteria (`minCgpa`, `allowedBranches`, `allowedDegrees`, `maxBacklogs`, `requiredSkills`), `moderationNotes`, and `moderatedAt`—supporting `Escape`, backdrop click, and focus restoration.
  - **Moderation Confirmation Dialog (`role="alertdialog"`):** Clicking `Approve`, `Flag`, or `Remove` opens a standardized `role="alertdialog"` confirmation modal (`aria-modal="true"`) with an optional `reason` textarea (recommended for `Flag` and `Remove`). Note in UI that `Remove` also closes the job (`status: "closed"`) and notifies the recruiter (`job_moderated` notification + `AuditLog`).
- **Endpoints:**
  - `GET /api/v1/admin/jobs?page=1&limit=20&moderationStatus=&status=` (note: no `recruiterId` server param)
  - `PATCH /api/v1/admin/jobs/:jobId/moderate` (`{ moderationStatus: "approved" | "flagged" | "removed", reason?: string }`)
- **States:** Loading skeleton; empty queue message per filter; `ErrorBanner` on API errors.

---

## 5. Placement Analytics (`/admin/analytics`)

- **Role & Purpose:** `ROLES.ADMIN` — Institutional placement reporting across branches, graduation years, application funnel stages, and skill demand.
- **Layout:**
  1. `PageHeader` (`Placement Analytics`) + **Filter Bar** (`Graduation Year` `<select>` / numeric input, `Branch` `<select>`, `Apply` / `Reset`).
  2. **Hero KPI Card:** `Overall Placement Rate` (`placementRate%` in `font-mono text-3xl text-[#8275FF]`) with a full-width proportional progress bar (`#8275FF` on `#292938` track).
  3. **2-Column Visualization Grid (`lg:grid-cols-2`):**
     - **Placement by Branch:** Table + inline horizontal progress bars per branch (`placed / total` and computed `%` in `font-mono tabular-nums`).
     - **Application Funnel:** Ordered stage breakdown (`applied`, `shortlisted`, `interview`, `offered`, `rejected`, `withdrawn`) with `StatusBadge`, proportional horizontal bar, and `font-mono` count. *(Implementation note: normalize `byStatus` whether returned as an object map `{ applied: 10, ... }` or array `[{ status, count }]`.)*
  4. **Top In-Demand Skills:** Horizontal ranked bar list or weighted pill grid showing top 15 student profile skills with `font-mono` counts.
- **Endpoints:**
  - `GET /api/v1/admin/analytics/placements?graduationYear=&branch=`
- **States:** Page skeleton; empty state messages per section (`No branch data available`, `No funnel data available`, `No skill data available`); `ErrorBanner` with retry.

---

## 6. Notifications & Application Oversight (`NotificationBell` + `/api/v1/admin/applications`)

- **Role & Purpose:** `ROLES.ADMIN` (Topbar `NotificationBell` shared across roles in `AppLayout`, plus Admin Application Oversight). There is no standalone `/admin/notifications` route or sidebar link.
- **Notification Bell Popover (`NotificationBell.jsx`):**
  - **Trigger:** Bell icon button (`h-9 w-9`) with unread count badge (`9+` cap, `#FF792F` Neon Orange indicator) and `aria-label="Notifications, N unread"`.
  - **Responsive Fix:** Popover (`#181821` Graphite surface, `#292938` Slate border) uses `w-[min(20rem,calc(100vw-2rem))]` so it never overflows `375px` mobile viewports.
  - **Actions:** `Mark all read` (`PATCH /api/v1/notifications/read-all`), per-item `Mark read` (`PATCH /api/v1/notifications/:notificationId/read`), `Escape` and outside-click to close.
- **Application Oversight (Contracted Endpoint):**
  - Powered by `GET /api/v1/admin/applications?page=1&limit=20&status=&jobId=` so admins can inspect cross-platform application volume, filter by status or job, and audit pipeline health without mutating recruiter decisions.
- **States:** Loading spinner/skeleton; *"No notifications yet"* empty state; non-blocking failure in topbar bell.
