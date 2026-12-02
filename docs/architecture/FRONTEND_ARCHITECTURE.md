# CareerBridge AI — Frontend Architecture & Contract Specification

**Document Owner:** Agent E — Frontend Architect  
**Phase:** Phase 1 — Architecture Discovery & Contract Freeze  
**Stack:** React, Vite, Tailwind CSS, React Router, Axios  
**Target Workspace:** `frontend/` (to be implemented by the Frontend Engineer in Phase 2)

---

## 1. Architectural Principles & Constraints

1. **Academic & Professional Aesthetic:** Modern, minimal, high-clarity interface tailored for university placement cells, students, and recruiters. Prioritize scannability, data density control, and zero decorative clutter or unnecessary animations.
2. **Accessibility (WCAG 2.2 AA):**
   - Minimum `4.5:1` contrast ratio for normal text and `3:1` for large text, icons, and UI boundaries.
   - Full keyboard navigation (`Tab`, `Shift+Tab`, `Enter`, `Space`, `Escape` for drawers/modals/popovers).
   - Visible focus rings (`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2`).
   - Semantic HTML landmarks (`<header>`, `<nav>`, `<main>`, `<aside>`, `<table>` with `scope="col"`).
   - Respect `prefers-reduced-motion: reduce` on all transitions and loading skeletons.
3. **Security & AI Reliability Boundaries (from `AGENTS.md`):**
   - **No Secrets in Frontend:** Never store or reference Gemini API keys, MongoDB URIs, or JWT signing secrets in `frontend/` or `VITE_*` environment variables. All AI and database operations go through the Express backend.
   - **Eligibility vs. Match Score Separation:** UI must visually and structurally separate **Hard Eligibility** (`Eligible` / `Not Eligible` based on degree, required skills, work authorization/location) from **Soft Match Score** (`0–100%` ranking).
   - **No Protected Characteristics:** Never display, collect for ranking, or pass protected personal attributes (age, gender, race, religion, nationality, marital status) in matching views or filters.
   - **Grounded Resume Data & Graceful AI Degradation:** Display extracted resume fields strictly as returned by the backend (`null` / absent fields render as `"Not specified"`, never fabricated). If AI services fail or rate-limit, show a non-blocking degraded-state banner without breaking core non-AI workflows.
4. **Windows Tooling Note:** All npm commands in this environment must be executed via `npm.cmd` (or `cmd /c npm ...`).

---

## 2. Design System Tokens

### 2.1 Color Palette (Neutral / Slate Academic)

| Token Role | Tailwind Class / Hex | Usage |
|---|---|---|
| **App Background** | `bg-slate-50` (`#F8FAFC`) | Main viewport canvas |
| **Surface / Card** | `bg-white` (`#FFFFFF`) | Cards, tables, modals, top bar |
| **Subtle Surface** | `bg-slate-100` (`#F1F5F9`) | Table headers, secondary panels, skeleton base |
| **Border Default** | `border-slate-200` (`#E2E8F0`) | Card/table/input borders (prefer 1px borders over heavy shadows) |
| **Border Strong** | `border-slate-300` (`#CBD5E1`) | Hover borders, dividers |
| **Text Primary** | `text-slate-900` (`#0F172A`) | Headings, primary values (contrast > 15:1 on white) |
| **Text Secondary** | `text-slate-600` (`#475569`) | Labels, table cells, descriptions (contrast > 7:1 on white) |
| **Text Muted** | `text-slate-500` (`#64748B`) | Placeholders, timestamps, captions (contrast > 4.6:1 on white) |
| **Primary Brand (Academic Indigo)** | `bg-indigo-700` (`#4338CA`) / hover `bg-indigo-800` | Primary CTAs, active nav indicator, focus rings |
| **Primary Subtle** | `bg-indigo-50 text-indigo-800 border-indigo-200` | Active sidebar item, selected filter chips |

### 2.2 Semantic Status Tokens

Every status indicator **must** pair color with an explicit text label and/or icon (never color alone).

