# CareerBridge AI — Component Catalog & Implementation Standards

**Task ID:** CN-01 (supersedes `P3-S2-01`)  
**Status:** Frozen for Phase 3 Frontend Implementation  
**Owner:** ARTISAN  
**Iconography Rule:** Use `lucide-react` SVGs exclusively. Never use emojis as UI icons.

---

## Component Index

| Component | Path | Status | Primary Role |
|---|---|---|---|
| `AppLayout` | `frontend/src/components/AppLayout.jsx` | Existing (Enhance) | Carbon Noir sidebar + sticky topbar + skip link |
| `PageHeader` | `frontend/src/components/PageHeader.jsx` | New | Standardized `<h1>` title, subtitle, and action slot |
| `KpiCard` | `frontend/src/components/KpiCard.jsx` | New | Tabular-numeral metric tile with icon & optional link |
| `DataTable` | `frontend/src/components/DataTable.jsx` | Existing (Maintain) | Accessible sortable, paginated table with loading/empty states |
| `FilterToolbar` | `frontend/src/components/FilterToolbar.jsx` | New | Unified search, `<select>`, toggle, and `Clear` bar |
| `StatusBadge` | `frontend/src/components/StatusBadge.jsx` | Existing (Maintain) | Semantic pill with dot/icon + label |
| `ConfirmationDialog` | `frontend/src/components/ConfirmationDialog.jsx` | New | Accessible `alertdialog` for destructive/irreversible actions |
| `Modal` | `frontend/src/components/Modal.jsx` | New | General-purpose accessible `dialog` for forms/previews |
| `SlideOverDrawer` | `frontend/src/components/SlideOverDrawer.jsx` | New | Right-hand inspection sheet without losing list context |
| `FormField` | `frontend/src/components/FormField.jsx` | New | Label + input/select/textarea + hint + error binding |
| `EmptyState` | `frontend/src/components/EmptyState.jsx` | Existing (Maintain) | Dashed empty container with icon, copy, and optional CTA |
| `LoadingSkeleton` | `frontend/src/components/LoadingSkeleton.jsx` | Existing (Maintain) | Motion-safe pulse placeholders (`page`, `card`, `table`, `line`) |
| `ErrorBanner` | `frontend/src/components/ErrorBanner.jsx` | Existing (Maintain) | `role="alert"` error & warning banner with retry/dismiss |
| `Toast` | `frontend/src/components/Toast.jsx` | New | Transient async feedback (`role="status"` / `role="alert"`) |
| `NotificationBell` | `frontend/src/components/NotificationBell.jsx` | Existing (Enhance) | Viewport-clamped notification popover with unread badge |

---

## 1. `AppLayout`
- **File:** `frontend/src/components/AppLayout.jsx`
- **Props:** `{ title?: string }` (renders `<Outlet />` inside `<main id="main-content">`).
- **Visual Spec:**
  - Shell canvas: `bg-[#0B0B10] text-[#C5C7D0]`.
  - Persistent `w-64` (`256px`) desktop sidebar (`hidden lg:flex`) with `bg-[#181821] border-r border-[#292938]`, brand header (`h-16`), role context pill, grouped `<nav aria-label="Primary navigation">`, and user footer (`fullName`, `email`, `Sign Out`).
  - Active `NavLink`: `bg-[#8275FF]/15 text-[#F4F4F8] border border-[#8275FF]/40` with `#8275FF` leading indicator.
  - Sticky `h-16` topbar (`bg-[#181821] border-b border-[#292938]`) with dynamic **Breadcrumbs** (mapped from `location.pathname` per `INFORMATION_ARCHITECTURE.md`), role-contextual **Primary Quick Action** button (`bg-[#8275FF] text-[#0B0B10] hover:bg-[#9388FF]`), `NotificationBell`, and Role `StatusBadge`.
  - Mobile/tablet (`< 1024px`) hamburger button (`w-9 h-9 text-[#C5C7D0] hover:bg-[#292938]`) opening a slide-over navigation drawer.
  - Content container: `mx-auto max-w-7xl` inside `<main id="main-content" className="flex-1 bg-[#0B0B10] p-4 sm:p-6 lg:p-8">` with `inert={mobileOpen ? '' : undefined}`.
