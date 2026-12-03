# Stage 3 Design Acceptance Audit — CareerBridge AI

**Audit Date:** 2026-12-02  
**Overall Score:** **7.1 / 10 (71 / 100)**  
**Final Recommendation:** **REVISE BEFORE APPROVAL**  
**Scope:** Read-only design audit (`frontend/src/**`, `backend/src/**`, `package.json`, `docs/contracts/*`, and `docs/ui-ux/design/*` untouched).

---

## 1. Executive Summary

The CareerBridge AI Stage 3 design package establishes a cohesive **Academic & Enterprise Swiss Minimalism** visual identity grounded in `ui-ux-pro-max`, strong WCAG 2.2 AA interaction patterns, and full stack compatibility with React 18.3.1, Vite 6.0.7, and Tailwind CSS 3.4.17. However, cross-checking the design specifications and conceptual mockups against the frozen Phase 1 contracts (`docs/contracts/*`) and WCAG AA contrast rules uncovered **4 P0 findings** (including 1 `BLOCKER` on `JobMatchResult` schema keys and 1 WCAG AA contrast failure on `bg-amber-600`) and **7 P1 findings** (enum/type mismatches, uncontracted query parameters, `rose-*` vs `red-*` token drift, `Zod` dependency reference, and missing `Modal`/`Toast` catalog specs). These must be corrected in the design docs before Stage 4 frontend implementation begins.

---

## 2. Files & Visual Mockups Inspected

### Design Documents (`docs/ui-ux/design/`)
All 13 mandatory files were inspected: `UI_UX_APPROVAL_REPORT.md`, `DESIGN_REVIEW.md` (including §3 alignment notes), `DESIGN_SYSTEM.md`, `SCREEN_INVENTORY.md`, `COMPONENT_CATALOG.md`, `STUDENT_EXPERIENCE.md`, `RECRUITER_EXPERIENCE.md`, `ADMIN_EXPERIENCE.md`, `UX_INTERACTION_SPECIFICATION.md`, `PRODUCT_EXPERIENCE_STRATEGY.md`, `INFORMATION_ARCHITECTURE.md`, `DESIGN_DIRECTION.md`, and `COMPETITIVE_DESIGN_RESEARCH.md`.

### Visual Mockups (`docs/ui-ux/design/mockups/`)
- **Inspected on Disk (2/6):**
  1. `student-dashboard.jpg` — Clean 256px sidebar, 4 KPI cards, Profile & Resume Readiness card, Applications Summary, and Recent Eligible Jobs table. *Observed conceptual drifts:* sidebar says `"Settings"` instead of `"Profile"`, table column 4 header says `"92% Match"` instead of `"AI Match"`, and status says `"Under Review"` instead of canonical `Applied`/`Shortlisted`/`Interview`.
  2. `admin-dashboard.jpg` — Clean 4 KPI cards, Placement Rate by Branch bar chart (`CSE`–`MECH`), and Pending Job Moderation Queue. *Observed conceptual drifts:* sidebar shows `"Students"` / `"Recruiters"` instead of `"Users"` (`/admin/users`), moderation buttons say `"Approve"` / `"Reject"` instead of `approved` / `flagged` / `removed`, and topbar omits `NotificationBell`.
- **Missing Mockups (4/6):** `resume-analysis`, `job-discovery`, `recruiter-dashboard`, and `candidate-management` failed image generation due to `HTTP 503 UNAVAILABLE` on `gemini-3.1-flash-image` and Google Stitch MCP is unauthenticated. ASCII wireframes and 7-section specifications exist in `STUDENT_EXPERIENCE.md` and `RECRUITER_EXPERIENCE.md`.

---

## 3. Ten-Category Scoring Table