| Semantic Variant | Background | Text | Border | Domain Usage |
|---|---|---|---|---|
| `success` | `bg-emerald-50` | `text-emerald-800` | `border-emerald-200` | `Eligible`, `Shortlisted`, `Offered`, `Hired`, `Verified`, `Open`, `AI Parsed` |
| `warning` | `bg-amber-50` | `text-amber-800` | `border-amber-200` | `Under Review`, `Interview`, `Pending Verification`, `AI Processing`, `Partial Match` |
| `danger` | `bg-rose-50` | `text-rose-800` | `border-rose-200` | `Not Eligible`, `Rejected`, `Suspended`, `Closed`, `AI Failed` |
| `info` | `bg-sky-50` | `text-sky-800` | `border-sky-200` | `Applied`, `New`, `Draft` |
| `neutral` | `bg-slate-100` | `text-slate-700` | `border-slate-200` | `Withdrawn`, `Archived`, `Not Specified` |

### 2.3 Typography Scale

- **Sans Font:** `'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`
- **Mono Font:** `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace` (for match scores, IDs, dates, tabular metrics with `tabular-nums`).

| Token | Tailwind Classes | Usage |
|---|---|---|
| `display` | `text-2xl font-semibold tracking-tight text-slate-900` (`24px`) | Page titles |
| `h2` | `text-lg font-semibold text-slate-900` (`18px`) | Section headings, card headers |
| `h3` | `text-base font-medium text-slate-900` (`16px`) | Sub-sections, job card titles |
| `body` | `text-sm text-slate-700 leading-relaxed` (`14px`) | Standard prose, table cells, form inputs |
| `label` | `text-xs font-medium uppercase tracking-wider text-slate-500` (`12px`) | Table headers, KPI labels, section eyebrows |
| `caption` | `text-xs text-slate-500` (`12px`) | Helper text, timestamps |
| `metric` | `text-2xl font-semibold font-mono tabular-nums text-slate-900` | KPI counts, match percentages |

### 2.4 Spacing, Layout & Elevation

- **Base Grid:** `4px` (`0.25rem`) unit. Standard card padding `p-5` or `p-6` (`20px–24px`), section gap `space-y-6` (`24px`), form field gap `space-y-4` (`16px`).
- **Dimensions:**
  - Sidebar width (desktop): `w-64` (`256px`)
  - Top bar height: `h-16` (`64px`)
  - Main content container: `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6`
- **Borders & Radii:**
  - Cards & panels: `rounded-lg border border-slate-200 bg-white` (no heavy drop shadows; optional `shadow-xs` only on dropdowns/modals).
  - Inputs & buttons: `rounded-md`.
  - Badges: `rounded-full px-2.5 py-0.5 text-xs font-medium border`.

---

## 3. Application Layout & Route Map

### 3.1 Shell Architecture

1. **Public Shell (`PublicLayout`):**
   - Clean, centered container (`max-w-md` for auth forms, `max-w-5xl` for landing) with CareerBridge AI academic wordmark, no sidebar.
2. **Authenticated App Shell (`AppLayout`):**
   - **Desktop (`lg:` >= 1024px):** Persistent left `<aside>` sidebar (`256px`) + right column containing sticky `<header>` top bar (`64px`) and scrollable `<main>`.
   - **Mobile / Tablet (`< 1024px`):** Sidebar collapses into a slide-over drawer (`MobileDrawer`) opened via a hamburger button in the top bar (`aria-expanded`, `aria-controls="mobile-nav"`, focus-trapped, closes on `Escape` or backdrop click).
   - **Top Bar Contents:**
     - Left: Mobile menu button (`lg:hidden`) + current route title / breadcrumb.
     - Right: `NotificationBell` (unread badge + popover) + User Menu (display name, role `StatusBadge`, Profile link, Sign Out button).
   - **Skip Link:** Hidden `"Skip to main content"` link as first focusable element in `<body>`.

### 3.2 Complete Route Map

