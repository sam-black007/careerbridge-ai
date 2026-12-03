# CareerBridge AI — Design System Specification

**Task ID:** CN-01 (supersedes `P3-S2-01`)  
**Status:** Frozen for Phase 3 Frontend Implementation  
**Owner:** ARTISAN  
**Aesthetic Direction:** Carbon Noir — Editorial, Data-Dense, Asymmetric Enterprise Dark UI with Restrained `1px` `#292938` Borders

---

## 1. Design Principles & Stack Alignment

1. **Data Clarity Over Decoration:** Crisp `1px` hairline `#292938` (Slate) borders on `#0B0B10` (Carbon Black) canvas and `#181821` (Graphite) elevated surfaces, with structured 12-column asymmetric responsive grids.
2. **Deterministic Eligibility vs. AI Score Hierarchy:** Hard eligibility gates (`Eligible` / `Ineligible`) are always visually primary; AI match scores (`%`) and skill overlap are secondary, tabular, and accompanied by plain-English rationale.
3. **Zero New Runtime Dependencies:** Built on Tailwind CSS `^3.4.17`, `lucide-react` `^0.469.0` (SVGs only—no emojis as UI icons), and CSS custom properties in `frontend/src/index.css`.
4. **Prohibited Patterns:** No lavender/pastel purple, no excessive neon, no random gradients, no excessive glassmorphism, no excessive rounded cards (`rounded-md` / `rounded-lg` only), no generic AI templates, and no fake metrics.

---

## 2. Color Tokens & WCAG AA Contrast (Carbon Noir)

All foreground/background pairs meet WCAG 2.2 AA contrast (`>= 4.5:1` for normal text, `>= 3:1` for large text, icons, and UI borders/focus rings).

### 2.1 Surface & Neutral Palette

| Token | CSS Variable | Hex | Tailwind Class | Usage |
|---|---|---|---|---|
| **Carbon Black (Canvas)** | `--cb-bg-canvas` | `#0B0B10` | `bg-[#0B0B10]` | App viewport & auth page background |
| **Graphite (Elevated Surface)** | `--cb-bg-surface` | `#181821` | `bg-[#181821]` | Cards, tables, sidebar, topbar, modals, drawers |
| **Slate (Hover / Input Well)** | `--cb-bg-slate` | `#292938` | `bg-[#292938]` | Input wells, subtle hover surfaces, table headers, icon wells |
| **Table Header Surface** | `--cb-bg-table-head` | `#1E1E2A` | `bg-[#1E1E2A]` | `<thead>` background (distinct from `#181821` rows) |
| **Border Hairline (Slate)** | `--cb-border` | `#292938` | `border-[#292938]` | `1px` card borders, dividers, table row hairlines |
| **Border Strong / Input** | `--cb-border-strong` | `#3A3A4E` | `border-[#3A3A4E]` | Focused/active input borders, dashed empty-state frames |
| **Text Heading** | `--cb-text-heading` | `#F4F4F8` | `text-[#F4F4F8]` | `<h1>`–`<h3>` headings, KPI values (`> 16:1` on `#0B0B10` & `#181821`) |
| **Text Primary (Silver)** | `--cb-text-primary` | `#C5C7D0` | `text-[#C5C7D0]` | Primary & supporting body copy (`11.5:1` on `#0B0B10`) |
| **Text Muted / Placeholder** | `--cb-text-muted` | `#8E92A4` | `text-[#8E92A4]` | Subtitles, metadata, timestamps, `placeholder:text-[#8E92A4]` (`>= 4.5:1` on `#0B0B10` & `#181821`) |

### 2.2 Brand, Accent & Interactive Palette

| Token | CSS Variable | Hex | Tailwind Class | Usage |
|---|---|---|---|---|
| **Violet Blue (Primary Accent)** | `--cb-primary` | `#8275FF` | `bg-[#8275FF]` / `text-[#8275FF]` | Primary CTAs, active indicators, `.skip-link` (**paired with `text-[#0B0B10]` for `5.4:1` AA contrast**) |
| **Violet Blue Hover** | `--cb-primary-hover` | `#9388FF` | `hover:bg-[#9388FF]` | Hover state for primary buttons (paired with `text-[#0B0B10]`) |
| **Primary Active Tint** | `--cb-primary-tint` | `rgba(130, 117, 255, 0.14)` | `bg-[#8275FF]/15` | Active nav item background, subtle readiness highlight |
| **Primary Tint Border** | `--cb-primary-tint-border` | `rgba(130, 117, 255, 0.40)` | `border-[#8275FF]/40` | Active nav & selected state border |
| **Neon Orange (Highlight)** | `--cb-highlight` | `#FF792F` | `bg-[#FF792F]` / `text-[#FF792F]` | Strictly for high-priority warnings, eligibility/skill-gap alerts, active indicators (**paired with `text-[#0B0B10]` for `7.8:1` contrast**) |
| **Focus Ring** | `--cb-focus-ring` | `#8275FF` | `ring-[#8275FF]` | `focus-visible` keyboard outline (`ring-offset-2 ring-offset-[#0B0B10]`) |

