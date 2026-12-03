# CareerBridge AI — Student Experience & Screen Specifications (Phase 3)

**Document ID:** `P3-S2-02A`  
**Owner:** STUDENT UX Designer  
**Role Scope:** `ROLES.STUDENT` (`/student/*`)  
**Status:** Stage 3 Design Specification — Carbon Noir Pivot & Audit Remediation  
**Design System Reference:** [DESIGN_DIRECTION.md](file:///c:/Users/samjo/Downloads/projedct/docs/ui-ux/design/DESIGN_DIRECTION.md)  
**Strategy & IA References:** [PRODUCT_EXPERIENCE_STRATEGY.md](file:///c:/Users/samjo/Downloads/projedct/docs/ui-ux/design/PRODUCT_EXPERIENCE_STRATEGY.md), [INFORMATION_ARCHITECTURE.md](file:///c:/Users/samjo/Downloads/projedct/docs/ui-ux/design/INFORMATION_ARCHITECTURE.md)  
**Contracts:** [API_CONTRACT.md](file:///c:/Users/samjo/Downloads/projedct/docs/contracts/API_CONTRACT.md), [AI_OUTPUT_CONTRACT.md](file:///c:/Users/samjo/Downloads/projedct/docs/contracts/AI_OUTPUT_CONTRACT.md), [ERROR_RESPONSE_CONTRACT.md](file:///c:/Users/samjo/Downloads/projedct/docs/contracts/ERROR_RESPONSE_CONTRACT.md)

---

## 0. Student Portal Overview, Carbon Noir Tokens & Shared Guardrails

The Student Portal (`ROLES.STUDENT`) empowers university students to maintain a verified academic profile, upload PDF resumes for grounded AI extraction, discover open campus roles with deterministic eligibility gating separated from AI ranking, inspect skill-gap action plans, track applications, and respond to placement notifications.

### Carbon Noir Visual System (Student Portal)
All `/student/*` screens use the **Carbon Noir** dark editorial intelligence theme (strictly **no lavender** tints and **no generic repetitive card grids**):

| Token Role | Hex | Usage |
|---|---|---|
| **Canvas (Carbon Black)** | `#0B0B10` | App shell background, `#main-content` canvas, recessed wells |
| **Panel Surface (Graphite)** | `#181821` | Editorial panels, drawers, modals, table containers, dropzone base |
| **Border / Hairline (Slate)** | `#292938` | `1px solid #292938` panel borders, editorial dividers, progress tracks |
| **Primary Action (Violet Blue)** | `#8275FF` | Primary CTAs, active nav indicator, focus rings, AI match bars, unread indicators |
| **Meaningful Emphasis (Neon Orange)** | `#FF792F` | High-priority skill-gap emphasis, readiness attention, urgent deadlines, AI degraded callouts |
| **Primary / Body Text (Silver)** | `#C5C7D0` | Primary body copy, labels, table text (`#FFFFFF` / `#F4F5F8` for `h1` & KPI figures; `#8B8E9E` for muted metadata) |
| **Eligible / Verified** | `#34D399` | `Eligible` badge text & `CheckCircle2` icon on `#0D2B22` surface (`1px solid #14533C`) |
| **Ineligible / Destructive** | `#F87171` | `Not Eligible` / destructive text & `XCircle` icon on `#2A1215` surface (`1px solid #5C1D24`) |

### Shared Student UX Rules
1. **Strict Eligibility vs. AI Score Hierarchy:** Hard eligibility (`Eligible` / `Not Eligible`, backed by `eligibility.isEligible` and `eligibility.gateChecks`) is **always** rendered as the primary status badge with an explicit `lucide-react` icon (`CheckCircle2` or `XCircle`). Soft AI match score (`ranking.overallScore` `0–100%`) is **always** rendered in a separate secondary badge/meter (`#8275FF` Violet Blue on `#292938` track) and is never shown as overriding hard ineligibility (`scoringStatus: "skipped_ineligible"`).
2. **Zero Fabrication & Missing Fields:** Any missing or `null` profile/resume/job field (e.g., `rollNumber`, `workAuthorization`, `packageLpa`, `cgpa`, `certifications`) MUST render `"Not specified"` (or `"None extracted"` for empty AI sections) in `#8B8E9E`—never invented or placeholder-faked.
3. **Real Counts Only:** All KPIs and result counts MUST use `pagination.total` from paginated API envelopes or real object fields—never `items.length` from a truncated page (`limit=5` or `limit=20`).
4. **Graceful AI Degradation (`503 AI_UNAVAILABLE` / `429 AI_RATE_LIMITED`):** Non-AI student workflows (profile editing, PDF upload, browsing open jobs, deterministic eligibility checks, applying, withdrawing, viewing notifications) MUST remain 100% functional when Gemini is unavailable. AI failures render a non-blocking `#181821` warning banner with `1px solid #FF792F` Neon Orange border and `#FF792F` icon/accent (`role="status"` or `role="alert"`).
5. **Safe Destructive Actions & Accessible Overlays:** `Delete Resume` and `Withdraw Application` require an explicit confirmation modal using **`role="alertdialog"`**, `aria-modal="true"`, `aria-labelledby`, and `aria-describedby`. Non-destructive modals (e.g., `Apply`) and slide-over drawers (`Sheet`) use `role="dialog"`, `aria-modal="true"`. All modals and drawers support `Escape` key, backdrop click-to-close, and focus restoration to the triggering control.

---

## 1. Major Visual-Reference Screen #1: Student Dashboard

### 1.1 Screen Name and User Role
- **Screen Name:** Placement Dashboard (`StudentDashboard`)
- **Route:** `/student/dashboard`
- **Topbar Breadcrumb:** `Student / Dashboard`
- **User Role:** `ROLES.STUDENT`

### 1.2 Layout and Component Hierarchy (Asymmetric Editorial Student Career Intelligence)
Inside `AppLayout` (`256px` fixed left sidebar + `64px` sticky topbar on `#0B0B10` Carbon Black canvas, `max-w-7xl` `#main-content`):
1. **Editorial Header (`h1` + Subtitle + Primary CTA):** `Placement Dashboard` with contextual `#8275FF` Violet Blue CTA (`Upload Resume` if no primary resume, else `Explore Jobs`).
2. **Hero Readiness & Telemetry Strip (Asymmetric Split Panel, `#181821` Graphite with `1px solid #292938`):**
   - **Left (`lg:col-span-5`):** *Placement Readiness* 3-step checklist (`Academic Profile Completed`, `Primary PDF Resume Uploaded`, `AI Resume Extraction Run`)—incomplete steps highlighted with `#FF792F` Neon Orange emphasis; auto-collapses into a compact `"Placement Ready"` emerald strip once all 3 are complete.
   - **Right (`lg:col-span-7`):** Inline horizontal *Career Telemetry Rail* separated by `1px solid #292938` vertical hairlines (no repetitive boxed card grid):
     - `Academic CGPA` (from `StudentProfile.cgpa` or `"Not specified"`, `font-mono tabular-nums`)
     - `Resumes Uploaded` (`pagination.total` from `GET /api/v1/students/resumes`)
     - `Eligible Matches` (`pagination.total` from `GET /api/v1/ai/jobs/recommendations?eligibleOnly=true`)
     - `Total Applications` (`pagination.total` from `GET /api/v1/applications` — unfiltered total across all statuses)
3. **Main Asymmetric Editorial Workspace (`12`-column `8 / 4` split on desktop):**
   - **Left Column (`lg:col-span-8`): Student Career Intelligence Feed (`Top Eligible Matches`):**
     - **Spotlight Match (#1):** Featured `#181821` Graphite panel with `2px` `#8275FF` Violet Blue left accent bar, company, role, `Eligible` badge, separate `AI Match %` bar (`#8275FF`), matched skills summary, and `Skill Gap` / `Apply` actions.
     - **Ranked Eligible Feed (Items 2–5):** Compact editorial rows divided by `1px solid #292938` hairlines with inline `Eligible` badge, `AI Match %`, and `"View all X matches ->"` link to `/student/jobs`.
   - **Right Column (`lg:col-span-4`): Application Pipeline Rail & Profile Snapshot:**
     - **Recent Applications Rail:** Last 5 applications with stage pill (`applied`, `shortlisted`, `interview`, `offered`, `rejected`, `withdrawn`) + `"View all X ->"` link to `/student/applications`.
     - **Profile Snapshot Strip:** Compact `degree`, `branch`, `graduationYear`, and missing-field callout (`"Not specified"`).

```text
+-----------------------------------------------------------------------------------+
| [Sidebar 256px | #0B0B10] | Topbar (#0B0B10, border-b #292938)                    |
|                           | Student / Dashboard       [Explore Jobs] [Bell(2)] [S]|
| CareerBridge AI           +-------------------------------------------------------+
|                           | #main-content (max-w-7xl, bg-[#0B0B10], text-[#C5C7D0])
| Overview                  |                                                       |
| > Dashboard (#8275FF)     | Placement Dashboard                  [Upload Resume]  |
|                           | Career intelligence, eligibility, and pipeline status.|
| Career Readiness          |                                                       |
|   Academic Profile        | +-------------------------+-------------------------+ |
|   Resume & AI             | | READINESS (2/3)         | TELEMETRY RAIL          | |
|                           | | [x] Academic Profile    | CGPA    | RESUMES | ELIG. |
| Opportunities             | | [x] Primary Resume      | 8.40/10 | 2       | 14    |
|   Job Discovery           | | [!] AI Analysis (#FF792F)| TOTAL APPLICATIONS: 3   | |
|   Applications            | +-------------------------+-------------------------+ |
|                           |                                                       |
|                           | +-----------------------------------+ +-------------+ |
|                           | | SPOTLIGHT MATCH                   | | PIPELINE    | |
|                           | | | Software Engineer Intern        | | View all 3->| |
|                           | | | Acme Corp | Hybrid | 12 LPA     | |-------------| |
|                           | | | [Eligible]  AI Match: [====] 88%| | Backend Int.| |
|                           | | | [Skill Gap] [Apply]             | | Acme [Short]| |
|                           | |-----------------------------------| |-------------| |
|                           | | RANKED ELIGIBLE FEED (2-5)        | | Frontend Dev| |
|                           | | - Platform Intern @ Nimbus  [82%] | | Nova [Appl.]| |
|                           | | - Data Analyst @ Vertex     [79%] | |-------------| |
|                           | | View all 14 eligible matches ->   | | PROFILE     | |
|                           | +-----------------------------------+ | B.Tech CS   | |
| [User Footer]             |                                       | Grad: 2027  | |
+---------------------------+---------------------------------------+---------------+
```

### 1.3 Typography and Colors
- **Canvas & Surfaces:** Page background `#0B0B10` (Carbon Black); editorial panels `#181821` (Graphite) with `1px solid #292938` (Slate) border and `rounded-xl`.
- **Typography:**
  - Page `h1`: `Inter`, `24px` (`1.5rem`), `font-bold`, `#F4F5F8`, tracking `-0.02em`.
  - Section `h2`: `Inter`, `18px` (`1.125rem`), `font-semibold`, `#F4F5F8`.
  - Body / panel text: `Inter`, `14px`, `#C5C7D0` (Silver).
  - Telemetry values & AI scores: `JetBrains Mono`, `20px` (`1.25rem`) for telemetry / `14px` for inline scores, `font-semibold`, `tabular-nums`, `#F4F5F8`.
  - Metadata / labels: `Inter`, `12px` (`0.75rem`), `font-medium`, `#8B8E9E`.
- **Semantic Badges & Accents (Icon + Text):**
  - `Eligible`: `#34D399` text + `CheckCircle2` icon on `#0D2B22` (`border-[#14533C]`).
  - `AI Match %`: `#8275FF` (Violet Blue) progress bar fill on `#292938` track.
  - Primary CTA: `#8275FF` background, `#0B0B10` or `#FFFFFF` high-contrast label, hover `#7163F5`.
  - Meaningful Emphasis (incomplete readiness / urgent deadline): `#FF792F` (Neon Orange).

### 1.4 Responsive Behavior
- **Mobile (`< 640px`):** Sidebar collapses to slide-over drawer (`#181821` on `#0B0B10/70` backdrop); Hero Readiness & Telemetry Strip stacks vertically with a `2x2` telemetry sub-grid; main `8/4` split stacks single-column (`grid-cols-1`); action buttons wrap cleanly with `min-h-[40px]` touch targets.
- **Tablet (`640px–1024px`):** Sidebar remains slide-over drawer (`< 1024px`); telemetry rail renders `4`-column inline strip; main workspace stacks `1` column until `lg` (`1024px`).
- **Desktop (`> 1024px`):** Persistent `256px` left sidebar; Hero Readiness & Telemetry Strip renders `5/7` split; main workspace renders `12`-column asymmetric editorial split (`lg:col-span-8` Career Intelligence Feed / `lg:col-span-4` Application Pipeline Rail).

### 1.5 Key Interactions
- **Readiness Step Navigation:** Clicking an incomplete step in the Readiness Checklist routes directly to `/student/profile` or `/student/resume`.
- **Quick Skill-Gap Inspection:** Clicking `Skill Gap` on a Top Eligible Match navigates to `/student/jobs?jobId=<id>&openGap=true` (or opens the Skill-Gap drawer).
- **Quick Apply:** Clicking `Apply` opens a compact confirmation/cover-note modal (`role="dialog"`, `aria-modal="true"`, `Escape` and backdrop click to close, focus restored on close) submitting `POST /api/v1/applications`.
- **Keyboard Navigation:** All telemetry links, match rows, and action buttons are reachable via `Tab` with `focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]`.

### 1.6 Data Requirements
- `GET /api/v1/students/profile` → populates `Academic CGPA` (`data.cgpa`), readiness step 1 (`degree`, `branch`, `graduationYear`, `cgpa` present).
- `GET /api/v1/students/resumes?page=1&limit=1` → populates `Resumes Uploaded` telemetry using **`pagination.total`** (never `data.length`), and readiness step 2 (`pagination.total > 0`).
- `GET /api/v1/ai/resumes/analyses?page=1&limit=1` → populates readiness step 3 (`pagination.total > 0` with `analysisStatus === "completed"`).
- `GET /api/v1/ai/jobs/recommendations?page=1&limit=5&eligibleOnly=true` → populates `Top Eligible Matches` (`data[]`) and `Eligible Matches` telemetry using **`pagination.total`** (never `data.length`).
- `GET /api/v1/applications?page=1&limit=5` → populates `Recent Applications` (`data[]`) and `Total Applications` telemetry using **`pagination.total`**.

### 1.7 Loading, Empty, and Error States
- **Loading:** Skeleton blocks (`bg-[#292938] animate-pulse`) matching exact telemetry strip height and 5-row match/application list heights to prevent Cumulative Layout Shift (CLS).
- **Empty States:**
  - Profile missing (`404` on `/students/profile`): Telemetry shows `"Not specified"`; `#FF792F` Neon Orange CTA `"Complete Academic Profile"` in Readiness Strip.
  - Zero Eligible Matches: Panel shows `"No eligible matches yet"` with guidance to update skills/profile or browse all open jobs (`/student/jobs?eligibleOnly=false`).
  - Zero Applications: Rail shows `"No applications submitted yet"` with CTA `"Browse Open Jobs"`.
- **Error States:**
  - `503 AI_UNAVAILABLE` / `429 AI_RATE_LIMITED` on `/ai/jobs/recommendations`: Render non-blocking `#181821` warning banner with `border-[#FF792F]` (`"AI recommendations are temporarily unavailable. You can still browse all open jobs and check deterministic eligibility."`) and provide a direct `"Browse Open Jobs"` button; fallback to `GET /api/v1/jobs?page=1&limit=5&eligibleOnly=true` so the student still sees eligible open roles.
  - General API failure: Inline `#2A1215` / `#F87171` alert (`role="alert"`) with `Retry` button.

---

## 2. Screen: Academic Profile (`StudentProfilePage`)

- **Screen Name & Role:** `Academic Profile` (`/student/profile`, `ROLES.STUDENT`), Breadcrumb: `Student / Academic Profile`.
- **Layout:** Asymmetric `12`-column split on `#0B0B10` Carbon Black canvas (`max-w-7xl`):
  - **Left (`lg:col-span-8`):** Structured Academic Profile Form inside `#181821` Graphite panels (`border-[#292938]`) grouped into 3 sections:
    1. *Academic Standing:* `rollNumber` (optional), `degree`, `branch`, `graduationYear`, `cgpa` (`0.00–10.00`), `activeBacklogs` (`>= 0`).
    2. *Technical Skills & Work Authorization:* Interactive skill tag/chip input (`skills[]` with Enter/comma add + `x` remove buttons, `#292938` chips with `#C5C7D0` text) and `workAuthorization` select/input.
    3. *External Links:* `portfolioUrl` and `linkedinUrl` (validated URLs).
  - **Right (`lg:col-span-4`):** Sticky *Eligibility Impact Summary* `#181821` Graphite panel explaining how `cgpa`, `branch`, `degree`, `graduationYear`, `activeBacklogs`, and `skills` drive deterministic Layer 1 job eligibility, plus missing-field indicators (`"Not specified"` in `#8B8E9E`, highlighted with `#FF792F` Neon Orange dot if required for eligibility).
- **Key Interactions:**
  - Client-side + server-side Zod validation mapped to inline `#F87171` field errors (`aria-invalid="true"`, `aria-describedby`).
  - Unsaved changes warning if navigating away with dirty form state.
  - Save button (`#8275FF` Violet Blue) shows loading spinner + disabled state, followed by `role="status"` confirmation banner (`"Academic profile saved"`).
- **Data Requirements:**
  - `GET /api/v1/students/profile` (initial load; `404` treated as first-time profile setup, not fatal error).
  - `PUT /api/v1/students/profile` (`{ rollNumber?, degree, branch, graduationYear, cgpa, activeBacklogs, skills[], workAuthorization?, portfolioUrl?, linkedinUrl? }`).
- **Loading / Empty / Error States:** Form skeleton (`bg-[#292938] animate-pulse`) on load; `"Not specified"` shown in summary panel for optional unset fields; `400 VALIDATION_ERROR` maps `error.details[]` (`field`, `message`) directly under matching inputs.

---

## 3. Major Visual-Reference Screen #2: Resume Analysis Dashboard (`Resume Upload & AI Analysis` + `Analysis Results & History`)

### 3.1 Screen Name and User Role
- **Screen Name:** Resume & Grounded AI (`StudentResumePage` — combines **Resume Upload & AI Analysis** and **Analysis Results & History**)
- **Route:** `/student/resume`
- **Topbar Breadcrumb:** `Student / Resume & AI`
- **User Role:** `ROLES.STUDENT`

### 3.2 Layout and Component Hierarchy (Asymmetric Editorial Intelligence Workspace)
Inside `AppLayout` (`max-w-7xl`, `#0B0B10` canvas):
1. **Page Header:** `Resume & Grounded AI` + groundedness helper badge (`"Zero-fabrication extraction from your PDF"` in `#181821` / `border-[#292938]`).
2. **Top Row (`12`-column asymmetric split):**
   - **Left (`lg:col-span-5`): PDF Upload Dropzone & Uploaded Resumes Rail (`#181821` Graphite):**
     - Drag-and-drop / file-picker dropzone (`PDF only, <= 5 MB`), `setAsPrimary` checkbox, `Upload Resume` button (`#8275FF` Violet Blue).
     - Paginated **My Resumes** list showing filename, upload date, `Primary` badge (`#8275FF`), `parseStatus` (**`'pending' | 'extracted' | 'failed'`**), `Analyze` button, and `Delete` button (trash icon).
     - **Contract Note (`F-06`):** Primary status is set **only** via the `setAsPrimary` field on `POST /api/v1/students/resume` during upload; there is **no** separate `setPrimaryResume` endpoint.
   - **Right (`lg:col-span-7`): Active AI Analysis Results Panel (`ResumeAnalysisResult`, `#181821` Graphite):**
     - Header with `analysisStatus` badge, timestamp, and `"Grounded in uploaded PDF"` notice.
     - **Summary** block (plain text from `data.summary` in `#C5C7D0`).
     - **Extracted Skills** grouped into `Technical`, `Tools`, and `Soft` skill chips.
     - **Education**, **Experience**, **Projects**, and **Certifications** editorial sections (any empty array renders `"None extracted from resume"` in `#8B8E9E`).
     - **Missing Sections Callout (`missingSections[]`):** `#FF792F` Neon Orange bordered callout listing sections not found in the PDF (e.g., `certifications`) so students know what to add to their resume rather than the AI inventing it.
3. **Bottom Section: Analysis Results & History (`GET /api/v1/ai/resumes/analyses`):**
   - Paginated history table/list inside `#181821` Graphite (`Analysis Date`, `Resume Filename`, `Status`, `Skills Extracted Count`, `View Result` action that loads `GET /api/v1/ai/resumes/analyses/:analysisId` into the active viewer).

```text
+-----------------------------------------------------------------------------------+
| Student / Resume & AI                                                             |
|-----------------------------------------------------------------------------------|
| Resume & Grounded AI                        [Zero-fabrication PDF extraction]     |
| Upload a PDF resume (<= 5 MB) and inspect strictly grounded AI extractions.       |
|                                                                                   |
| +-----------------------------------+ +-----------------------------------------+ |
| | Upload PDF Resume (#181821)       | | AI Analysis Result (Latest) (#181821)   | |
| | +-------------------------------+ | | [Completed]  Grounded in: Sam_CV_v2.pdf | |
| | | Drop PDF here or Browse       | | |-----------------------------------------| |
| | | Max 5 MB | application/pdf    | | | Summary                                 | |
| | +-------------------------------+ | | Final-year B.Tech CS student with...    | |
| | [x] Set as primary resume         | |                                         | |
| | [ Upload Resume (#8275FF) ]       | | Skills                                  | |
| |-----------------------------------| | Technical: [React] [Node.js] [MongoDB]  | |
| | My Resumes (2)                    | | Tools:     [Git] [Vite] [Tailwind]      | |
| | * Sam_CV_v2.pdf [Primary]         | | Soft:      [Team collaboration]         | |
| |   Extracted | Dec 1 [Analyze][Del]| |                                         | |
| | * Sam_CV_v1.pdf                   | | Education (1)       | Experience (1)    | |
| |   Extracted | Nov 20[Analyze][Del]| | ABC Inst. | B.Tech  | SWE Intern @ Acme | |
| +-----------------------------------+ | CGPA: 8.40          | May-Jul 2026      | |
|                                       |                                         | |
|                                       | Projects (1)        | Certifications (0)| |
|                                       | Campus Event Portal | None extracted    | |
|                                       |                                         | |
|                                       | [!] Missing sections: certifications    | |
|                                       |     (Neon Orange #FF792F emphasis)      | |
|                                       +-----------------------------------------+ |
|                                                                                   |
| +-------------------------------------------------------------------------------+ |
| | Analysis History (3)                                                          | |
| | Date        | Resume          | Status    | Technical Skills | Action         | |
| | Dec 1, 2026 | Sam_CV_v2.pdf   | Completed | 5 extracted      | [View Result]  | |
| | Nov 20,2026 | Sam_CV_v1.pdf   | Completed | 4 extracted      | [View Result]  | |
| | < Prev  Page 1 of 1  Next >                                                   | |
| +-------------------------------------------------------------------------------+ |
+-----------------------------------------------------------------------------------+
```

### 3.3 Typography and Colors
- **Dropzone:** Dashed border `border-2 border-dashed border-[#292938] bg-[#0B0B10]`, hover/drag-active `border-[#8275FF] bg-[#8275FF]/10`.
- **Typography:**
  - Section titles (`h2`): `Inter`, `18px`, `font-semibold`, `#F4F5F8`.
  - Group subheadings (`Technical`, `Education`, `Experience`, `Projects`): `Inter`, `12px`, `font-semibold uppercase tracking-wider`, `#8B8E9E`.
  - Dates, CGPAs, file sizes, counts: `JetBrains Mono`, `13px–14px`, `tabular-nums`, `#C5C7D0`.
- **`parseStatus` Badges:**
  - `extracted`: `#34D399` on `#0D2B22` (`border-[#14533C]`)
  - `pending`: `#FF792F` on `#2A1810` (`border-[#5C2D16]`)
  - `failed`: `#F87171` on `#2A1215` (`border-[#5C1D24]`)
- **Skill Chips (Dark Carbon Noir):**
  - `technical`: `bg-[#8275FF]/15 text-[#A59BFF] border-[#8275FF]/40`
  - `tools`: `bg-[#292938] text-[#C5C7D0] border-[#3A3A4E]`
  - `soft`: `bg-[#0D2B22] text-[#34D399] border-[#14533C]`
- **Delete Button:** `text-[#F87171] hover:bg-[#2A1215]` with `Trash2` icon and accessible `aria-label="Delete Sam_CV_v2.pdf"`.

### 3.4 Responsive Behavior
- **Mobile (`< 640px`):** Upload/Resumes column stacks above AI Analysis panel (`grid-cols-1`); Education/Experience/Projects internal 2-column sub-grids stack to `1` column; Analysis History renders as stacked rows instead of a horizontal table.
- **Tablet (`640px–1024px`):** Single-column main stack (`grid-cols-1`) with 2-column internal sub-grids (`sm:grid-cols-2`) for Education/Experience/Projects.
- **Desktop (`> 1024px`):** `12`-column asymmetric split (`lg:col-span-5` upload/list, `lg:col-span-7` analysis viewer) + full-width Analysis History panel below.

### 3.5 Key Interactions
- **Client-Side Pre-Upload Guard:** Validates `.pdf` / `application/pdf` and `<= 5 * 1024 * 1024` bytes before calling `POST /api/v1/students/resume`, surfacing immediate inline `#F87171` error if invalid.
- **Trigger AI Analysis:** Clicking `Analyze` calls `POST /api/v1/ai/resumes/:resumeId/analyze`, disables the button with `"Analyzing PDF..."` spinner, and updates both the active Analysis viewer and Analysis History table on completion.
- **Destructive Delete Confirmation (`role="alertdialog"`):** Clicking `Delete` opens a confirmation modal (`role="alertdialog"`, `aria-modal="true"`, `aria-labelledby`, `aria-describedby`) on `#181821` Graphite with `border-[#292938]`:
  - Title: `"Delete Resume?"`
  - Body: `"Are you sure you want to delete <filename>? Past applications that referenced this resume will retain their snapshot, but you cannot undo this deletion."`
  - Controls: `Cancel` (secondary `#292938`, default focus) and `Delete Resume` (destructive `bg-[#DC2626] text-white`).
  - Supports `Escape` key and backdrop click to cancel, returning focus to the `Delete` button.
- **History Inspection & Pagination:** Clicking `View Result` fetches `GET /api/v1/ai/resumes/analyses/:analysisId` and scrolls/focuses the Analysis Results panel. Resume list and Analysis History each support `page` / `limit` pagination.

### 3.6 Data Requirements
- `POST /api/v1/students/resume` (`multipart/form-data`: `file`, `setAsPrimary?`) → `201 { resume, parseStatus }` (`parseStatus`: `'pending' | 'extracted' | 'failed'`). Note: `setAsPrimary` on upload is the **only** primary-resume mechanism (no `setPrimaryResume` endpoint).
- `GET /api/v1/students/resumes?page=1&limit=20` → paginated `Resume[]` (`pagination.total` shown in `"My Resumes (X)"` header)
- `GET /api/v1/students/resumes/:resumeId` → single `Resume`
- `DELETE /api/v1/students/resumes/:resumeId` → `{ deleted: true }`
- `POST /api/v1/ai/resumes/:resumeId/analyze` → `ResumeAnalysisResult`
- `GET /api/v1/ai/resumes/analyses?page=1&limit=20` → paginated `ResumeAnalysis[]` (`pagination.total` shown in `"Analysis History (X)"`)
- `GET /api/v1/ai/resumes/analyses/:analysisId` → single `ResumeAnalysis`

### 3.7 Loading, Empty, and Error States
- **Loading:**
  - Upload in progress: Progress/spinner state inside dropzone button.
  - AI Analysis in progress: Skeleton blocks (`bg-[#292938] animate-pulse`) inside the right-hand Analysis panel with `aria-live="polite"` status `"Extracting skills and experience from your PDF..."`.
- **Empty States:**
  - Zero resumes: `"No resumes uploaded yet. Upload a PDF (max 5 MB) to unlock AI skill extraction and job matching."`
  - Resume uploaded but no analysis yet: `"Ready to analyze. Click 'Analyze' on any uploaded resume to extract verified skills and experience."`
  - Missing fields inside `ResumeAnalysisResult`: `cgpa: null` → `"Not specified"`; empty `experience` / `projects` / `certifications` → `"None extracted from resume"`.
- **Error States:**
  - `400 INVALID_FILE_TYPE` / `413 FILE_TOO_LARGE` / `422 PDF_EXTRACTION_FAILED`: Inline `#2A1215` / `#F87171` alert in Upload card explaining the exact PDF issue (e.g., scanned/encrypted PDF has insufficient extractable text).
  - `503 AI_UNAVAILABLE` / `429 AI_RATE_LIMITED` / `502 AI_VALIDATION_ERROR` on `/analyze`: Non-blocking `#181821` banner with `border-[#FF792F]` (`"AI resume analysis is temporarily unavailable. Your uploaded PDF is saved and ready for job applications."`). Upload and deletion continue to work normally.

---

## 4. Major Visual-Reference Screen #3: Job Discovery & Matching (`Job Discovery & Details`, `Eligibility & Matching Results`, `Skill-Gap Analysis`)

### 4.1 Screen Name and User Role
- **Screen Name:** Job Discovery & Matching (`StudentJobsPage` + `Eligibility & Match Breakdown` + `Skill-Gap Analysis` Drawer)
- **Route:** `/student/jobs`
- **Topbar Breadcrumb:** `Student / Job Discovery`
- **User Role:** `ROLES.STUDENT`

### 4.2 Layout and Component Hierarchy (Asymmetric Master-Detail Intelligence Feed)
Inside `AppLayout` (`max-w-7xl`, `#0B0B10` canvas):
1. **Page Header:** `Job Discovery` + Result count (`"Showing X of Y jobs"` using `pagination.total`).
2. **0-Resume Blocking / Empty Gate (`F-12`):**
   - If `resumes.pagination.total === 0`, render a prominent `#181821` Graphite banner/empty state with `#FF792F` Neon Orange accent (`"Upload a PDF resume to unlock AI job matching, skill-gap analysis, and applications"`) and a primary `#8275FF` CTA (`Upload Resume` → `/student/resume`). `AI Match`, `Skill Gap`, and `Apply` actions are blocked with an explicit tooltip/message until at least one resume is uploaded.
3. **Unified Filter Toolbar (`#181821` Graphite, `border-[#292938]`):**
   - **Server-side filters** (sent to `GET /api/v1/jobs`):
     - `search` input (`pl-9` with `Search` icon, placeholder `"Search job title, company, or skill..."`)
     - `branch` select
     - `jobType` select using exact API enum values: **`full_time`** (label: `Full-time`), **`internship`** (label: `Internship`), **`part_time`** (label: `Part-time`), **`contract`** (label: `Contract`) — never `'full-time'`
     - `eligibleOnly` toggle switch (`true` / `false`)
   - **Client-side current-page filter (`F-06`):**
     - `Work Mode` select (`remote`, `hybrid`, `onsite`) — explicitly labeled `"Current page filter"` in UI/tooltip and applied **client-side only** to the currently fetched `data[]` page (never sent as a server query param to `/api/v1/jobs`).
   - `Clear Filters` pill (visible when any filter is active).
4. **Asymmetric Opportunity Feed (`lg:col-span-7` feed + `lg:col-span-5` sticky Intelligence Preview / Slide-Over `Sheet`):**
   - **Ranked Opportunity Rows (Left):** Each row (`#181821` Graphite, `border-[#292938]`, selected row highlighted with `border-[#8275FF]`) cleanly separates:
     - **Header:** Job Title, Company Name, Location / Work Mode / `jobType`, Package (`packageLpa` or `"Not specified"`), Deadline (urgent deadlines highlighted in `#FF792F` Neon Orange).
     - **Layer 1 — Deterministic Eligibility Gate (Primary):** Explicit `Eligible` (`#34D399`) or `Not Eligible` (`#F87171`) badge + inline `gateChecks` summary and `ineligibilityReasons[]`.
     - **Layer 2 — Soft AI Match Score (Secondary):** Separate `AI Match: 86%` (`#8275FF` Violet Blue meter, `font-mono tabular-nums`) when `isEligible === true` and Gemini succeeded; or `"AI Score: Skipped (Ineligible)"` when `isEligible === false`; or `"AI Score: Unavailable"` when `scoringStatus === "ai_unavailable"`.
     - **Row Actions:** `Details & Match`, `Skill Gap`, `Apply` (disabled with reason if 0 resumes / already applied / closed / ineligible).
   - **Slide-Over Drawers (`Sheet`, `role="dialog"`, `aria-modal="true"`):**
     - **Job Details & Match Breakdown Drawer:** Full job description, required vs. preferred skills, deterministic `gateChecks` table, and `ranking.breakdown` (`skillRelevance`, `projectRelevance`, `experienceRelevance`, `educationRelevance`) + `ranking.explanation`.
     - **Skill-Gap Analysis Drawer (`POST /api/v1/ai/skill-gap`):** Displays `matchedSkills[]`, `missingRequiredSkills[]`, `missingPreferredSkills[]`, and prioritized `recommendations[]` (`skill`, `priority` badge `high` in `#FF792F` Neon Orange / `medium` / `low`, `reason`, `actionableStep`).

```text
+-----------------------------------------------------------------------------------+
| Student / Job Discovery                                      Showing 1-20 of 42   |
|-----------------------------------------------------------------------------------|
| Job Discovery                                                                     |
| Explore open campus roles with deterministic eligibility and AI match insights.   |
|                                                                                   |
| +-------------------------------------------------------------------------------+ |
| | [Q Search...] [Branch v] [jobType: full_time|internship|...] [x] Eligible Only| |
| | Client-side current-page filter: [Work Mode: All v]               [Clear All] | |
| +-------------------------------------------------------------------------------+ |
|                                                                                   |
| +---------------------------------------+ +-------------------------------------+ |
| | OPPORTUNITY FEED (#181821)            | | SLIDE-OVER DRAWER: Skill-Gap (480px)| |
| |---------------------------------------| |-------------------------------------| |
| | > Backend Software Engineer Intern    | | Skill-Gap Analysis              [X] | |
| |   Acme Technologies | Hybrid | 12 LPA | | Backend SWE Intern @ Acme           | |
| |   jobType: internship | Dec 20, 2026  | |                                     | |
| |   [v] Eligible (All 5 gates passed)   | | Matched Skills (3)                  | |
| |       AI Match: [=========-] 88%      | | [React] [Node.js] [MongoDB]         | |
| |   [Details & Match] [Skill Gap][Apply]| |                                     | |
| |---------------------------------------| | Missing Required (2)                | |
| |   Cloud Platform Engineer             | | [TypeScript] [Automated Testing]    | |
| |   Nimbus Labs | Remote | Not specified| |                                     | |
| |   jobType: full_time                  | | Actionable Recommendations          | |
| |   [x] Not Eligible                    | | +---------------------------------+ | |
| |       - CGPA 6.80 < min 7.50          | | | TypeScript     [HIGH | #FF792F] | | |
| |       AI Score: Skipped (Ineligible)  | | | Reason: Mandatory requirement...  | | |
| |   [Details & Match] [Skill Gap]       | | | Step: Convert an existing React...| | |
| +---------------------------------------+ | +---------------------------------+ | |
|                                           +-------------------------------------+ |
| < Prev   Page 1 of 3 (42 total)   Next >                                          |
+-----------------------------------------------------------------------------------+
```

### 4.3 Typography and Colors
- **Eligibility vs. AI Score Separation:**
  - `Eligible`: `#34D399` on `#0D2B22` (`border-[#14533C]`) with `CheckCircle2`.
  - `Not Eligible`: `#F87171` on `#2A1215` (`border-[#5C1D24]`) with `XCircle`.
  - `AI Match %`: `#8275FF` (Violet Blue) bar on `#292938` track + `JetBrains Mono` `font-semibold tabular-nums` percentage.
- **Skill-Gap Priority Badges:**
  - `high`: `#FF792F` (Neon Orange) on `#2A1810` (`border-[#5C2D16]`)
  - `medium`: `#FBBF24` on `#29200D` (`border-[#5C4414]`)
  - `low`: `#C5C7D0` on `#292938` (`border-[#3A3A4E]`)
- **Drawer Surface:** `#181821` (Graphite) with `border-l border-[#292938]`, backdrop `bg-[#0B0B10]/75`.

### 4.4 Responsive Behavior
- **Mobile (`< 640px`):** Filter bar stacks vertically (`flex-col gap-2`); opportunity rows are full-width `1`-column; slide-over drawers expand to full viewport width (`w-full`) with sticky header and close button (`min-h-[40px]`).
- **Tablet (`640px–1024px`):** Filter bar wraps into `2` rows; opportunity feed renders `1` column; slide-over drawer uses `max-w-md` (`448px`).
- **Desktop (`> 1024px`):** Single-row server filter toolbar + compact client-side current-page filter strip; asymmetric feed + drawer (`max-w-lg` `512px`) without losing scroll position in the underlying list.

### 4.5 Key Interactions
- **Server-Side Filtering & Pagination:** Changing `search` (debounced `300ms`), `branch`, `jobType` (`full_time` | `internship` | `part_time` | `contract`), `eligibleOnly`, or `page` updates URL query params and re-fetches `/api/v1/jobs` (or `/api/v1/ai/jobs/recommendations` when sorted by AI recommendations) resetting `page=1` on filter changes.
- **Client-Side Current-Page Filter (`Work Mode`):** Filtering by `workMode` (`remote`, `hybrid`, `onsite`) filters only the currently loaded `data[]` page in memory and displays `"Filtered on current page"` indicator so the user understands `pagination.total` reflects server totals.
- **On-Demand Match Inspection:** Clicking `Details & Match` fetches `GET /api/v1/jobs/:jobId` and `POST /api/v1/ai/jobs/:jobId/match` (with optional `resumeId` selector if student has multiple resumes).
- **Skill-Gap Drawer:** Clicking `Skill Gap` opens the slide-over drawer and triggers `POST /api/v1/ai/skill-gap` (`{ jobId, resumeId? }`). Pressing `Escape` or clicking the backdrop closes the drawer and restores focus to the triggering `Skill Gap` button.
- **Apply Flow:** Clicking `Apply` opens a compact Apply modal (`role="dialog"`, `aria-modal="true"`) with optional `resumeId` picker (defaults to primary resume) and optional `coverNote` textarea, submitting `POST /api/v1/applications`. Handles `409 CONFLICT` (already applied) by updating row badge to `Applied`.

### 4.6 Data Requirements
- `GET /api/v1/jobs?page=1&limit=20&search=&branch=&jobType=&status=open&eligibleOnly=true` → paginated `Job[]` + `pagination.total` (Note: **no** `workMode` server query param)
- `GET /api/v1/ai/jobs/recommendations?page=1&limit=20&eligibleOnly=true` → paginated `JobMatch[]` + `pagination.total`
- `GET /api/v1/jobs/:jobId` → single `Job`
- `POST /api/v1/ai/jobs/:jobId/match` (`{ resumeId? }`) → `JobMatchResult` (`eligibility`, `ranking`)
- `POST /api/v1/ai/skill-gap` (`{ jobId, resumeId? }`) → `SkillGapAnalysisResult`
- `POST /api/v1/applications` (`{ jobId, resumeId?, coverNote? }`) → `201 Application`

### 4.7 Loading, Empty, and Error States
- **Loading:** 4–6 editorial row skeletons (`bg-[#292938] animate-pulse`) on page/filter change; spinner + skeleton inside `Details & Match` and `Skill-Gap` drawers while AI endpoints resolve.
- **Empty States:**
  - **0 Resumes (`resumes.pagination.total === 0`):** Blocking empty/gate banner on `/student/jobs`: `"No resume uploaded. Upload a PDF resume to run AI matching, view skill gaps, and submit applications."` with primary `#8275FF` CTA `Upload Resume` (`/student/resume`).
  - `eligibleOnly=true` returns `0` jobs: `"No jobs match your current eligibility criteria or filters."` with two clear actions: `Show All Open Jobs` (`eligibleOnly=false`) and `Clear Filters`.
  - Missing `packageLpa` or `workAuthorizationRequired`: Displayed as `"Not specified"`.
- **Error States:**
  - `503 AI_UNAVAILABLE` / `429 AI_RATE_LIMITED` / `502 AI_VALIDATION_ERROR`:
    - On `/ai/jobs/:jobId/match`: Deterministic `eligibility` (`isEligible`, `ineligibilityReasons`, `gateChecks`) is **still rendered**; `ranking` shows `"AI match score temporarily unavailable"` (`scoringStatus: "ai_unavailable"`).
    - On `/ai/skill-gap`: Drawer displays non-blocking `#181821` banner with `border-[#FF792F]` (`"AI skill-gap recommendations are temporarily unavailable. Review the job's required skills in Job Details."`) with a `Retry` button.
  - `422 UNPROCESSABLE_ENTITY` on `POST /api/v1/applications` (e.g., job closed or ineligible): Inline `#2A1215` / `#F87171` error inside Apply modal with exact `error.message`.

---

## 5. Additional Student Screens

### 5.1 My Applications (`StudentApplicationsPage`)
- **Route & Breadcrumb:** `/student/applications` (`Student / Applications`)
- **Layout:** `#181821` Graphite filter toolbar + paginated editorial `DataTable` (collapsing to stacked rows `< 768px`) + `Application Progress` slide-over drawer (`role="dialog"`, `aria-modal="true"`):
  - **Server-side filter:** `Status` select (`All`, `applied`, `shortlisted`, `interview`, `offered`, `rejected`, `withdrawn`) sent as `status` query param.
  - **Client-side current-page filter (`F-06`):** `Search` by job/company input — explicitly labeled `"Filter current page"` and executed **client-side only** on the active page's `data[]` (never sent as a `search` query param to `GET /api/v1/applications`).
- **Key Interactions:**
  - **Progress Timeline:** Clicking a row or `View Progress` opens a drawer calling `GET /api/v1/applications/:applicationId` and `GET /api/v1/applications/:applicationId/progress` to render `statusHistory[]` chronologically, plus the eligibility/match snapshot at time of application.
  - **Confirmed Withdraw Action (`role="alertdialog"`):** Clicking `Withdraw` (available only when status is `applied`, `shortlisted`, or `interview`) opens a confirmation modal (**`role="alertdialog"`**, `aria-modal="true"`, `aria-labelledby`, `aria-describedby`, `Escape` to close) with an optional `note` input, submitting `PATCH /api/v1/applications/:applicationId/withdraw`.
- **Data Requirements:**
  - `GET /api/v1/applications?page=1&limit=20&status=` (no `search` server query param)
  - `GET /api/v1/applications/:applicationId`
  - `GET /api/v1/applications/:applicationId/progress`
  - `PATCH /api/v1/applications/:applicationId/withdraw` (`{ note? }`)
- **Loading / Empty / Error States:** Table skeleton (`bg-[#292938] animate-pulse`) on load; empty state `"You haven't applied to any jobs yet"` with `#8275FF` CTA `"Explore Jobs"`; `409 CONFLICT` on invalid withdraw state displays inline `#2A1215` / `#F87171` `role="alert"` message.

### 5.2 Notifications (`NotificationBell` Popover & Full View)
- **Surface:** Global sticky topbar `NotificationBell` across all `/student/*` routes (plus optional `"View all notifications"` modal/drawer for pagination beyond the latest 20).
- **Layout & Responsive Behavior:**
  - Bell button (`w-9 h-9`, `aria-label="Notifications"`, unread count badge in `bg-[#8275FF] text-white font-mono text-[11px]`).
  - Popover panel (`#181821` Graphite, `border-[#292938]`): `w-80 sm:w-96 max-w-[calc(100vw-2rem)]` anchored `right-0` so it never overflows `< 360px` mobile screens.
  - Header: `Notifications` + `Mark all as read` button (`PATCH /api/v1/notifications/read-all`).
  - List items: Unread dot (`bg-[#8275FF]`, or `#FF792F` for urgent placement/deadline alerts), concise message in `#C5C7D0`, relative timestamp (`JetBrains Mono` `#8B8E9E` `12px`), and click-to-mark-read (`PATCH /api/v1/notifications/:notificationId/read`) + deep-link navigation (e.g., to `/student/applications` or `/student/jobs`).
- **Key Interactions:** `Escape` key and outside click close the popover and return focus to the bell button.
- **Data Requirements:**
  - `GET /api/v1/notifications?page=1&limit=20&unreadOnly=false`
  - `PATCH /api/v1/notifications/:notificationId/read`
  - `PATCH /api/v1/notifications/read-all`
- **Loading / Empty / Error States:** Compact 3-row skeleton (`bg-[#292938] animate-pulse`) inside popover; empty state `"You're all caught up"`; non-blocking `#FF792F` retry link if fetch fails.