| Access | Path | Page / View | Notes |
|---|---|---|---|
| **Public** | `/` | Landing / Role Entry | Redirects to role dashboard if already authenticated |
| **Public** | `/login` | Sign In | Email + password, redirects to `state.from` or role home |
| **Public** | `/register` | Registration | Role selection (`Student` or `Recruiter`; Admin accounts are seeded/provisioned, not self-registered) |
| **Public** | `/unauthorized` | 403 Forbidden | Clear message + link back to user's allowed dashboard |
| **Public** | `*` | 404 Not Found | Clear fallback navigation |
| **Student** | `/student/dashboard` | Student Dashboard | Default landing for `student` role |
| **Student** | `/student/profile` | Student Profile | Academic details, skills, work auth/location preferences |
| **Student** | `/student/resume` | Resume & AI Analysis | Upload PDF/DOCX, inspect grounded AI extraction, sync to profile |
| **Student** | `/student/jobs` | Job Discovery | Search/filter jobs with Eligibility + Match Score + Skill Gap |
| **Student** | `/student/jobs/:jobId` | Job Detail & Apply | Full criteria breakdown, skill gap analysis, one-click apply |
| **Student** | `/student/applications` | Applications Tracker | Track statuses, view timeline, withdraw if eligible |
| **Recruiter** | `/recruiter/dashboard` | Recruiter Dashboard | Default landing for `recruiter` role |
| **Recruiter** | `/recruiter/profile` | Recruiter & Company Profile | Company details, verification status |
| **Recruiter** | `/recruiter/jobs` | Job Management | List/filter posted jobs, close/reopen/edit |
| **Recruiter** | `/recruiter/jobs/new` | Create Job | Separate hard eligibility criteria vs. preferred skills |
| **Recruiter** | `/recruiter/jobs/:jobId/edit` | Edit Job | Update job details and criteria |
| **Recruiter** | `/recruiter/jobs/:jobId/applicants` | Job Applicant Review | Filter by eligibility/score, inspect match explanation, transition status |
| **Recruiter** | `/recruiter/applicants` | All Applicants | Cross-job applicant pipeline view |
| **Admin** | `/admin/dashboard` | Admin Overview | Default landing for `admin` role; platform KPIs & AI health |
| **Admin** | `/admin/users` | User Management | Filter by role/status, verify recruiters, activate/suspend accounts |
| **Admin** | `/admin/jobs` | Job Monitoring | Cross-platform job oversight & moderation |
| **Admin** | `/admin/applications` | Application Monitoring | Cross-platform application funnel & audit view |
| **Admin** | `/admin/analytics` | Placement Analytics | Department/degree placement rates, skill-gap trends, funnel metrics |

---

## 4. Role-Specific Interfaces & Functional Requirements

### 4.1 Student Role

1. **Dashboard (`/student/dashboard`)**
   - **Profile & Resume Readiness Banner:** Prompts student if profile is incomplete or resume has not been uploaded/parsed.
   - **KPI Cards (4-column grid):** Eligible Jobs Count, Active Applications, Shortlisted / Interviews, Resume Status.
   - **Top Eligible Matches:** Compact list of top 3–5 eligible jobs with Match Score and missing-skill count.
   - **Recent Application Updates:** Latest status changes with `StatusBadge`.
2. **Profile (`/student/profile`)**
   - Structured form (`FormField`) for: Full Name, Degree/Program, Major/Department, Graduation Year, GPA/CGPA (optional), Skills (tag input), Preferred Locations, Work Authorization.
   - Explicit inline validation + server error mapping.
3. **Resume Upload & AI Analysis (`/student/resume`)**
   - **Upload Zone:** File picker + drag-and-drop accepting `.pdf` / `.docx` (client-side MIME/extension and size validation before upload).
   - **AI Extraction Status:** Displays `Pending`, `Completed`, or `Failed` state. If AI is unavailable (`503`/`429`), displays a clear `ErrorBanner` explaining that manual profile editing remains available.
   - **Grounded Preview:** Side-by-side or structured card showing extracted Skills, Education, Experience, and Projects. Missing fields explicitly display `"Not specified"` (never invented). Includes `"Apply Extracted Skills to Profile"` action with user confirmation.
