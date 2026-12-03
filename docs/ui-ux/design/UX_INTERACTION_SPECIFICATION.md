# CareerBridge AI — UX Interaction Specification (Phase 3)

**Task ID:** `CN-01` (supersedes `P3-S2-02D`)  
**Owner:** UX Interaction Architect  
**Status:** Specification for Frontend Implementation & QA  
**Aligned With:** `DESIGN_DIRECTION.md`, `DESIGN_SYSTEM.md`, `COMPONENT_CATALOG.md`, `INFORMATION_ARCHITECTURE.md`, `frontend/src/index.css`

---

## 1. Navigation, Keyboard Shortcuts & Skip-Link Behavior

### 1.1 Skip-to-Content Link
- **Markup & Target:** Every authenticated (`AppLayout.jsx`) and standalone auth page renders `<a href="#main-content" className="skip-link">Skip to main content</a>` as the first focusable element in the DOM, targeting `<main id="main-content" tabIndex={-1}>`.
- **Styling (`frontend/src/index.css`):** Visually hidden off-screen (`left: -9999px`) until `:focus`, when it appears at `top: 1rem; left: 1rem` with `#8275FF` (Violet Blue) background, `#0B0B10` (Carbon Black) text (`5.4:1` WCAG AA contrast), `z-50`, and `focus-visible` ring.
- **Behavior:** Activating via `Enter` moves focus directly into `#main-content` without scrolling past the sticky topbar (`scroll-mt-20` on `#main-content` recommended).

### 1.2 Global Keyboard Navigation & Focus Rules
- **Focus Ring Standard:** All interactive controls (`button`, `a`, `input`, `select`, `textarea`, sortable `<th>` buttons) must expose `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]`. Never suppress focus outlines for keyboard users.
- **`Escape` Key Contract:**
  - Closes the topmost open overlay in strict stack order: **Confirmation Dialog → Modal → Slide-Over Drawer (`Sheet`) → Mobile Navigation Drawer → `NotificationBell` / Dropdown Menu**.
  - Closing an overlay via `Escape` or backdrop click **must restore focus** to the exact trigger element that opened it (store `triggerRef.current` before opening).
  - `Escape` must not close a blocking destructive dialog while an async mutation is in flight (`isSubmitting === true`).
- **`Tab` / `Shift+Tab` Focus Traps & React 18 `inert`:**
  - Active modals, confirmation dialogs, slide-over drawers, and the mobile navigation drawer (`< 1024px`) must set `role="dialog"` and `aria-modal="true"` (or `role="alertdialog"` for destructive confirmations).
  - Background siblings (`#app-shell` / `<main>`) must set React 18's `inert={open ? '' : undefined}` while a modal/drawer is open so `Tab` cycles strictly within the dialog's focusable elements and screen readers ignore background content.
  - On open, move initial focus to the dialog's primary heading (`tabIndex={-1}`), close button, or first safe input (for destructive `alertdialog`, focus the **Cancel** button by default, never the destructive action).
- **Route Navigation & Active State:**
  - Sidebar `NavLink` items expose `aria-current="page"` when active (`bg-[#8275FF]/15 text-[#F4F4F8] border-[#8275FF]/40`).
  - Navigating on mobile (`< 1024px`) closes the mobile drawer (`setMobileOpen(false)`) and resets scroll to top of `#main-content`.

---

## 2. Form Validation & Submission States

### 2.1 Field Labeling & Accessibility Bindings
- Every form control must have a visible `<label htmlFor={fieldId}>` paired with a matching `id={fieldId}`. Placeholder text (`placeholder:text-[#8E92A4]`, `>= 4.5:1` on `#0B0B10`/`#181821`) must never substitute for a label.
- Required fields indicate requirement visually (`*` in `text-rose-400` with `aria-hidden="true"`) and semantically (`required` or `aria-required="true"`).
- Helper/constraint text (e.g., `"PDF only, max 5 MB"`, `"CGPA on a 10.0 scale"`) is linked via `aria-describedby` (`text-xs text-[#8E92A4]`).

### 2.2 Plain JS / React Schema-Aligned Validation & Inline Errors
- **Implementation Policy:** Use plain JavaScript / React schema-aligned validation functions (matching backend contract rules without adding external schema libraries).
- **Timing:** Validate on **blur** (after first interaction) and on **submit**; clear a field's error immediately as the user types a valid value (`onChange` re-validation only for fields already in error state).
- **Invalid Field Contract:**
  - Set `aria-invalid="true"` on the offending input/select/textarea.
  - Render an inline error `<p id={`${fieldId}-error`} role="alert" className="mt-1 text-xs font-medium text-rose-400">` directly beneath the control.
  - Append `${fieldId}-error` to the control's `aria-describedby` (preserving any existing helper text ID, e.g., `aria-describedby="cgpa-help cgpa-error"`).
  - Apply `border-rose-500 focus-visible:ring-rose-500` to the invalid control; never rely on border color alone.
- **Submit-Time Focus:** If plain JS/React client validation fails on submit, prevent the API call and move focus to the **first invalid field** (or a top-level form error summary `role="alert"` if multiple fields fail).