- **Accessibility:**
  - `.skip-link` (`<a href="#main-content" className="skip-link">Skip to main content</a>`) as first focusable element (`bg-[#8275FF] text-[#0B0B10]`).
  - Mobile drawer uses `role="dialog"`, `aria-modal="true"`, `Escape` and backdrop click to close, and returns focus to the menu button on close.

---

## 2. `PageHeader`
- **File:** `frontend/src/components/PageHeader.jsx`
- **Props:**
  - `title: string` (required) — rendered as `<h1>`.
  - `subtitle?: string` — concise 1-line description (`text-sm text-[#8E92A4]`).
  - `actions?: ReactNode` — right-aligned primary/secondary action buttons.
  - `badge?: ReactNode` — optional inline `StatusBadge` next to the title.
- **Visual Spec:**
  - `flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between`
  - Title: `text-2xl font-bold tracking-tight text-[#F4F4F8]`
  - Actions container: `flex flex-wrap items-center gap-2.5 shrink-0`
- **Accessibility:** Enforces a single `<h1>` per page inside `#main-content`.

---

## 3. `KpiCard`
- **File:** `frontend/src/components/KpiCard.jsx`
- **Props:**
  - `label: string` (required) — uppercase metric label.
  - `value: string | number` (required) — authoritative metric (must come from `pagination.total` or overview API, never a truncated slice or fake metric).
  - `hint?: string` — secondary context (e.g., `"Across 4 active jobs"`).
  - `icon?: ReactNode` — `lucide-react` icon (`h-4 w-4 text-[#8E92A4]`).
  - `to?: string` — optional React Router link making the card/footer navigable.
  - `tone?: 'neutral' | 'primary' | 'success' | 'warning'` (default `'neutral'`; `'warning'` uses `#FF792F` border/icon accent).
- **Visual Spec:**
  - `rounded-lg border border-[#292938] bg-[#181821] p-5`
  - Label: `text-xs font-medium uppercase tracking-wider text-[#8E92A4]`
  - Value: `mt-2 font-mono text-2xl font-semibold tabular-nums text-[#F4F4F8]`
  - Hint: `mt-1 text-xs text-[#C5C7D0]`
- **Accessibility:** If `to` is provided, use `<Link>` with `focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]`; mark decorative icon `aria-hidden="true"`.

---

## 4. `DataTable`
- **File:** `frontend/src/components/DataTable.jsx` (existing)
- **Props:**
  - `columns: Array<{ key, header, sortable?, headerClassName?, cellClassName?, render? }>`
  - `data: Array<any>`
  - `keyExtractor?: (row, index) => string`
  - `isLoading?: boolean`
  - `emptyState?: ReactNode`, `emptyTitle?: string`, `emptyDescription?: string`
  - `sortBy?: string`, `sortOrder?: 'asc' | 'desc'`, `onSort?: (key) => void`
  - `pagination?: { page, limit, total, totalPages, onPageChange }`
  - `onRowClick?: (row) => void`
- **Visual Spec:**
  - Wrapper: `overflow-hidden rounded-lg border border-[#292938] bg-[#181821]` with inner `overflow-x-auto`.
  - `<thead>`: `bg-[#1E1E2A] border-b border-[#292938]`, headers `text-xs font-medium uppercase tracking-wider text-[#8E92A4]`.
  - Rows: `divide-y divide-[#292938] text-sm text-[#C5C7D0]`, interactive row hover `hover:bg-[#292938]/60`.
  - Pagination footer displays `Showing X–Y of Z` in `font-mono tabular-nums text-[#8E92A4]` with `h-9` Previous/Next controls (`border border-[#292938] bg-[#0B0B10] text-[#C5C7D0] hover:bg-[#292938] disabled:opacity-50`).
- **Accessibility:**
  - `<th scope="col" aria-sort="ascending | descending | none">`.
  - Sortable headers render `<button type="button">` with `focus-visible:ring-2 focus-visible:ring-[#8275FF]`.
  - When `isLoading`, renders `LoadingSkeleton variant="table"`.

---