| Category | Score | Key Evidence & Summary |
|---|---|---|
| **Visual Design Quality** | **7/10** | Cohesive `#F8FAFC`/`#FFFFFF`/`#4338CA` Swiss Minimalism; 2 clean conceptual mockups, but 4/6 mockups missing and 2 mockups show label/nav drift. |
| **Design System Completeness** | **7/10** | Complete typography (`Inter` + `JetBrains Mono` `tabular-nums`), spacing, breakpoints, and 13 components; `rose-*` vs `red-*` split and missing `Modal`/`Toast` catalog entries. |
| **Student Experience** | **7/10** | Clear end-to-end flow, separated Eligibility vs AI Match, and `503` degradation; `jobType`, `parseStatus`, `workMode` param, and 0-resume blocking state need revision. |
| **Recruiter Experience** | **6/10** | Good `APPLICATION_TRANSITIONS` and applicant review layout; P0 `JobMatchResult` nested key mismatches, `isVerified` vs `verificationStatus`, and `workAuthorizationRequired` boolean vs `[String]`. |
| **Admin Experience** | **7/10** | Real `/api/v1/admin/*` metrics and `AuditLog` coverage; uncontracted `/admin/recruiters` & `/admin/notifications` nav/route references and missing `recruiterId` filter. |
| **UX and Interaction Quality** | **8/10** | Strong keyboard nav, `Escape` stack, focus traps, `role="alertdialog"`, skeletons, and empty/error states; minor `Zod` & `limit: 10` drift. |
| **Responsive Design** | **8/10** | Explicit `375px`/`768px`/`1024px`/`1440px` layouts, `overflow-x-auto` tables, and `<360px` `NotificationBell` clamping. |
| **Accessibility** | **8/10** | Strong WCAG AA contrast, `.skip-link`, `aria-describedby`, `prefers-reduced-motion`; 1 P0 `bg-amber-600` (`3.19:1`) contrast failure and P2 `slate-400` placeholder (`2.56:1`). |
| **Technical Feasibility** | **8/10** | Fully compatible with React 18.3.1, Vite 6.0.7, Tailwind 3.4.17; remove unapproved `Zod` client reference and use React 18 `inert` syntax. |
| **Backend Alignment** | **5/10** | Multiple P0/P1 field, enum, and query-param contradictions against frozen `API_CONTRACT.md`, `AI_OUTPUT_CONTRACT.md`, and `DATABASE_SCHEMA.md`. |
| **Overall** | **7.1/10** | **REVISE BEFORE APPROVAL** |

---

## 4. Classified Findings (P0 / P1 / P2)