### 2.3 In-Flight Submission & Server Error Handling
- **In-Flight State:**
  - Disable the submit button (`disabled={isSubmitting}` + `aria-busy={isSubmitting}` + `disabled:cursor-not-allowed disabled:opacity-50`), display a `lucide-react` `Loader2` spinner (`animate-spin`), and update button copy to an active verb (e.g., `"Saving…"`, `"Uploading…"`, `"Submitting…"`).
  - Prevent duplicate submissions on double-click or repeated `Enter` presses.
  - Keep form inputs read-only or disabled (`disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-[#181821]`) during in-flight mutation so edits aren't lost or desynced.
- **Server / API Validation Errors:**
  - Map structured 400/422 field errors back to their respective inputs (`aria-invalid="true"` + inline `rose-400` error) when field keys match; render form-wide errors (e.g., 401, 409, 500, or AI service rate-limit/unavailable) in an `ErrorBanner` (`role="alert"`) above the form actions.
  - AI-dependent forms/actions (e.g., Resume AI Extraction) must fail gracefully without blocking manual profile edits or non-AI submissions.

---

## 3. Table & Pagination Interactions

### 3.1 Pagination State & API Contract
- **Canonical Shape:** Align all paginated views (`StudentApplicationsPage`, `StudentJobsPage`, `RecruiterJobsPage`, `RecruiterApplicantsPage`, `AdminUsersPage`, `AdminJobsPage`) with the backend pagination envelope:
  ```json
  { "page": 1, "limit": 10, "total": 42, "totalPages": 5 }
  ```
- **KPI & Count Accuracy:** Dashboard KPI cards and list headers must read `pagination.total` rather than `data.length` of the current page slice.
- **URL / State Synchronization:**
  - Sync `page`, `limit`, active filters (`status`, `role`, `search`, `eligibleOnly`, `jobType`, `workMode`), and `sortBy`/`sortOrder` to URL query parameters (`useSearchParams`) where deep-linking or browser Back/Forward preservation is expected (Job Discovery, Applications, Applicant Review, Admin Users, Admin Jobs).
  - **Filter/Search Reset Rule:** Whenever a filter, search term, or `limit` changes, reset `page` to `1` before fetching to avoid empty out-of-range pages.
  - **Empty-Page Guard:** If a deletion or status change leaves the current `page > totalPages` (and `totalPages >= 1`), automatically step back to `totalPages`.

### 3.2 `DataTable.jsx` Controls & Sorting
- **Pagination Bar:**
  - Display `"Page {page} of {totalPages} ({total} total)"` using `font-mono tabular-nums text-[#8E92A4]` for numbers.
  - `Previous` button disabled when `page <= 1`; `Next` button disabled when `page >= totalPages`.
  - Keep `min-h-[36px]` / `h-9` touch targets on pagination buttons with `aria-label="Previous page"` and `aria-label="Next page"`.
- **Sortable Column Headers:**
  - Render a focusable `<button type="button">` inside `<th scope="col" aria-sort={...}>` with values `"ascending"`, `"descending"`, or `"none"`.
  - Clicking toggles `asc` → `desc` on the active column, or activates `asc` on a new column, resetting `page` to `1`.

### 3.3 Horizontal Scroll & Responsive Narrow Viewports
- Wrap `<table>` inside `<div className="overflow-x-auto">` (`DataTable.jsx` standard) with `min-w-full` so wide tables never cause page-level horizontal overflow (`document.documentElement.scrollWidth <= window.innerWidth`).
- Add subtle right-edge scroll affordance or sticky first/action columns where dense tables exceed `375px` width, or render compact stacked card summaries below `768px` (`md`) for high-density workflows (e.g., Student Job Discovery, My Applications).
- Loading state uses `LoadingSkeleton variant="table"` (preserving layout height to minimize CLS); empty state uses `EmptyState` with a `Clear filters` CTA (`bg-[#8275FF] text-[#0B0B10]`) when filters are active.

---

## 4. Destructive Action Confirmation Dialogs

All irreversible or high-impact mutations must require an explicit confirmation step using `role="alertdialog"` (`aria-modal="true"`, `aria-labelledby`, `aria-describedby`). **Browser-native `window.confirm()` is prohibited.**

### 4.1 Required Confirmation Matrix (WCAG AA `>= 4.5:1` Action Buttons)