## 5. `FilterToolbar`
- **File:** `frontend/src/components/FilterToolbar.jsx`
- **Props:**
  - `search?: { value: string, onChange: (val) => void, placeholder?: string, label?: string }`
  - `filters?: Array<{ key, label, value, onChange, options: Array<{ value, label }> }>`
  - `toggles?: Array<{ key, label, checked, onChange }>`
  - `onClear?: () => void`
  - `hasActiveFilters?: boolean`
  - `actions?: ReactNode`
- **Visual Spec:**
  - Container: `flex flex-col gap-3 rounded-lg border border-[#292938] bg-[#181821] p-4 md:flex-row md:items-center md:justify-between`
  - Search input: `h-10 w-full rounded-md border border-[#292938] bg-[#0B0B10] pl-9 pr-3 text-sm text-[#C5C7D0] placeholder:text-[#8E92A4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-[#181821]` with `Search` icon (`h-4 w-4 text-[#8E92A4]`).
  - Select controls: `h-10 rounded-md border border-[#292938] bg-[#0B0B10] px-3 text-sm text-[#C5C7D0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] disabled:cursor-not-allowed disabled:opacity-50`.
  - `Clear` button rendered only when `hasActiveFilters` is `true` (`text-[#C5C7D0] hover:bg-[#292938]`).
- **Accessibility:** Search input must have an associated `<label className="sr-only">` or visible label; `<select>` elements require `aria-label` or `<label>`.

---

## 6. `StatusBadge`
- **File:** `frontend/src/components/StatusBadge.jsx` (existing)
- **Props:**
  - `status?: string` (auto-mapped via `getStatusMeta(status)`)
  - `label?: string`
  - `variant?: 'success' | 'warning' | 'danger' | 'info' | 'neutral'`
  - `icon?: ReactNode`
  - `size?: 'sm' | 'md'` (default `'sm'`)
  - `className?: string`
- **Visual Spec:**
  - Pill (`rounded-full border font-medium whitespace-nowrap inline-flex items-center gap-1.5`).
  - Semantic variants use AA-compliant dark-mode pairs (`emerald-400` on `emerald-950/60`, `#FF792F` on `#FF792F]/15`, `rose-400` on `rose-950/60`, `sky-400` on `sky-950/60`, `#C5C7D0` on `#292938`).
  - Always displays a `1.5` dot (`aria-hidden="true"`) or `icon` alongside explicit text—never color alone.

---

## 7. `ConfirmationDialog`
- **File:** `frontend/src/components/ConfirmationDialog.jsx`
- **Props:**
  - `open: boolean`
  - `title: string`
  - `description: string`
  - `confirmLabel?: string` (default `'Confirm'`)
  - `cancelLabel?: string` (default `'Cancel'`)
  - `variant?: 'danger' | 'warning' | 'primary'` (default `'danger'`)
  - `isLoading?: boolean`
  - `onConfirm: () => void | Promise<void>`
  - `onCancel: () => void`
- **Visual Spec:**
  - Backdrop: `fixed inset-0 z-50 flex items-center justify-center bg-[#0B0B10]/80 p-4`
  - Panel: `w-full max-w-md rounded-lg border border-[#292938] bg-[#181821] p-6 shadow-2xl shadow-black/60`
  - Cancel button: `h-10 px-4 rounded-md border border-[#292938] bg-[#292938] text-sm font-medium text-[#C5C7D0] hover:bg-[#343446]`
  - Confirm buttons (all WCAG AA `>= 4.5:1`):
    - `danger`: `bg-rose-700 text-white hover:bg-rose-600`
    - `warning`: `bg-[#FF792F] text-[#0B0B10] hover:bg-[#FF8E4F]` (`7.8:1`)
    - `primary`: `bg-[#8275FF] text-[#0B0B10] hover:bg-[#9388FF]` (`5.4:1`)
- **Accessibility:**
  - `role="alertdialog"`, `aria-modal="true"`, `aria-labelledby`, `aria-describedby`.
  - Background siblings receive `inert={open ? '' : undefined}`.
  - Initial focus lands on **Cancel**; `Escape` closes dialog (disabled while `isLoading` is `true`); returns focus to trigger on close.
  - Required for: Delete Resume, Withdraw Application, Suspend/Activate User, Remove/Flag Job, Reject Candidate.