4. **Job Discovery (`/student/jobs` & `/student/jobs/:jobId`)**
   - **Filters:** Search query, `"Eligible Only"` toggle (default `false` or clearly indicated), Location, Job Type (Internship / Full-time).
   - **Job Card & Detail Breakdown:**
     - **Eligibility Badge (`Eligible` / `Not Eligible`):** Determined by hard filters (degree match, required skills, location/work authorization). Clicking/viewing shows exact pass/fail reasons per hard requirement.
     - **Match Score (`0–100%`):** Displayed in `font-mono tabular-nums` as a soft ranking indicator, visually separated from the Eligibility badge.
     - **Skill-Gap Breakdown:** Two clear lists — **Matched Skills** (emerald) and **Missing / Gap Skills** (amber/slate).
   - **Apply Action:** Disabled with explanatory tooltip/note if already applied or if hard eligibility is not met (per backend policy).
5. **Applications Tracker (`/student/applications`)**
   - `DataTable` of applications: Job Title, Company, Applied Date, Eligibility & Match Snapshot, Current Status (`StatusBadge`), Actions (View Details, Withdraw).
   - Clicking a row opens a detail drawer showing status history and the skill-gap snapshot recorded at application time.

### 4.2 Recruiter Role

1. **Dashboard (`/recruiter/dashboard`)**
   - **Verification Notice:** If recruiter account is pending admin verification, show a clear `warning` banner noting posting restrictions (if applicable).
   - **KPI Cards:** Active Jobs, Total Applicants, Eligible Applicants, Pending Review.
   - **Recent Applicants Queue:** Quick links to review newly submitted eligible candidates.
2. **Profile (`/recruiter/profile`)**
   - Manage Recruiter Name, Title, Company Name, Industry, Website, Company Description, and view Verification `StatusBadge`.
3. **Job Management (`/recruiter/jobs`, `/new`, `/:jobId/edit`)**
   - `DataTable` of recruiter's jobs with status (`Open`, `Closed`, `Draft`), applicant count, eligible count, created date, and actions (Edit, View Applicants, Close/Reopen).
   - **Create/Edit Form:** Explicitly grouped into:
     1. *Role Details:* Title, Company, Location, Job Type, Description.
     2. *Hard Eligibility Criteria:* Minimum Degree, Required Skills, Work Authorization / Location constraints.
     3. *Ranking Preferences:* Preferred/Nice-to-have Skills, Experience expectations.
4. **Applicant Review (`/recruiter/jobs/:jobId/applicants` & `/recruiter/applicants`)**
   - **Filters:** Eligibility (`All`, `Eligible Only`, `Ineligible`), Application Status, Minimum Match Score.
   - **Candidate Row & Explanation Drawer:**
     - Shows Candidate Name, Degree/Graduation Year, **Eligibility Badge** (with hard-filter checkmarks), **Match Score**, and **Skill-Gap Explanation** (matched vs. missing skills, relevant experience summary).
     - **Fairness Guardrail:** Never displays protected attributes (age, gender, race, nationality, etc.).
   - **Status Transitions:** Explicit action buttons/select to transition candidate (`Applied` → `Under Review` → `Shortlisted` → `Interview` → `Offered` / `Rejected`) with confirmation for terminal states (`Offered` / `Rejected`).

### 4.3 Admin Role

1. **Overview Analytics (`/admin/dashboard`)**
   - Platform KPIs: Total Students, Total Recruiters (Verified vs. Pending), Open Jobs, Total Applications, Overall Placement Rate.
   - System & AI Health summary card (shows if AI resume/matching service is healthy or degraded).
2. **User Management (`/admin/users`)**
   - `DataTable` of all users: Name, Email, Role, Verification/Account Status (`StatusBadge`), Created Date, Actions (Verify Recruiter, Suspend/Activate User).