| Action | Surface | Dialog Title | Consequence Copy (`aria-describedby`) | Confirm Button Label & Style |
|---|---|---|---|---|
| **Resume Delete** | `/student/resume` | `Delete resume?` | State filename; warn that AI extraction history for this file will be removed and if it is the primary resume, another must be selected before applying. | `Delete Resume` (`bg-rose-700 hover:bg-rose-600 text-white`) |
| **Application Withdraw** | `/student/applications` | `Withdraw application?` | State job title & company; warn that withdrawal is final and the recruiter will no longer review this application. | `Withdraw Application` (`bg-rose-700 hover:bg-rose-600 text-white`) |
| **User Suspend / Activate** | `/admin/users` | `Suspend account?` / `Activate account?` | State user name, email, and role. For Suspend: warn that active access is revoked immediately. For Activate: confirm access restoration. | `Suspend User` (`bg-rose-700 hover:bg-rose-600 text-white`) / `Activate User` (`bg-[#8275FF] hover:bg-[#9388FF] text-[#0B0B10]`) |
| **Job Flag / Remove** | `/admin/jobs` | `Flag job posting?` / `Remove job posting?` | State job title & company. For Flag: note posting is marked for review. For Remove: warn posting is hidden from students and applications are halted. | `Flag Job` (`bg-[#FF792F] hover:bg-[#FF8E4F] text-[#0B0B10]`) / `Remove Job` (`bg-rose-700 hover:bg-rose-600 text-white`) |

*(Note: Recruiter `Reject Candidate` in `/recruiter/applicants` also follows this `alertdialog` pattern with `bg-rose-700 hover:bg-rose-600 text-white` per `INFORMATION_ARCHITECTURE.md`.)*

### 4.2 Dialog Interaction Rules
- **Initial Focus:** Focus lands on the **Cancel** button (`border-[#292938] bg-[#292938] text-[#C5C7D0] hover:bg-[#343446]`) so accidental `Enter` presses do not trigger destruction.
- **In-Flight Lock:** While the confirmed API request is running, disable both **Cancel** and **Confirm**, show a `Loader2` spinner on the confirm button, and block `Escape`/backdrop dismissal until the request settles.
- **Failure Handling:** On API error, keep the dialog open (or close and surface an inline `ErrorBanner` if context is preserved) with a clear `role="alert"` message so the user can retry or cancel.

---

## 5. Toast/Banner Feedback, `NotificationBell` Responsiveness & Reduced Motion

### 5.1 Toast & Banner Feedback
- **Inline Banners (`ErrorBanner.jsx` / Status Callout):**
  - Use `role="alert"` (`aria-live="assertive"`) for blocking errors (`border-rose-800/70 bg-rose-950/60 text-rose-300`), failed mutations, session-expiry notices, and unverified-recruiter warnings (`isVerified === false` using `border-[#FF792F]/40 bg-[#FF792F]/15 text-[#FF792F]`).
  - Use `role="status"` (`aria-live="polite"`) for non-blocking confirmations (e.g., `"Profile saved"`, `"Resume uploaded"`, `"Application withdrawn"`).
- **Transient Toasts (`Toast.jsx`):**
  - Position bottom-right on `>= 640px` (`bottom-4 right-4`) and full-width inset on `< 640px` (`inset-x-4 bottom-4`), `z-50`.
  - Auto-dismiss success toasts after `4000ms`–`5000ms` (pause timer on hover/focus); **never auto-dismiss** error toasts (`role="alert"`), and always provide a keyboard-accessible close button (`aria-label="Dismiss notification"`).
- **Semantic Pairing:** Never convey status by color alone—pair `emerald-400` / `#FF792F` / `rose-400` with a `lucide-react` icon (`CheckCircle2`, `AlertTriangle`, `AlertCircle`) and explicit text.

### 5.2 `NotificationBell` Popover Responsiveness (`<360px` Safe)
- **Current Risk:** A fixed `w-80` (`320px`) `right-0` popover on a `320px`–`359px` viewport can overflow the left edge when the bell trigger sits inside a padded header with sibling controls.
- **Required Responsive Behavior:**
  - Clamp popover width to the viewport: `w-[min(20rem,calc(100vw-2rem))]` (or `max-w-[calc(100vw-2rem)]`).
  - On `< 640px` (`max-sm:` / mobile), anchor the popover cleanly within the viewport (`fixed inset-x-4 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80`) so it is guaranteed `>= 16px` inset from both screen edges even at `320px`.
  - Fetch with `notificationApi.list({ page: 1, limit: 20 })` and constrain list height (`max-h-[min(20rem,calc(100vh-8rem))] overflow-y-auto`) so items remain scrollable on short mobile screens.
  - Keep `aria-expanded={open}`, `aria-haspopup="true"`, `Escape` to close, outside-click dismissal, and focus return to the bell button.

### 5.3 `prefers-reduced-motion` Guidelines
- **Global Baseline (`frontend/src/index.css`):** Preserve the existing `@media (prefers-reduced-motion: reduce)` rule forcing `animation-duration: 0.01ms !important`, `animation-iteration-count: 1 !important`, `transition-duration: 0.01ms !important`, and `scroll-behavior: auto !important`.
- **Component Rules:**
  - Use Tailwind's `motion-reduce:transition-none` and `motion-reduce:animate-none` on any decorative pulse/skeleton shimmer or slide-over drawer transform.
  - Loading indicators (`Loader2`) should remain visible as static icons or text (`"Loading…"`) when `animate-spin` is suppressed by reduced motion, ensuring in-flight state remains unmistakable.
  - Drawers and modals must appear/disappear instantaneously without blocking focus transfer on animations.