| ID | Classification | Priority | Affected File(s) | Problem & Why It Matters | Recommended Correction |
|---|---|---|---|---|---|
| `F-01` | **BLOCKER** | **P0** | `RECRUITER_EXPERIENCE.md` (L141, L198–199, L224, L258, L281) | Uses flat `overallScore`, `missingSkills`, `rationale`, `Matched/Missing Preferred` on `JobMatchResult`, and `rankingSnapshot` on `Application`. Breaks integration with `AI_OUTPUT_CONTRACT.md` (`ranking.overallScore`, `ranking.missingRequiredSkills`, `ranking.explanation`) and `DATABASE_SCHEMA.md` (`matchScoreSnapshot`). | Update `RECRUITER_EXPERIENCE.md` to exact `JobMatchResult` nested `ranking.*` keys, remove preferred-skill claims from `JobMatchResult`, and use `matchScoreSnapshot`. |
| `F-02` | **NEEDS REVISION** | **P0** | `RECRUITER_EXPERIENCE.md` (L54, L88, L124, L135), `INFORMATION_ARCHITECTURE.md` (L65), `PRODUCT_EXPERIENCE_STRATEGY.md` (L28, L82) | Checks `profile.isVerified === false`, but `DATABASE_SCHEMA.md` uses `verificationStatus` (`'pending' \| 'verified' \| 'rejected' \| 'suspended'`) + `rejectionReason`. | Update all specs to check `verificationStatus !== 'verified'` and handle `'rejected'` / `'suspended'` states. |
| `F-03` | **NEEDS REVISION** | **P0** | `STUDENT_EXPERIENCE.md` (L269), `RECRUITER_EXPERIENCE.md` (L312, L327) | Uses `"full-time"` (hyphen) and omits `part_time`/`contract`, whereas `DATABASE_SCHEMA.md` freezes `['full_time', 'internship', 'part_time', 'contract']`. | Align all jobType options and filter values to `full_time`, `internship`, `part_time`, `contract`. |
| `F-04` | **NEEDS REVISION** | **P0** | `UX_INTERACTION_SPECIFICATION.md` (L100) | `Flag Job` confirm button uses `bg-amber-600` (`#D97706`) with white text (`3.19:1`), failing WCAG AA `4.5:1`. | Change to `bg-amber-700` (`#B45309`, `5.02:1`) or `bg-amber-800` (`#92400E`). |
| `F-05` | **NEEDS REVISION** | **P1** | `STUDENT_EXPERIENCE.md` (L157) | Uses `parseStatus` `'parsed'`, whereas `DATABASE_SCHEMA.md` and `FILE_UPLOAD_CONTRACT.md` freeze `'extracted'`. | Update to `'pending' \| 'extracted' \| 'failed'`. |
| `F-06` | **NEEDS REVISION** | **P1** | `SCREEN_INVENTORY.md` (L64, L75, L78, L129, L137, L140), `STUDENT_EXPERIENCE.md` (L269, L366), `RECRUITER_EXPERIENCE.md` (L215–216), `INFORMATION_ARCHITECTURE.md` (L54, L65, L70) | Specifies uncontracted query params (`workMode` on `/jobs`, `search`/`eligibleOnly` on `/applications`), uncontracted job statuses (`paused`/`filled`), and non-existent `setPrimaryResume` endpoint. | Remove uncontracted params/endpoints or explicitly mark client-side current-page filters; restrict job statuses to `open`/`closed`/`draft`. |
| `F-07` | **NEEDS REVISION** | **P1** | `RECRUITER_EXPERIENCE.md` (L329) | Models `eligibility.workAuthorizationRequired` as a boolean checkbox instead of `[String]` (`DATABASE_SCHEMA.md` L203). | Specify multi-select / tag input for `[String]` values (`[]` = no restriction). |
| `F-08` | **NEEDS REVISION** | **P1** | `UX_INTERACTION_SPECIFICATION.md` (L40, L47) | Mandates "Client / Zod Validation", but `zod` is not in `frontend/package.json` and zero new dependencies are permitted. | Replace with plain JS/React schema-aligned validation helpers. |
| `F-09` | **NEEDS REVISION** | **P1** | `DESIGN_SYSTEM.md`, `DESIGN_DIRECTION.md`, `UX_INTERACTION_SPECIFICATION.md`, `COMPONENT_CATALOG.md` | `rose-*` vs `red-*` danger token split; `Modal` and `Toast` referenced in `SCREEN_INVENTORY.md`/`UX_INTERACTION_SPECIFICATION.md` are missing from `COMPONENT_CATALOG.md`. | Standardize danger tokens on `rose-*` across all docs and add `Modal` & `Toast` specs to `COMPONENT_CATALOG.md`. |
| `F-10` | **NEEDS REVISION** | **P1** | `ADMIN_EXPERIENCE.md` (L46, L51, L155, L161, L208) | References `/admin/recruiters`, `/admin/notifications`, and `recruiterId` filter on `/admin/jobs` not in `App.jsx` or `API_CONTRACT.md`. | Clarify Recruiter Moderation as `/admin/users?role=recruiter`, remove `/admin/notifications` route, and note `/admin/jobs` lacks `recruiterId` param. |
| `F-11` | **IMPROVEMENT** | **P1** | `docs/ui-ux/design/mockups/*` | 4/6 conceptual mockups missing (`HTTP 503`); 2 existing mockups have minor label/nav drifts (`Settings` vs `Profile`, `92% Match` header, `Under Review`, `Students`/`Recruiters`, `Reject`). | Retry generating the 4 missing conceptual mockups if capacity/Stitch is available, or annotate the 2 mockups as conceptual-only with spec precedence. |
| `F-12` | **IMPROVEMENT** | **P2** | `COMPONENT_CATALOG.md` (L91, L94, L110, L189), `UX_INTERACTION_SPECIFICATION.md` (L25, L65, L75), `STUDENT_EXPERIENCE.md` (L42, L109, L339), `SCREEN_INVENTORY.md` (L183), `UI_UX_APPROVAL_REPORT.md` (L35–40) | `placeholder:text-slate-400` (`2.56:1`) -> `slate-500`; React 18 `inert={open ? '' : undefined}`; `limit: 20` & `DataTable` footer copy sync; 0-resume state on `/student/jobs`; `Active` -> `Total Applications` label; `adminApi.getPlacementAnalytics()`; `UI_UX_APPROVAL_REPORT.md` section numbers. | Clean up during the Stage 3 revision pass before approval. |

---

## 5. Approval Recommendation

**Recommendation: `REVISE BEFORE APPROVAL`**

The visual direction, accessibility architecture, and React/Vite/Tailwind feasibility are strong, but **4 P0** and **7 P1** contract/token contradictions must be resolved in `docs/ui-ux/design/` before Stage 4 implementation so builders do not ship broken API requests, wrong enums, or WCAG contrast failures.
