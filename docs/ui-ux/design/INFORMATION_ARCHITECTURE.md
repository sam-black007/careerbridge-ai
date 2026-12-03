# CareerBridge AI — Information Architecture & Navigation Model (Phase 3)

**Document ID:** `P3-S1-01-IA`  
**Status:** Draft for Stage 1–2 Design & Implementation  
**Scope:** Route hierarchy, RBAC navigation, responsive shell, breadcrumbs, and role-specific quick actions.

---

## 1. Global Application Shell & Responsive Navigation Model

### 1.1 Authenticated Shell (`AppLayout.jsx`)
The authenticated workspace uses a persistent **Left-Sidebar + Sticky-Topbar** SaaS shell across all three roles:

- **Desktop (`>= 1024px` / `lg`):**
  - Fixed `256px` (`w-64`) left sidebar (`bg-[#181821] border-r border-[#292938]` Graphite with Slate hairline) on `#0B0B10` Carbon Black canvas containing:
    1. **Brand Header (`64px`):** CareerBridge AI emblem + "University Placement Cell" subtitle.
    2. **Role Context Pill:** Subtle role indicator (`Student`, `Recruiter`, `Admin`) above nav groups.
    3. **Primary Navigation (`<nav aria-label="Primary navigation">`):** Grouped vertical links with active highlight (`bg-[#8275FF]/15 text-[#8275FF] border-[#8275FF]/30` Violet Blue), secondary labels in `#C5C7D0` Silver, and high-signal governance badges in `#FF792F` Neon Orange.
    4. **User Footer:** User `fullName`, `email`, and `Sign Out` action.
  - Sticky `64px` topbar (`bg-[#181821] border-b border-[#292938]`) containing:
    1. **Left:** Dynamic **Breadcrumbs** (e.g., `Student Portal / Job Discovery`) replacing the static portal-only string.
    2. **Right:** Role-contextual **Primary Quick Action** button (`#8275FF` Violet Blue), `NotificationBell` popover, and Role `StatusBadge`.
- **Tablet / Mobile (`< 1024px`):**
  - Sidebar collapses into an accessible slide-over **Navigation Drawer** (`role="dialog"`, `aria-modal="true"`, `Escape` + backdrop click to close, focus returned to trigger).
  - Topbar displays hamburger menu trigger (`w-9 h-9`), compact current page title, `NotificationBell` (viewport-clamped `max-w-[calc(100vw-2rem)]`), and compact quick action icon/button where applicable.
- **Skip Link:** `.skip-link` jumps directly to `#main-content`.

---

## 2. Role-Based Information Architecture

### 2.1 Public & Authentication Surfaces (Unauthenticated)
| Route | Page | Navigation & Flow |
|---|---|---|
| `/` | `RootRedirect` | Unauthenticated → `/login`; Authenticated → `ROLE_HOME_PATHS[role]` |
| `/login` | `LoginPage` | Centered auth card, session-expiry banner, link to `/register` |
| `/register` | `RegisterPage` | Role selector (`Student` / `Recruiter` only; `Admin` is provisioned), link to `/login` |
| `/unauthorized` | `UnauthorizedPage` | 403 RBAC guard fallback → CTA `Return to Dashboard` (`roleHomePath`) |
| `*` | `NotFoundPage` | 404 fallback → CTA `Go Home` (`roleHomePath` or `/login`) |

> **Note:** Public pages use a standalone centered layout without `AppLayout` sidebar/topbar.

---

### 2.2 Student Portal (`ROLES.STUDENT`)
**Home Path:** `/student/dashboard`  
**Sidebar Groups:**
- **Overview**
  - `Dashboard` (`/student/dashboard`) — Placement readiness checklist, KPIs (using API `pagination.total` for accurate counts), Top Eligible Matches, Recent Applications.
- **Career Readiness**
  - `Academic Profile` (`/student/profile`) — Degree, branch, graduation year, CGPA, active backlogs, skills, work authorization, portfolio/LinkedIn URLs.
  - `Resume & AI` (`/student/resume`) — PDF upload (≤5 MB), resume management, grounded AI extraction viewer & analysis history.
- **Opportunities**
  - `Job Discovery` (`/student/jobs`) — Search & filter open jobs (`Eligible Only`, `Job Type`), deterministic Eligibility badge + separate AI Match Score, `Skill-Gap Analysis` slide-over drawer, `Apply Now` action.
  - `My Applications` (`/student/applications`) — Paginated, status-filterable application tracker with eligibility/score snapshots and confirmed `Withdraw` action.

**Topbar Quick Action:** `Upload Resume` → `/student/resume` (or `Explore Jobs` → `/student/jobs` when resume is already uploaded).

---

### 2.3 Recruiter Portal (`ROLES.RECRUITER`)
**Home Path:** `/recruiter/dashboard`  
**Sidebar Groups:**
- **Overview**
  - `Dashboard` (`/recruiter/dashboard`) — Verification status banner (if `verificationStatus !== 'verified'`), KPIs (Active Jobs, Total Applicants via `pagination.total`, Pending Review), Recent Job Postings, Recent Applicants.