### 2.3 Semantic Status Palette

> **Rule:** Never convey status by color alone. Always pair semantic colors with an explicit text label and a `lucide-react` icon or dot indicator. Danger/error tokens are unified on `rose-*`.

| Semantic Role | Text Class | Background Class | Border Class | Solid Action Button (`>= 4.5:1`) | Usage |
|---|---|---|---|---|---|
| **Success** | `text-emerald-400` | `bg-emerald-950/60` | `border-emerald-800/70` | `bg-emerald-700 text-white hover:bg-emerald-600` | `Eligible`, `Approved`, `Offered`, `Verified`, `Active` |
| **Warning / Alert** | `text-[#FF792F]` | `bg-[#FF792F]/15` | `border-[#FF792F]/40` | `bg-[#FF792F] text-[#0B0B10] hover:bg-[#FF8E4F]` (`7.8:1`) | `Pending Review`, `Paused`, `AI Degraded`, skill-gap alerts, `Flag Job` |
| **Danger / Error** | `text-rose-400` / `text-rose-500` | `bg-rose-950/60` | `border-rose-800/70` | `bg-rose-700 text-white hover:bg-rose-600` (`> 5.5:1`) | `Ineligible`, `Rejected`, `Flagged`, `Removed`, `Suspended`, validation errors |
| **Info** | `text-sky-400` | `bg-sky-950/60` | `border-sky-800/70` | `bg-[#8275FF] text-[#0B0B10] hover:bg-[#9388FF]` (`5.4:1`) | `Shortlisted`, `Interview`, `Open` |
| **Neutral** | `text-[#C5C7D0]` | `bg-[#292938]` | `border-[#3A3A4E]` | `bg-[#292938] text-[#C5C7D0] hover:bg-[#343446]` | `Draft`, `Closed`, `Withdrawn`, `Applied`, default |

---

## 3. Typography System

Configured in `frontend/tailwind.config.js` and `frontend/src/index.css`:

- **Sans (`font-sans`):** `'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`
- **Mono (`font-mono`):** `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace`
- **Numeric Alignment:** Apply `tabular-nums` (`font-variant-numeric: tabular-nums`) to **all** KPI values, AI match percentages, CGPA figures, counts, pagination indices, and dates in tables.

| Role | Family | Size / Line-Height | Weight | Tracking | Tailwind Classes |
|---|---|---|---|---|---|
| **Page Title (`h1`)** | `Inter` | `1.5rem` (`24px`) / `2rem` | `700` | `-0.02em` | `text-2xl font-bold tracking-tight text-[#F4F4F8]` |
| **Section Heading (`h2`)** | `Inter` | `1.125rem` (`18px`) / `1.75rem` | `600` | `-0.01em` | `text-lg font-semibold text-[#F4F4F8]` |
| **Card / Drawer Title (`h3`)** | `Inter` | `1rem` (`16px`) / `1.5rem` | `600` | `normal` | `text-base font-semibold text-[#F4F4F8]` |
| **Body (Silver)** | `Inter` | `0.875rem` (`14px`) / `1.5` | `400` | `normal` | `text-sm text-[#C5C7D0]` |
| **Label / Control** | `Inter` | `0.875rem` (`14px`) / `1.25rem` | `500` | `normal` | `text-sm font-medium text-[#C5C7D0]` |
| **Metadata / Table Header** | `Inter` | `0.75rem` (`12px`) / `1rem` | `500` | `0.05em` (caps) | `text-xs font-medium uppercase tracking-wider text-[#8E92A4]` |
| **KPI Metric** | `JetBrains Mono` | `1.5rem` (`24px`) / `2rem` | `600` | `normal` | `font-mono text-2xl font-semibold tabular-nums text-[#F4F4F8]` |
| **Inline Score / ID / CGPA** | `JetBrains Mono` | `0.875rem` (`14px`) / `1.25rem` | `600` | `normal` | `font-mono text-sm font-semibold tabular-nums` |

---

## 4. Spacing, Layout Grid, Radii & Elevation

### 4.1 Spacing Scale (4px Base Unit)
- **Tight / Inline:** `gap-1.5` (`6px`), `gap-2` (`8px`), `gap-3` (`12px`)
- **Component Internal Padding:**
  - Compact controls / badges: `px-2.5 py-0.5` or `px-3 py-1.5`
  - Standard buttons / inputs: `h-10 px-3.5` (`40px` minimum touch/click height for primary interactive controls)
  - Cards & KPI tiles: `p-5` (`20px`)
  - Modals, drawers & page sections: `p-6` (`24px`)
- **Section Rhythm:** `space-y-6` (`24px`) between major vertical page sections; `gap-4` (`16px`) between grid cards.

