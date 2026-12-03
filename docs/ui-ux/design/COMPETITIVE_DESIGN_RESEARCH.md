# Competitive Design Research — CareerBridge AI

**Task ID:** P3-S1-02  
**Date:** 2026-12-02  
**Owner:** ARTISAN — Design System Architect  
**Tooling Note:** Google Stitch MCP is **not authenticated (`UNAVAILABLE`)** in this environment (`C:\Users\samjo\.gemini\config\mcp_config.json` has no Stitch API key). Research below is grounded in UI UX Pro Max (`search.py` design-system + domain queries) and established career-tech / B2B SaaS interface patterns.

---

## 1. Benchmark Platforms & Applicable Patterns

| Benchmark | Domain | Key Visual & UX Patterns to Adopt | Anti-Patterns to Avoid |
|---|---|---|---|
| **Handshake** | University Career & Placement Network | Clear separation between **student eligibility** (graduation year, GPA, work authorization, required skills) and **opportunity discovery**; structured job cards with scannable metadata chips (location, compensation/stipend, deadline, eligibility badge); guided onboarding/profile completeness cues. | Overly dense promotional banners; burying hard eligibility disqualifiers inside long job descriptions. |
| **Linear** | High-Velocity B2B Workflow SaaS | Crisp 1px hairline borders (`#E2E8F0`), high-contrast slate typography, keyboard-friendly navigation, compact status pills with icon + label (never color-only), fast 150–200ms hover/focus transitions, zero decorative clutter. | Dark-mode-only default (CareerBridge AI serves students, recruiters, and placement admins in daytime academic/office settings; light mode must be primary). |
| **Vercel / Stripe** | Developer & Data-Clarity SaaS | Tabular numerals (`tabular-nums`) for all scores, counts, and metrics; predictable card-and-table rhythm; explicit empty/loading/error states with actionable recovery; restrained accent usage reserved for primary CTAs and active states. | Heavy glassmorphism or blurred overlays over dense data tables (hurts legibility and contrast). |

---

## 2. Core CareerBridge AI Domain Patterns

### 2.1 Clear Hierarchy: Mandatory Eligibility vs. AI Ranking Score
Per CareerBridge AI's AI Reliability & Matching rules (`AGENTS.md` §4), hard eligibility filters (degree, required skills, location/work authorization) must be evaluated and presented **separately** from soft AI ranking/similarity scores:

- **Primary Gate (Eligibility Status Badge — First Visual Anchor):**
  - `Eligible` (emerald/green tint + check icon) vs. `Ineligible` / `Missing Requirement` (rose/red tint + alert/x icon) rendered **before** or **above** any AI match score.
  - Explicit reason breakdown (e.g., *"Meets degree & location; missing 1 required skill"*), never a bare number.
- **Secondary Signal (AI Match Score — Ranked Context):**
  - Displayed as a secondary metric (e.g., `84% Match` in `font-mono tabular-nums`) with a concise explanation or skill-overlap breakdown.
  - Never allow a high AI similarity score to visually override or mask an `Ineligible` gate.
- **Bias & Fairness Guardrail:**
  - Candidate and job cards must never display or imply protected personal characteristics (age, gender, race, religion, nationality, marital status) in matching explanations or ranking badges.

### 2.2 Accessible Status Feedback & Form Resilience
Grounded in UI UX Pro Max UX guidelines (`ux-guidelines.csv`):
- **Async Submission Feedback:** Every form and action button (login, profile save, resume upload, job post, match run) must transition through `idle -> loading -> success | error` states without silent failures.
- **Inline Validation:** Invalid fields render a specific error message directly beneath the input linked via `aria-describedby`, never red borders alone.
- **Live Status Announcements:** Async badge or count updates use a single atomic status region (`role="status" aria-atomic="true"`) with meaningful text (e.g., `"12 matching candidates found"`), while errors use `role="alert"`.
- **AI Graceful Degradation:** When Gemini AI parsing or matching is unavailable/rate-limited, surface a clear non-blocking alert banner (`role="alert"`) while keeping core CRUD, filtering, and manual workflows functional.

### 2.3 Data Tables, Comparison & Responsive Layouts
Grounded in UI UX Pro Max chart and table guidelines (`charts.csv`, `ux-guidelines.csv`):
- **Tables on Mobile/Tablet:** Wrap wide candidate/job tables in `overflow-x-auto` or switch to stacked summary cards below `768px` so tables never break the viewport.
- **Score & Category Comparison:** Prefer horizontal or vertical bar indicators (for ≤ 15–50 items) paired with sortable, keyboard-accessible tables (`aria-sort` on headers) rather than decorative radar charts. Never encode status or category by color alone—always pair with text labels and Lucide icons.
- **Empty States:** Replace blank containers with structured empty states containing an icon, plain-English explanation, and a primary next-step action.

---

## 3. UI UX Pro Max Research Summary

Commands executed against `.agents/skills/ui-ux-pro-max/scripts/search.py`:
1. **`--design-system` (`"career placement saas dashboard"`):**
   - Recommended **Glassmorphism** (for modal overlays/elevated surfaces only) paired with **Trust Blue (`#2563EB`) + Orange CTA (`#EA580C`)**, `#F8FAFC` background, `#1E293B` foreground, `#FFFFFF` card, `#E2E8F0` border, `#DC2626` destructive, and `Plus Jakarta Sans`.
   - Avoids excessive animation and dark mode by default.
2. **`--domain style` (`"b2b saas dashboard minimal clean"`):**
   - Returned **Minimalism & Swiss Style** (`minimalism-and-swiss-style`): spacious, grid-based, high contrast, clean borders, low accessibility risk, crisp type hierarchy.
3. **`--domain typography` (`"saas dashboard enterprise"`):**
   - Returned **Plus Jakarta Sans** (single-family geometric sans) and **Fira Code + Fira Sans** (mono for data, sans for labels).
4. **`--domain color` (`"career education placement trust"`):**
   - Returned **LMS** (`#0D9488` teal / `#D97706` amber), **Legal/Authority** (`#1E3A8A` navy / `#B45309` gold), and **Fintech** (`#F59E0B` / `#0F172A`), reinforcing blue/indigo/slate as the authoritative trust anchor for academic & enterprise placement workflows.
5. **`--domain chart` & `--domain ux`:**
   - Reinforced bar/table-first comparison, `overflow-x-auto` responsive tables, `role="alert"` / `role="status"` live announcements, `aria-describedby` field errors, and explicit empty states.