3. **Job Monitoring (`/admin/jobs`)**
   - `DataTable` of all platform jobs: Title, Company, Recruiter, Status, Applicant Count, Actions (Inspect, Close/Flag).
4. **Application Monitoring (`/admin/applications`)**
   - `DataTable` of all applications: Student, Job, Company, Eligibility, Match Score, Status, Updated Date. Filterable for placement cell oversight.
5. **Placement Analytics (`/admin/analytics`)**
   - Structured breakdown cards & accessible data tables (with optional clean SVG/chart visualizations that always have tabular equivalents):
     - Placement rate by degree/major.
     - Application funnel conversion (`Applied` → `Shortlisted` → `Interview` → `Offered`).
     - Top skill gaps across student cohort vs. open job requirements.

---

## 5. Reusable Component Architecture

### 5.1 Proposed `frontend/src/` Directory Structure

```text
frontend/src/
├── components/
│   ├── ui/                  # Generic, domain-agnostic primitives
│   │   ├── DataTable.tsx
│   │   ├── FormField.tsx
│   │   ├── StatusBadge.tsx
│   │   ├── EmptyState.tsx
│   │   ├── LoadingSkeleton.tsx
│   │   └── ErrorBanner.tsx
│   ├── layout/              # Shell & navigation
│   │   ├── AppLayout.tsx
│   │   ├── PublicLayout.tsx
│   │   ├── Sidebar.tsx
│   │   ├── TopBar.tsx
│   │   ├── MobileDrawer.tsx
│   │   └── NotificationBell.tsx
│   └── routing/
│       └── ProtectedRoute.tsx
├── context/                 # AuthContext, NotificationContext
├── features/                # Role-scoped pages & domain components
│   ├── auth/
│   ├── student/
│   ├── recruiter/
│   └── admin/
├── hooks/                   # useAuth, useDebounce, usePagination, etc.
├── services/                # apiClient.ts + domain API modules (authApi, jobsApi, etc.)
├── types/                   # Shared TypeScript interfaces matching backend DTOs
└── utils/                   # Formatters, status mappers, error normalizers
```

### 5.2 Core Component Contracts

1. **`DataTable<T>`**
   - **Props:** `columns: ColumnDef<T>[]`, `data: T[]`, `keyExtractor: (row: T) => string`, `isLoading?: boolean`, `emptyState?: ReactNode`, `sortBy?: string`, `sortOrder?: 'asc' | 'desc'`, `onSort?: (key: string) => void`, `pagination?: { page: number; pageSize: number; total: number; onPageChange: (p: number) => void }`, `onRowClick?: (row: T) => void`.
   - **Behavior:** Renders semantic `<table>` with `scope="col"` and `aria-sort`. Shows `LoadingSkeleton` rows when `isLoading` is true; renders `EmptyState` when `data.length === 0`. Wraps table in `overflow-x-auto` for responsive viewports.
2. **`FormField`**
   - **Props:** `id: string`, `label: string`, `required?: boolean`, `error?: string`, `helperText?: string`, `children: ReactNode` (or input props).
   - **Behavior:** Connects `<label htmlFor={id}>` to input, sets `aria-invalid={Boolean(error)}` and `aria-describedby` linking to helper/error text, renders error in `text-rose-700 text-xs` with `role="alert"`.
3. **`StatusBadge`**
   - **Props:** `label: string`, `variant: 'success' | 'warning' | 'danger' | 'info' | 'neutral'`, `icon?: ReactNode`, `size?: 'sm' | 'md'`.
   - **Behavior:** Renders `<span>` with semantic color tokens + icon/dot + explicit text label. Never relies on color alone.
4. **`EmptyState`**
   - **Props:** `icon?: ReactNode`, `title: string`, `description: string`, `action?: { label: string; onClick?: () => void; to?: string }`.
   - **Behavior:** Centered, bordered or subtle card prompting the user on what to do next.