---

## 8. `Modal`
- **File:** `frontend/src/components/Modal.jsx`
- **Props:**
  - `open: boolean`
  - `title: string`
  - `subtitle?: string`
  - `size?: 'sm' | 'md' | 'lg'` (`max-w-md` | `max-w-lg` | `max-w-2xl`, default `'md'`)
  - `footer?: ReactNode`
  - `onClose: () => void`
  - `children: ReactNode`
- **Visual Spec:**
  - Backdrop: `fixed inset-0 z-50 flex items-center justify-center bg-[#0B0B10]/80 p-4`
  - Panel: `w-full ${sizeClass} rounded-lg border border-[#292938] bg-[#181821] shadow-2xl shadow-black/60`
  - Header (`border-b border-[#292938] px-6 py-4`) with title (`text-base font-semibold text-[#F4F4F8]`) and close `X` button (`h-9 w-9 text-[#8E92A4] hover:bg-[#292938] hover:text-[#F4F4F8]`).
  - Body (`p-6 text-sm text-[#C5C7D0] max-h-[calc(100vh-12rem)] overflow-y-auto`); optional footer (`border-t border-[#292938] px-6 py-4`).
- **Accessibility:**
  - `role="dialog"`, `aria-modal="true"`, `aria-labelledby`.
  - Background siblings receive `inert={open ? '' : undefined}`.
  - `Escape` and backdrop click close the modal (unless submitting); traps `Tab`/`Shift+Tab` inside and restores focus to the invoking trigger on close.

---

## 9. `SlideOverDrawer`
- **File:** `frontend/src/components/SlideOverDrawer.jsx`
- **Props:**
  - `open: boolean`
  - `title: string`
  - `subtitle?: string`
  - `onClose: () => void`
  - `width?: 'md' | 'lg'` (`max-w-md` | `max-w-xl`, default `'lg'`)
  - `footer?: ReactNode`
  - `children: ReactNode`
- **Visual Spec:**
  - Backdrop: `fixed inset-0 z-50 flex justify-end bg-[#0B0B10]/80`
  - Panel: `flex h-full w-full ${widthClass} flex-col border-l border-[#292938] bg-[#181821] shadow-2xl shadow-black/60`
  - Sticky header (`border-b border-[#292938] px-6 py-4`) with close `X` button (`h-9 w-9 text-[#8E92A4] hover:bg-[#292938] hover:text-[#F4F4F8]`); scrollable body (`flex-1 overflow-y-auto p-6`); optional sticky footer (`border-t border-[#292938] px-6 py-4`).
- **Accessibility:**
  - `role="dialog"`, `aria-modal="true"`, `aria-labelledby`.
  - Background siblings receive `inert={open ? '' : undefined}`.
  - `Escape` and backdrop click close the drawer; restores focus to the invoking trigger on close.
  - Used for: Skill-Gap Analysis (`StudentJobsPage`), Candidate Detail (`RecruiterApplicantsPage`), Job Moderation Preview (`AdminJobsPage`).

---

## 10. `FormField`
- **File:** `frontend/src/components/FormField.jsx`
- **Props:**
  - `id: string` (required)
  - `label: string` (required)
  - `required?: boolean`
  - `hint?: string`
  - `error?: string`
  - `children: ReactNode | ((a11yProps: { id, 'aria-invalid', 'aria-describedby' }) => ReactNode)`
- **Visual Spec:**
  - Wrapper: `space-y-1.5`
  - Label: `block text-sm font-medium text-[#C5C7D0]` (with `<span className="text-rose-400" aria-hidden="true"> *</span>` if `required`).
  - Standard input classes: `h-10 w-full rounded-md border border-[#292938] bg-[#0B0B10] px-3 text-sm text-[#C5C7D0] placeholder:text-[#8E92A4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:border-[#8275FF] disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-[#181821]` (switches to `border-rose-500 focus-visible:ring-rose-500` when `error` is present).
  - Error text: `text-xs font-medium text-rose-400` (`id={`${id}-error`}`, `role="alert"`).
  - Hint text: `text-xs text-[#8E92A4]` (`id={`${id}-hint`}`).
