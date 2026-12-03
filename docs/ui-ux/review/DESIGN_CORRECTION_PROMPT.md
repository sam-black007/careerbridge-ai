# CareerBridge AI — Stage 3 Design Correction Prompt (Copy-Paste Ready)

```markdown
# CAREERBRIDGE AI — STAGE 3 DESIGN REVISION & CONTRACT ALIGNMENT
# (Pre-Implementation Correction Pass)

## EXECUTION MODE

Use `$orchestrate-task-force` and the installed skills (`ui-ux-pro-max`, `artisan`, `oracle`, `sentinel`, `scribe`).

You are the Master Orchestrator for CareerBridge AI (`C:\Users\samjo\Downloads\projedct`).

**STRICT SCOPE RULE: THIS IS A DESIGN-DOCUMENT REVISION PASS ONLY.**
- Do NOT modify `frontend/src/**`, `backend/src/**`, `package.json`, or `docs/contracts/*`.
- Do NOT begin Stage 4 implementation.
- Preserve all accepted design decisions (`Academic & Enterprise Swiss Minimalism`, `#F8FAFC` / `#FFFFFF` / `#4338CA` palette, `Inter` + `JetBrains Mono` `tabular-nums`, `256px` sidebar + `64px` topbar, 18-route IA, `pagination.total` KPIs, `role="alertdialog"`, deterministic eligibility vs AI ranking separation).
- Correct ONLY the findings identified in `docs/ui-ux/review/STAGE_3_DESIGN_ACCEPTANCE_AUDIT.md`.

## PARALLEL REVISION TEAM & DISJOINT FILE OWNERSHIP

Dispatch these agents concurrently (`Workspace: "inherit"`, strictly disjoint write scopes):

### Task R-01 — ARTISAN (`Design System & Component Catalog`)
- **Writable Scope:** `docs/ui-ux/design/DESIGN_SYSTEM.md`, `docs/ui-ux/design/COMPONENT_CATALOG.md`, `docs/ui-ux/design/DESIGN_DIRECTION.md`, `docs/ui-ux/design/UX_INTERACTION_SPECIFICATION.md`
- **Fixes Required:**
  1. **`F-04` (P0 — WCAG AA Contrast):** In `UX_INTERACTION_SPECIFICATION.md` (L100), change the `Flag Job` confirm button from `bg-amber-600` (`3.19:1` fail) to `bg-amber-700` (`#B45309`, `5.02:1`) or `bg-amber-800` (`#92400E`).
  2. **`F-08` (P1 — No Unapproved Zod):** In `UX_INTERACTION_SPECIFICATION.md` (L40, L47), replace "Client / Zod Validation" with plain JavaScript/React schema-aligned validation helpers (since `zod` is not in `frontend/package.json`).
  3. **`F-09` (P1 — Token Unification & Missing Catalog Specs):** Standardize all danger/error tokens on `rose-*` (`rose-700`, `rose-500`, `rose-200`, `rose-50`) across `DESIGN_DIRECTION.md` and `UX_INTERACTION_SPECIFICATION.md` (matching `DESIGN_SYSTEM.md` & `COMPONENT_CATALOG.md`). Add full specs for `Modal` (`role="dialog"`, `aria-modal="true"`) and `Toast` to `COMPONENT_CATALOG.md`.
  4. **`F-12` (P2):** Update `placeholder:text-slate-400` to `placeholder:text-slate-500` (`4.76:1`) in `COMPONENT_CATALOG.md`; note React 18 `inert={open ? '' : undefined}` syntax in `UX_INTERACTION_SPECIFICATION.md`; standardize `limit: 20`, `DataTable` footer copy, `disabled:` input tokens, and `fixed inset-x-4 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:w-80` in `COMPONENT_CATALOG.md` §13 (`NotificationBell`).

### Task R-02 — STUDENT UX Designer
- **Writable Scope:** `docs/ui-ux/design/STUDENT_EXPERIENCE.md`
- **Fixes Required:**
  1. **`F-03` (P0):** Replace `"full-time"` with `'full_time'` and include `'internship'`, `'part_time'`, `'contract'` per `DATABASE_SCHEMA.md`.
  2. **`F-05` (P1):** Replace `parseStatus` `'parsed'` with `'extracted'` (`'pending' | 'extracted' | 'failed'`) per `DATABASE_SCHEMA.md` & `FILE_UPLOAD_CONTRACT.md`.
  3. **`F-06` (P1):** Remove uncontracted server query params (`workMode` on `GET /api/v1/jobs`, `search` on `GET /api/v1/applications`) or mark them explicitly as current-page client-side filters with pagination caveats; remove `setPrimaryResume` endpoint references (only `setAsPrimary` on `POST /api/v1/students/resume` exists).
  4. **`F-12` (P2):** Rename unfiltered `Active Applications` KPI label to `Total Applications` (or specify `?status=` filtered `limit=1` query); add explicit empty/blocking state when a student has 0 uploaded resumes on `/student/jobs`; standardize destructive modals on `role="alertdialog"`.

### Task R-03 — RECRUITER UX Designer
- **Writable Scope:** `docs/ui-ux/design/RECRUITER_EXPERIENCE.md`
- **Fixes Required:**
  1. **`F-01` (P0 BLOCKER):** Align `POST /api/v1/ai/jobs/:jobId/match` and `CandidateDetailDrawer` strictly to `AI_OUTPUT_CONTRACT.md` (`ranking.overallScore`, `ranking.matchedSkills`, `ranking.missingRequiredSkills`, `ranking.explanation`, `eligibility.isEligible`, `eligibility.ineligibilityReasons`, `eligibility.gateChecks`). Remove `Matched Preferred` / `Missing Preferred` claims from `JobMatchResult`. Change `Application` `rankingSnapshot.overallScore` to `matchScoreSnapshot` + `eligibilitySnapshot` per `DATABASE_SCHEMA.md`.
  2. **`F-02` (P0):** Replace `profile.isVerified === false` with `profile.verificationStatus !== 'verified'` and handle `'pending'`, `'rejected'` (with `rejectionReason`), and `'suspended'` states.
  3. **`F-03` (P0):** Update `jobType` options to `full_time`, `internship`, `part_time`, `contract`.
  4. **`F-06` & `F-07` (P1):** Remove or mark `EligibilitySelect` and `SearchInput` on `GET /api/v1/applications` as current-page client-side filters; change `eligibility.workAuthorizationRequired` from boolean checkbox to `[String]` multi-select/tag input (`[]` = no restriction); align `moderationStatus` to `approved | pending_review | flagged | removed`; document disabled/draft-only behavior when an unverified recruiter attempts to publish.

### Task R-04 — ADMIN UX & IA Coordinator
- **Writable Scope:** `docs/ui-ux/design/ADMIN_EXPERIENCE.md`, `docs/ui-ux/design/INFORMATION_ARCHITECTURE.md`, `docs/ui-ux/design/PRODUCT_EXPERIENCE_STRATEGY.md`, `docs/ui-ux/design/SCREEN_INVENTORY.md`
- **Fixes Required:**
  1. **`F-02` (P0):** Replace `isVerified` with `verificationStatus !== 'verified'` in `INFORMATION_ARCHITECTURE.md` and `PRODUCT_EXPERIENCE_STRATEGY.md`.
  2. **`F-06` (P1):** Remove uncontracted `Work Mode` filter, `Eligible Applicants` KPI, `paused`/`filled` job statuses, `eligibleOnly` on `/applications`, and `setPrimaryResume` from `SCREEN_INVENTORY.md` & `INFORMATION_ARCHITECTURE.md`. Rename `adminApi.getAnalytics()` to `adminApi.getPlacementAnalytics()` in `SCREEN_INVENTORY.md`.
  3. **`F-10` (P1):** In `ADMIN_EXPERIENCE.md`, clarify that Recruiter Moderation is a filtered view on `/admin/users?role=recruiter` (remove `/admin/recruiters` & `/admin/notifications` from sidebar/route specs), note `GET /api/v1/admin/jobs` has no `recruiterId` server param, and standardize destructive modals on `role="alertdialog"`.

### Task R-05 — VISUAL MOCKUP GENERATOR (`image-generator`, Optional if Capacity Permits)
- **Objective:** Attempt to generate the 4 missing conceptual mockups (`resume-analysis`, `job-discovery`, `recruiter-dashboard`, `candidate-management`) and save to `docs/ui-ux/design/mockups/`.
- **Honesty Rule:** If `gemini-3.1-flash-image` returns HTTP 503 or Stitch MCP remains unauthenticated, mark them `UNAVAILABLE` without blocking Stage 3 re-review.

## SEQUENTIAL VERIFICATION & APPROVAL GATE

After `R-01`–`R-04` finish:
1. Run `ORACLE` + `SENTINEL` to update `docs/ui-ux/design/DESIGN_REVIEW.md` confirming all P0/P1 findings (`F-01`–`F-10`) are resolved.
2. Update `docs/ui-ux/design/UI_UX_APPROVAL_REPORT.md` (including fixing broken section numbers `F-12` and annotating conceptual mockup drifts `F-11`).
3. Update `docs/ui-ux/PHASE_3_PROGRESS.md`.
4. **STOP** and present the revised `UI_UX_APPROVAL_REPORT.md` for explicit user approval. Do NOT start Stage 4 implementation.
```