5. **`LoadingSkeleton`**
   - **Props:** `variant: 'line' | 'card' | 'table' | 'page'`, `rows?: number`, `className?: string`.
   - **Behavior:** Renders `aria-busy="true"` `aria-label="Loading content"` placeholder blocks in `bg-slate-200` with `motion-safe:animate-pulse`.
6. **`ErrorBanner`**
   - **Props:** `title?: string`, `message: string`, `details?: string[]`, `variant?: 'error' | 'warning'`, `onRetry?: () => void`, `onDismiss?: () => void`.
   - **Behavior:** Uses `role="alert"`. Used for API failures, validation summaries, and AI service degradation notices.
7. **`NotificationBell`**
   - **Props:** `unreadCount: number`, `notifications: NotificationItem[]`, `onMarkRead: (id: string) => void`, `onMarkAllRead: () => void`, `isLoading?: boolean`.
   - **Behavior:** Button with `aria-label={`Notifications, ${unreadCount} unread`}`, `aria-expanded`, `aria-haspopup="true"`. Opens accessible popover listing recent notifications; closes on `Escape` or outside click.
8. **`ProtectedRoute`**
   - **Props:** `allowedRoles?: UserRole[]`, `children?: ReactNode`.
   - **Behavior:**
     1. While auth state is hydrating (`isInitializing`), renders full-page `LoadingSkeleton` (prevents flash of login screen).
     2. If unauthenticated, redirects to `/login` with `state={{ from: location }}`.
     3. If `allowedRoles` is provided and `user.role` is not included, redirects to `/unauthorized`.
     4. Otherwise renders `<Outlet />` or `children`.

---

## 6. Frontend API Integration Strategy

### 6.1 Axios Client (`src/services/apiClient.ts`)

- **Base Configuration:**
  - `baseURL`: `import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'`
  - `timeout`: `15000` ms (with extended timeout override e.g. `60000` ms for resume upload / AI analysis requests).
  - Default `Content-Type: application/json` (automatically overridden by browser for `FormData` uploads).
- **Environment Variables (`frontend/.env.example`):**
  - Only non-secret public config: `VITE_API_BASE_URL`, `VITE_APP_NAME`.
  - **Strict Prohibition:** Zero API keys, database strings, or secrets.

### 6.2 Authentication, Token Handling & 401 Interceptors

- **Token Attachment (Request Interceptor):**
  - Reads the active JWT access token from the auth token store (in-memory + session persistence as configured by the auth contract) and attaches `Authorization: Bearer <token>`.
- **401 Unauthorized Handling (Response Interceptor):**
  - If `401` is returned on a non-auth endpoint:
    - **If refresh token flow is enabled:** Uses a single-flight refresh lock (`isRefreshing` + `pendingQueue`) calling `POST /auth/refresh` once, retrying queued requests with the new token, and clearing session + redirecting to `/login` if refresh fails.
    - **If stateless single-token JWT is used:** Clears local auth state, resets React state/caches, and navigates to `/login` with a `"Session expired. Please sign in again."` notice.
  - Never enters an infinite retry loop (`_retry` flag on request config).

### 6.3 Structured Error Normalization

All API errors are normalized by the response interceptor into a typed `ApiError` before reaching UI components:

```ts
export interface ApiError {
  status: number;           // HTTP status (0 for network/timeout)
  code: string;             // Backend error code e.g. 'VALIDATION_ERROR', 'AI_UNAVAILABLE'
  message: string;          // User-safe message
  fieldErrors?: Record<string, string>; // Mapped directly to FormField `error` props
  isNetworkError: boolean;
}
```

### 6.4 Graceful AI Degradation Pattern

- Resume parsing (`POST /resumes/upload`) and match explanation endpoints may return `503 Service Unavailable`, `429 Too Many Requests`, or `AI_UNAVAILABLE` / `AI_PARSE_FAILED`.
- The frontend treats these as **recoverable partial states**:
  - Displays an `ErrorBanner` (`variant="warning"`) with `"AI analysis is temporarily unavailable. You can continue editing your profile and applying to jobs manually."`
  - Never blocks navigation, profile saving, job browsing, or application submission.