- **Accessibility:** Automatically links `htmlFor={id}`, `aria-invalid={Boolean(error)}`, and `aria-describedby` (referencing error and/or hint IDs).

---

## 11. `EmptyState`
- **File:** `frontend/src/components/EmptyState.jsx` (existing)
- **Props:** `{ icon?: ReactNode, title: string, description?: string, action?: { label: string, to?: string, onClick?: () => void } }`
- **Visual Spec:** `rounded-lg border border-dashed border-[#3A3A4E] bg-[#181821] px-6 py-12 text-center`, `h-11 w-11 rounded-full bg-[#292938] text-[#8E92A4]` icon well, `bg-[#8275FF] text-[#0B0B10] hover:bg-[#9388FF]` CTA button/link.

---

## 12. `LoadingSkeleton`
- **File:** `frontend/src/components/LoadingSkeleton.jsx` (existing)
- **Props:** `{ variant?: 'page' | 'card' | 'table' | 'line', rows?: number, className?: string }`
- **Visual Spec:** `bg-[#292938] motion-safe:animate-pulse rounded-md` blocks matching layout geometry.
- **Accessibility:** Exposes `aria-busy="true"` and `aria-label="Loading content"`.

---

## 13. `ErrorBanner`
- **File:** `frontend/src/components/ErrorBanner.jsx` (existing)
- **Props:** `{ title?: string, message?: string, details?: Array<string | { message }>, variant?: 'error' | 'warning', onRetry?: () => void, onDismiss?: () => void, className?: string }`
- **Visual Spec:**
  - `error`: `border-rose-800/70 bg-rose-950/60 text-rose-300` with `AlertCircle` (`text-rose-400`).
  - `warning`: `border-[#FF792F]/40 bg-[#FF792F]/15 text-[#FF792F]` with `AlertTriangle`.
- **Accessibility:** Uses `role="alert"`; dismiss button has `aria-label="Dismiss notice"`.

---

## 14. `Toast`
- **File:** `frontend/src/components/Toast.jsx`
- **Props:**
  - `id: string`
  - `variant: 'success' | 'error' | 'warning' | 'info'`
  - `title: string`
  - `description?: string`
  - `onDismiss: (id: string) => void`
- **Visual Spec:**
  - Container: `fixed bottom-4 right-4 z-50 max-sm:inset-x-4 max-sm:right-auto` (stack with `gap-2`).
  - Card: `rounded-lg border border-[#292938] bg-[#181821] p-4 shadow-lg shadow-black/40 flex items-start gap-3`.
  - Icon accents: `success` (`text-emerald-400`), `error` (`text-rose-400`), `warning` (`text-[#FF792F]`), `info` (`text-[#8275FF]`).
- **Accessibility:**
  - `role="alert"` (`aria-live="assertive"`) for `error` (never auto-dismisses); `role="status"` (`aria-live="polite"`) for `success` / `info` (auto-dismisses after `4000ms–5000ms`, paused on hover/focus).
  - Keyboard-accessible close button with `aria-label="Dismiss notification"`.

---

## 15. `NotificationBell`
- **File:** `frontend/src/components/NotificationBell.jsx` (existing, enhance viewport clamping)
- **Props:** None (self-contained using `notificationApi.list({ page: 1, limit: 20 })`, `markRead`, `markAllRead`).
- **Visual Spec:**
  - Trigger button: `relative rounded-md p-2 text-[#C5C7D0] hover:bg-[#292938] hover:text-[#F4F4F8]`, unread dot/count badge in `bg-[#FF792F] text-[#0B0B10] font-mono font-semibold tabular-nums` (`7.8:1` contrast).
  - Popover (`<360px` safe): `fixed inset-x-4 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80 rounded-lg border border-[#292938] bg-[#181821] shadow-lg shadow-black/40 z-40`.
  - List container: `max-h-[min(20rem,calc(100vh-8rem))] overflow-y-auto divide-y divide-[#292938]`.
- **Accessibility:** `aria-label="Notifications, N unread"`, `aria-expanded={open}`, `aria-haspopup="true"`, `Escape` and outside click close popover and return focus to trigger.