### 4.2 Container & Grid (Asymmetric & Data-Dense)
- **Authenticated Container:** `mx-auto max-w-7xl` inside `<main id="main-content" className="flex-1 bg-[#0B0B10] p-4 sm:p-6 lg:p-8">`
- **Fixed Shell Dimensions:**
  - Desktop Sidebar: `w-64` (`256px`)
  - Sticky Topbar: `h-16` (`64px`)
- **Asymmetric Editorial Splits:** Use full `max-w-7xl` with a 12-column split (`lg:grid-cols-12`, e.g., `lg:col-span-8` primary data/form + `lg:col-span-4` sticky summary/eligibility rail) rather than centered narrow shells.

### 4.3 Border Radii (Crisp Enterprise Geometry)
- **Inputs, Buttons, Nav Items:** `rounded-md` (`6px`)
- **Cards, Tables, Banners, Modals, Drawers, Toasts:** `rounded-lg` (`8px`) — never use `rounded-2xl`/`rounded-3xl` on cards.
- **Status Badges, Pills, Avatars:** `rounded-full` (`9999px`)

### 4.4 Borders & Elevation
- **Default Surface Elevation:** Flat `1px` Slate border (`border border-[#292938] bg-[#181821]`), `shadow-none` on resting cards.
- **Popovers (`NotificationBell`) & Toasts:** `border border-[#292938] bg-[#181821] shadow-lg shadow-black/40`
- **Modals & Slide-Over Drawers:** `border border-[#292938] bg-[#181821] shadow-2xl shadow-black/60` over `bg-[#0B0B10]/80` backdrop.

---

## 5. Input & Control States

- **Standard Input / Select / Textarea:**
  - Base: `h-10 w-full rounded-md border border-[#292938] bg-[#0B0B10] px-3 text-sm text-[#C5C7D0] placeholder:text-[#8E92A4]`
  - Focus: `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:border-[#8275FF]`
  - Invalid: `border-rose-500 focus-visible:ring-rose-500`
  - Disabled: `disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-[#181821]`

---

## 6. Responsive Breakpoints

Aligned with Tailwind CSS defaults and verified viewport targets:

| Breakpoint | Min Width | Target Devices | Layout Behavior |
|---|---|---|---|
| **Base (`< 640px`)** | `0px` (`375px` test) | Mobile | Single-column stack (`grid-cols-1`), slide-over nav drawer, `overflow-x-auto` tables or stacked cards, viewport-clamped popovers (`fixed inset-x-4 top-16`). |
| **`sm`** | `640px` | Large Mobile | 2-column KPI grids (`sm:grid-cols-2`), horizontal inline action groups (`sm:flex-row`). |
| **`md`** | `768px` | Tablet | 2-column form/card layouts (`md:grid-cols-2`), full filter toolbar row. |
| **`lg`** | `1024px` | Laptop / Small Desktop | Persistent `256px` left sidebar visible (`lg:flex`), 4–5 column KPI grids (`lg:grid-cols-4` / `lg:grid-cols-5`), 12-column asymmetric split views (`lg:grid-cols-12`). |
| **`xl`** | `1280px` (`1440px` test) | Desktop | Full `max-w-7xl` (`1280px`) data-dense canvas with balanced horizontal breathing room. |

---

## 7. Accessibility (WCAG 2.2 AA) Standards

1. **Keyboard Navigation & Focus:**
   - Every interactive element must expose `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]`.
   - `.skip-link` must remain the first focusable element inside `AppLayout` and jump to `#main-content`.
   - Modals and slide-over drawers must support `Escape` to close, backdrop click to dismiss (unless submitting), `inert={open ? '' : undefined}` on background siblings, and return focus to the invoking trigger on close.
2. **Landmarks & Semantics:**
   - Single `<h1>` per page (in `PageHeader`), hierarchical `<h2>` / `<h3>` without skipped levels.
   - `<header>`, `<nav aria-label="Primary navigation">`, `<main id="main-content">` landmarks preserved.
   - Sortable table headers use `<button>` inside `<th scope="col" aria-sort="...">`.
3. **Forms & Live Regions:**
   - Every input has an explicit `<label htmlFor="...">`.
   - Validation errors bind via `aria-describedby` and `aria-invalid="true"`.
   - Async errors use `role="alert"`; non-destructive status confirmations (e.g., profile saved) use `role="status"` (`aria-live="polite"`).
   - Loading skeletons expose `aria-busy="true"` and `aria-label="Loading content"`.

---

## 8. Motion & Reduced-Motion Guidelines

- **Standard Transitions:** `transition-colors duration-150` (`150ms`) for buttons, nav links, and borders; `duration-200` (`200ms`) for drawer/modal opacity & transform entrances.
- **Loading Pulse:** Always prefix Tailwind pulse utilities with `motion-safe:` (`motion-safe:animate-pulse`).
- **Reduced Motion Override:** `frontend/src/index.css` enforces `@media (prefers-reduced-motion: reduce)` globally (`animation-duration: 0.01ms !important`, `transition-duration: 0.01ms !important`, `scroll-behavior: auto !important`). All new components must respect this without inline JS animation overrides.
