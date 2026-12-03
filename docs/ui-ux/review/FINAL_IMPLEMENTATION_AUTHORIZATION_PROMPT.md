# CareerBridge AI — Final Implementation Authorization Prompt (Future Use After Design Approval)

> **IMPORTANT:** Do NOT execute this prompt until the user has explicitly approved `docs/ui-ux/design/UI_UX_APPROVAL_REPORT.md`.

```markdown
# CAREERBRIDGE AI — PHASE 3 POST-APPROVAL EXECUTION (STAGES 4–9)
# Frontend UI/UX Transformation, Integration & Visual QA

## AUTHORIZATION & EXECUTION MODE

The Stage 3 UI/UX design package is **EXPLICITLY APPROVED**.

Use `$orchestrate-task-force`, `/workflow-parallel`, `/workflow-qa`, `/workflow-integration`, `/workflow-release`, and live progress reporting in `docs/ui-ux/PHASE_3_PROGRESS.md`.

You are **NEXUS (Master Orchestrator)** for CareerBridge AI (`C:\Users\samjo\Downloads\projedct`).

## AUTHORITATIVE SOURCES OF TRUTH (READ FIRST)

1. **Design System & Specs (`docs/ui-ux/design/`):** `DESIGN_SYSTEM.md`, `COMPONENT_CATALOG.md`, `SCREEN_INVENTORY.md`, `STUDENT_EXPERIENCE.md`, `RECRUITER_EXPERIENCE.md`, `ADMIN_EXPERIENCE.md`, `UX_INTERACTION_SPECIFICATION.md`, `DESIGN_REVIEW.md`.
2. **Frozen Backend & AI Contracts (`docs/contracts/`):** `API_CONTRACT.md`, `AI_OUTPUT_CONTRACT.md`, `ERROR_RESPONSE_CONTRACT.md`, `AUTHORIZATION_MATRIX.md`, `FILE_UPLOAD_CONTRACT.md`, `DATABASE_SCHEMA.md`.
3. **Governance:** `AGENTS.md`, `docs/orchestration/AGENT_OWNERSHIP.md`.

## NON-NEGOTIABLE GUARDRAILS

- **Preserve Backend & Contracts:** Do NOT modify `backend/src/**` or frozen `/api/v1/*` contracts.
- **Stack:** Preserve `React 18.3.1`, `Vite 6.0.7`, `Tailwind CSS 3.4.17`, `lucide-react`, and existing `frontend/package.json` (no unapproved new runtime dependencies; use `npm.cmd` / `npx.cmd` in PowerShell).
- **AI & Security:** Keep deterministic eligibility strictly separate from AI match score, exclude protected attributes, keep `GEMINI_API_KEY` server-side, degrade gracefully on `503 AI_UNAVAILABLE`, use `pagination.total` for KPIs, and use `role="alertdialog"` confirmations (never `window.confirm`).

## STAGE-BY-STAGE EXECUTION

### STAGE 4 — Frontend Foundation (`BUILDER`)
- Implement design tokens (`--cb-*` CSS variables in `frontend/src/index.css` & `frontend/tailwind.config.js`).
- Implement/upgrade reusable components in `frontend/src/components/`: `AppLayout`, `PageHeader`, `KpiCard`, `DataTable`, `FilterToolbar`, `StatusBadge`, `ConfirmationDialog`, `SlideOverDrawer`, `Modal`, `Toast`, `FormField`, `EmptyState`, `LoadingSkeleton`, `ErrorBanner`, `NotificationBell` (with `<360px` `fixed inset-x-4 top-16` mobile support and React 18 `inert={open ? '' : undefined}`).
- Checkpoint: Run `cd frontend; cmd /c "npm test"` and `cmd /c "npm run build"`.

### STAGES 5–7 — Parallel Role Experience Implementation (`BUILDER` Shards, Disjoint Page Ownership)
- **Stage 5 (Student):** `StudentDashboard`, `StudentProfilePage`, `StudentResumePage`, `StudentJobsPage`, `StudentApplicationsPage`.
- **Stage 6 (Recruiter):** `RecruiterDashboard`, `RecruiterProfilePage`, `RecruiterJobsPage`, `RecruiterApplicantsPage`.
- **Stage 7 (Admin):** `AdminDashboard`, `AdminUsersPage`, `AdminJobsPage`, `AdminAnalyticsPage`.
- Also polish `LoginPage`, `RegisterPage`, `UnauthorizedPage`, `NotFoundPage`.

### STAGE 8 — Integration & Visual QA (`ORACLE`, `RADAR`, `SENTINEL`)
- Use Playwright MCP (`@playwright/mcp@latest --browser msedge --isolated`, after confirming MCP connection) to verify all role routes, auth guards, forms, responsive breakpoints (`375px`, `768px`, `1280px`), console errors, loading/empty/error states, and capture screenshots.
- Fix any verified regressions or visual defects.

### STAGE 9 — Final QA & Release Readiness (`ORACLE`, `SENTINEL`, `SCRIBE`)
- Run after final edits:
  - `cd backend; cmd /c "npm test"`
  - `cd frontend; cmd /c "npm test"`
  - `cd frontend; cmd /c "npm run build"`
- Produce:
  - `docs/ui-ux/PHASE_3_QA_REPORT.md`
  - `docs/ui-ux/VISUAL_REGRESSION_REPORT.md`
  - `docs/ui-ux/PHASE_3_COMPLETION_REPORT.md`
- Update `docs/ui-ux/PHASE_3_PROGRESS.md`.
- **STOP after verification. Do NOT deploy or push to Git without explicit user approval.**
```