- **Organization**
  - `Company Profile` (`/recruiter/profile`) — Company name, designation, industry, website, phone, and Placement Cell verification badge.
- **Hiring Pipeline**
  - `Job Postings` (`/recruiter/jobs`) — Create/Edit job modal (Role Details + Hard Eligibility Criteria + Preferred Skills), status filter, Open/Close toggle.
  - `Applicant Review` (`/recruiter/applicants`) — Filter by Job Posting and Application Status; inspect candidate AI match snapshot in a slide-over drawer; execute valid `APPLICATION_TRANSITIONS` (`shortlisted`, `interview`, `offered`, `rejected`).

**Topbar Quick Action:** `+ New Job Posting` → opens `/recruiter/jobs` create flow (or triggers modal directly when on `/recruiter/jobs`).

---

### 2.4 Placement Cell Admin Portal (`ROLES.ADMIN`)
**Visual & Density Posture:** Governance-dense **Carbon Noir** console (`#0B0B10` Carbon Black, `#181821` Graphite, `#292938` Slate, `#8275FF` Violet Blue, `#FF792F` Neon Orange, `#C5C7D0` Silver) visually distinct from the Student and Recruiter portals.  
**Home Path:** `/admin/dashboard`  
**Sidebar Groups:**
- **Overview**
  - `Overview` (`/admin/dashboard`) — 5 platform-wide KPIs (`Total Students`, `Total Recruiters`, `Open Jobs`, `Total Applications`, `Placed Students`) + 3 operational quick-link cards.
- **Governance**
  - `User Management` (`/admin/users`) — Search by name/email, filter by role (`student`, `recruiter`, `admin`; Recruiter Moderation uses `/admin/users?role=recruiter`), Activate/Suspend accounts with `role="alertdialog"` confirmation.
  - `Job Oversight` (`/admin/jobs`) — Filter by moderation status (`pending_review`, `approved`, `flagged`, `removed`), inspect job criteria, Approve/Flag/Remove with `role="alertdialog"` confirmation.
- **Insights**
  - `Placement Analytics` (`/admin/analytics`) — Overall placement rate, visual Placement by Branch breakdown, Application Funnel conversion bars, Top In-Demand Skills.

**Topbar Quick Action:** `Moderate Jobs` → `/admin/jobs` (with pending review filter shortcut).

---

## 3. Route-to-Breadcrumb & Page Header Mapping

Every authenticated page renders a consistent **Page Header** pattern inside `#main-content` (and synchronized breadcrumb in the sticky topbar):

| Route | Topbar Breadcrumb | Page Title (`h1`/`h2`) | Subtitle Purpose |
|---|---|---|---|
| `/student/dashboard` | `Student / Dashboard` | `Placement Dashboard` | Readiness summary & top matches |
| `/student/profile` | `Student / Academic Profile` | `Academic Profile` | Deterministic eligibility inputs |
| `/student/resume` | `Student / Resume & AI` | `Resume & Grounded AI` | PDF upload & verified skill extraction |
| `/student/jobs` | `Student / Job Discovery` | `Job Discovery` | Deterministic eligibility + AI ranking |
| `/student/applications` | `Student / Applications` | `My Applications` | Application lifecycle & withdrawal |
| `/recruiter/dashboard` | `Recruiter / Dashboard` | `Recruiter Dashboard` | Hiring overview & pending reviews |
| `/recruiter/profile` | `Recruiter / Company Profile` | `Company Profile` | Organization details & verification |
| `/recruiter/jobs` | `Recruiter / Job Postings` | `Job Postings` | Manage roles & hard eligibility gates |
| `/recruiter/applicants` | `Recruiter / Applicants` | `Applicant Review` | Fair triage & stage transitions |
| `/admin/dashboard` | `Admin / Overview` | `Placement Cell Overview` | Platform-wide health & shortcuts |
| `/admin/users` | `Admin / Users` | `User Management` | Account governance & access control |
| `/admin/jobs` | `Admin / Job Oversight` | `Job Oversight` | Moderation queue & compliance |
| `/admin/analytics` | `Admin / Analytics` | `Placement Analytics` | Branch rates, funnel & skill demand |

---

## 4. Standardized Cross-Screen Interaction Patterns

1. **Consistent Container Width:** All authenticated pages use the full `max-w-7xl` container from `AppLayout`; form-heavy pages (`StudentProfilePage`, `RecruiterProfilePage`) use a 2-column responsive layout (form + contextual guidance/summary card) instead of shrinking the page container.
2. **Unified Filter Toolbar:** Search input (`pl-9` with `Search` icon) + `<select>` filters + boolean toggles + `Clear` button when filters are active.
3. **Slide-Over Drawers (`Sheet`):** Used for secondary inspection without losing list context (`Skill-Gap Analysis` on Student Jobs, `Candidate Detail` on Recruiter Applicants, `Job Moderation Preview` on Admin Jobs). All drawers support `Escape`, backdrop click, and focus restoration.
4. **Confirmation Dialogs (`role="alertdialog"`):** Required before `Delete Resume`, `Withdraw Application`, `Suspend/Activate User`, `Flag/Remove Job`, and `Reject Candidate`.
