# Design Direction — CareerBridge AI

**Task ID:** CN-01 (supersedes `P3-S1-02`)  
**Date:** 2026-12-02  
**Owner:** ARTISAN — Design System Architect  
**MCP Status:** Google Stitch MCP is **not authenticated (`UNAVAILABLE`)** in this environment; all design tokens and guidelines below are derived from codebase inspection, Carbon Noir aesthetic direction, and `docs/ui-ux/tooling/COMPONENT_TOOLKIT_PLAN.md`.

---

## 1. Verified Frontend Stack & Dependency Policy

Inspected `frontend/package.json` and `frontend/tailwind.config.js`:
- **Runtime:** `react` `^18.3.1`, `react-dom` `^18.3.1`, `react-router-dom` `^7.1.1`, `axios` `^1.7.9`, `lucide-react` `^0.469.0`
- **Build & Test:** `vite` `^6.0.7`, `@vitejs/plugin-react` `^4.3.4`, `tailwindcss` `^3.4.17`, `autoprefixer` `^10.4.20`, `postcss` `^8.4.49`, `vitest` `^2.1.8`
- **Tailwind Config (`frontend/tailwind.config.js`):**
  - `fontFamily.sans`: `Inter`, `system-ui`, `-apple-system`, `BlinkMacSystemFont`, `"Segoe UI"`, `Roboto`, `sans-serif`
  - `fontFamily.mono`: `"JetBrains Mono"`, `ui-monospace`, `SFMono-Regular`, `Menlo`, `monospace`
  - `plugins`: `[]`
- **Base CSS (`frontend/src/index.css`):** Sets `Inter` on `html`, enforces `@media (prefers-reduced-motion: reduce)`, and defines `.skip-link:focus` with `#8275FF` background and `#0B0B10` text (`5.4:1` WCAG AA contrast).

**Dependency Decision:**
- **Zero new dependencies required for design direction.** Reuse `lucide-react` for all iconography (never use emojis as UI icons) and Tailwind CSS 3.4.17 utility classes + CSS custom properties.
- Future component primitives (`shadcn/ui` Radix-backed `button`, `card`, `badge`, `table`, `dialog`, `sheet`, `tabs`, `input`, `label`, `select`, `alert`, `skeleton`) remain deferred per `docs/ui-ux/tooling/COMPONENT_TOOLKIT_PLAN.md` until the frontend polish implementation phase.

---

## 2. Visual Aesthetic & Layout Philosophy

- **Direction:** **Carbon Noir** — Editorial, data-dense, asymmetric enterprise dark-mode UI with restrained `1px` `#292938` borders.
- **Core Principles:**
  1. **Data Clarity Over Decoration:** Crisp `1px` `#292938` (Slate) hairline borders on `#0B0B10` (Carbon Black) canvas and `#181821` (Graphite) elevated surfaces, structured 12-column responsive grids (`375px`, `768px`, `1024px`, `1440px`), and asymmetric editorial splits (e.g., 8/4 form-to-guidance or list-to-detail layouts).
  2. **Role-Consistent Shell:** Unified Graphite (`#181821`) sidebar and sticky topbar across Student, Recruiter, and Admin views with clear `#8275FF` active-route indicators and `.skip-link`.
  3. **Strict Eligibility vs. AI Score Hierarchy:** Hard eligibility status (`Eligible` / `Ineligible`) is always visually primary; AI match score (`%`) and skill overlap are secondary, tabular, and accompanied by plain-English rationale.
- **Explicit Prohibitions:**
  - **No** lavender or pastel purple tints.
  - **No** excessive neon, decorative glow, or random gradients.
  - **No** excessive glassmorphism (`backdrop-blur` overlays reserved strictly for modal/drawer scrims if needed, never on cards or sidebars).
  - **No** excessive rounded cards (use crisp `rounded-md` / `rounded-lg` only; `rounded-full` strictly for status pills and avatars).
  - **No** generic AI templates or fake/hardcoded metrics.

---

## 3. Color System & Semantic Tokens (Carbon Noir)

All foreground/background pairs meet WCAG 2.2 AA contrast (`>= 4.5:1` normal text, `>= 3:1` UI components and borders):

| Token Role | Hex | Tailwind Equivalent | Usage |
|---|---|---|---|
| **Carbon Black (Canvas)** | `#0B0B10` | `bg-[#0B0B10]` | App viewport, auth canvas, text on `#8275FF` / `#FF792F` fills |
| **Graphite (Elevated Surface)** | `#181821` | `bg-[#181821]` | Sidebar, topbar, cards, tables, modals, drawers |
| **Slate (Borders / Wells)** | `#292938` | `border-[#292938]` / `bg-[#292938]` | `1px` borders, dividers, subtle hover states, input wells |
| **Silver (Primary Body Text)** | `#C5C7D0` | `text-[#C5C7D0]` | Primary & supporting body copy (`11.5:1` on `#0B0B10`) |
| **Muted / Placeholder Text** | `#8E92A4` | `text-[#8E92A4]` | Secondary metadata, timestamps, input placeholders (`>= 4.5:1` on `#0B0B10` & `#181821`) |
| **Violet Blue (Primary Accent)** | `#8275FF` | `bg-[#8275FF]` / `text-[#8275FF]` | Primary CTAs, active states, focus rings, `.skip-link` (**must use `#0B0B10` text on `#8275FF` fills for `5.4:1` AA contrast**) |
| **Violet Blue Hover** | `#9388FF` | `hover:bg-[#9388FF]` | Hover state for `#8275FF` primary buttons (with `#0B0B10` text) |
| **Neon Orange (Highlight)** | `#FF792F` | `bg-[#FF792F]` / `text-[#FF792F]` | Reserved strictly for meaningful emphasis: high-priority warnings, eligibility/skill-gap alerts, active indicators (**`#0B0B10` text on `#FF792F` fills gives `7.8:1` contrast**) |
| **Success (Eligible / Verified)** | `#34D399` | `text-emerald-400` | `Eligible` badge text/icon on `bg-emerald-950/60 border-emerald-800/70` |
| **Danger (Ineligible / Error)** | `#FB7185` / `#BE123C` | `text-rose-400` / `bg-rose-700` | `rose-400`/`rose-500` text on `#181821`; `bg-rose-700 text-white` solid danger buttons (`>= 4.5:1`) |
| **Focus Ring** | `#8275FF` | `ring-[#8275FF]` | `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]` |

> **Rule:** Never convey status (Eligible, Ineligible, Pending, Error) by color alone—always pair with a `lucide-react` icon and explicit text label.

---

## 4. Typography & Scale

Keep the already-configured `Inter` (UI/prose) and `JetBrains Mono` (scores, IDs, tabular metrics) in `frontend/tailwind.config.js`:

| Role | Font Family | Size / Line-Height | Weight | Notes |
|---|---|---|---|---|
| **Page Title (`h1`)** | `Inter` | `1.5rem` (`24px`) / `2rem` | `700` (`font-bold`) | Tight tracking (`-0.02em`), `text-[#F4F4F8]` / `text-[#C5C7D0]` |
| **Section Heading (`h2`)** | `Inter` | `1.125rem` (`18px`) / `1.75rem` | `600` (`font-semibold`) | Clear visual grouping |
| **Card Title (`h3`)** | `Inter` | `1rem` (`16px`) / `1.5rem` | `600` (`font-semibold`) | Concise, single-line preferred |
| **Body** | `Inter` | `0.875rem` (`14px`) / `1.5` | `400` (`font-normal`) | `text-[#C5C7D0]` (`11.5:1` on `#0B0B10`) |
| **Metadata / Label** | `Inter` | `0.75rem` (`12px`) / `1rem` | `500` (`font-medium`) | `text-[#8E92A4]`, table headers, timestamps, badges |
| **Scores / Metrics / GPAs** | `JetBrains Mono` | `0.875rem`–`1.25rem` | `600` (`font-semibold`) | Always apply `tabular-nums` for vertical alignment |

---

## 5. Component & Interaction Standards

1. **Buttons & Interactive Controls:**
   - Explicit `cursor-pointer`, minimum `40px` (`h-10`) touch/click target for primary controls, `150–200ms` color/border transitions, disabled state with `disabled:cursor-not-allowed disabled:opacity-50`.
   - All confirm/action buttons must meet WCAG AA `>= 4.5:1` contrast (`#0B0B10` text on `#8275FF` or `#FF792F`, or `text-white` on `bg-rose-700`).
2. **Forms & Validation:**
   - Visible `<label>` associated via `htmlFor`/`id`.
   - Placeholder text uses `placeholder:text-[#8E92A4]` (`>= 4.5:1` on `#0B0B10` / `#181821`).
   - Inline error text (`text-rose-400` on `#181821`) below input linked via `aria-describedby`, plus `aria-invalid="true"` when invalid.
   - Submit buttons show loading spinner + disabled state while in flight, followed by explicit success (`role="status"`) or error (`role="alert"`) feedback.
3. **Tables & Lists:**
   - Wrap data tables in `overflow-x-auto` on narrow viewports or render responsive card views below `768px`.
   - Sortable headers must be keyboard focusable (`<button>`) and expose `aria-sort`.
4. **Motion & Accessibility:**
   - Respect `@media (prefers-reduced-motion: reduce)` (already present in `frontend/src/index.css`).
   - Preserve `.skip-link`, semantic landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`), React 18 `inert={open ? '' : undefined}` on background siblings when overlays are open, and keyboard focus visibility on every interactive element.

---

## 6. Pre-Implementation Verification Checklist

- [ ] No emojis used as UI icons (`lucide-react` SVGs only)
- [ ] Minimum `4.5:1` contrast on all text and confirm/action buttons (`#0B0B10` on `#8275FF` / `#FF792F`, `white` on `rose-700`)
- [ ] No prohibited visual patterns (no lavender/pastel purple, no excessive neon/gradients/glassmorphism, no excessive rounded cards)
- [ ] Eligibility gate visually distinct from and prioritized over AI match score
- [ ] All async actions have loading, empty, success (`role="status"`), and error (`role="alert"`) states
- [ ] Responsive behavior verified at `375px`, `768px`, `1024px`, and `1440px`
- [ ] Keyboard navigation (`Tab`, `Enter`, `Space`, `Escape`) and visible `#8275FF` focus rings verified
