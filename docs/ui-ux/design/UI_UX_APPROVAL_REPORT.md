# UI/UX Design Approval Package — CareerBridge AI (Carbon Noir Edition)

**Date:** 2026-12-02  
**Status:** READY FOR USER APPROVAL (**HARD STOP — Zero Application Code Modified**)

---

## 1. Executive Summary & Visual Direction

- **Aesthetic Direction:** **Carbon Noir Enterprise Career Intelligence** — bold, editorial, data-dense dark SaaS aesthetic ([DESIGN_DIRECTION.md](file:///c:/Users/samjo/Downloads/projedct/docs/ui-ux/design/DESIGN_DIRECTION.md)).
- **Approved Color Palette ([DESIGN_SYSTEM.md](file:///c:/Users/samjo/Downloads/projedct/docs/ui-ux/design/DESIGN_SYSTEM.md)):**
  - **Main Surfaces:** Carbon Black (`#0B0B10` canvas), Graphite (`#181821` elevated panels/sidebar/topbar/tables), Slate (`#292938` 1px borders/dividers/input wells).
  - **Primary Accent:** Violet Blue (`#8275FF` with `#0B0B10` text for `5.4:1` WCAG AA contrast).
  - **Highlights:** Neon Orange (`#FF792F` with `#0B0B10` text `7.8:1` for meaningful alerts/emphasis) and Silver (`#C5C7D0` supporting text, `11.5:1` on `#0B0B10`).
  - **Prohibited:** Lavender/pastel purple, excessive neon, random gradients, excessive glassmorphism, excessive rounded cards, generic AI templates, and fake metrics.
- **Typography:** `Inter` (UI/prose) + `JetBrains Mono` (`tabular-nums` for KPIs, GPAs, AI match scores, and pagination counts).

---

## 2. Information Architecture & Reusable Component Catalog

- **Shell ([INFORMATION_ARCHITECTURE.md](file:///c:/Users/samjo/Downloads/projedct/docs/ui-ux/design/INFORMATION_ARCHITECTURE.md)):** Fixed desktop sidebar (`256px` Student / `240px` Recruiter / `256px` Admin), sticky top bar with `NotificationBell` & user menu, mobile slide-over drawer, `max-w-7xl` container, and per-route `PageHeader` + breadcrumbs.
- **Role Differentiation:**
  - **Student:** Asymmetric editorial Career Intelligence layout (`5/7` Readiness & Telemetry hero + `8/4` spotlight/feed).
  - **Recruiter:** High-throughput, compact `py-2.5 px-3` pipeline & candidate evaluation workspace.
  - **Admin:** Governance-dense placement cell console with AuditLog-backed moderation and branch analytics.
- **15 Standardized Components ([COMPONENT_CATALOG.md](file:///c:/Users/samjo/Downloads/projedct/docs/ui-ux/design/COMPONENT_CATALOG.md)):** `AppLayout`, `PageHeader`, `KpiCard`, `DataTable`, `FilterToolbar`, `StatusBadge`, `ConfirmationDialog` (`role="alertdialog"`), `SlideOverDrawer`, `Modal`, `Toast`, `FormField`, `EmptyState`, `LoadingSkeleton`, `ErrorBanner`, and `NotificationBell` (`<360px` safe).
- **18 Inventoried Routes ([SCREEN_INVENTORY.md](file:///c:/Users/samjo/Downloads/projedct/docs/ui-ux/design/SCREEN_INVENTORY.md)).**

---

## 3. Role Experiences & Visual Design References

> **Important Distinction:** The visual artifact below is a **conceptual visual mockup**, NOT a screenshot of the running application. In `student-dashboard.jpg`, `View` buttons rendered white text instead of the frozen `#0B0B10` button-text token and two placeholder titles have minor image-gen text artifacts; `DESIGN_SYSTEM.md` and `COMPONENT_CATALOG.md` govern implementation.

| Screen | Role | Visual Mockup Status | Specification Reference |
|---|---|---|---|
| **Student Dashboard** (`/student/dashboard`) | Student | **Conceptual Mockup Available:** [student-dashboard.jpg](file:///c:/Users/samjo/Downloads/projedct/docs/ui-ux/design/mockups/student-dashboard.jpg) | [STUDENT_EXPERIENCE.md](file:///c:/Users/samjo/Downloads/projedct/docs/ui-ux/design/STUDENT_EXPERIENCE.md) §1 |
| **Resume Analysis Dashboard** (`/student/resume`) | Student | **Image Mockup Unavailable** *(HTTP 429 quota exhausted on `gemini-3.1-flash-image`; Stitch MCP unauthenticated)* — Full ASCII wireframe & visual spec provided | [STUDENT_EXPERIENCE.md](file:///c:/Users/samjo/Downloads/projedct/docs/ui-ux/design/STUDENT_EXPERIENCE.md) §3 |
| **Job Discovery & Matching** (`/student/jobs`) | Student | **Image Mockup Unavailable** *(HTTP 429 quota exhausted; Stitch MCP unauthenticated)* — Full ASCII wireframe & visual spec provided | [STUDENT_EXPERIENCE.md](file:///c:/Users/samjo/Downloads/projedct/docs/ui-ux/design/STUDENT_EXPERIENCE.md) §4 |
| **Recruiter Dashboard** (`/recruiter/dashboard`) | Recruiter | **Image Mockup Unavailable** *(HTTP 429 quota exhausted; Stitch MCP unauthenticated)* — Full ASCII wireframe & visual spec provided | [RECRUITER_EXPERIENCE.md](file:///c:/Users/samjo/Downloads/projedct/docs/ui-ux/design/RECRUITER_EXPERIENCE.md) §1 |
| **Candidate Management** (`/recruiter/applicants`) | Recruiter | **Image Mockup Unavailable** *(HTTP 429 quota exhausted; Stitch MCP unauthenticated)* — Full ASCII wireframe & visual spec provided | [RECRUITER_EXPERIENCE.md](file:///c:/Users/samjo/Downloads/projedct/docs/ui-ux/design/RECRUITER_EXPERIENCE.md) §2 |
| **Admin Dashboard** (`/admin/dashboard`) | Admin | **Image Mockup Unavailable** *(HTTP 429 quota exhausted; Stitch MCP unauthenticated)* — Full ASCII wireframe & visual spec provided | [ADMIN_EXPERIENCE.md](file:///c:/Users/samjo/Downloads/projedct/docs/ui-ux/design/ADMIN_EXPERIENCE.md) §1 |

---

## 4. Design Review & Contract Alignment (`DESIGN_REVIEW.md`)

`ORACLE & SENTINEL` verified the Carbon Noir pivot and Stage 3 audit fixes (`F-01`–`F-12`) in [DESIGN_REVIEW.md](file:///c:/Users/samjo/Downloads/projedct/docs/ui-ux/design/DESIGN_REVIEW.md) — **Verdict: PASS**:
- All 10 core design docs use Carbon Noir with **zero lavender**.
- All P0/P1 contract mismatches resolved (`JobMatchResult` nested `ranking.*` keys, `matchScoreSnapshot`, `verificationStatus !== 'verified'`, `jobType: full_time|internship|part_time|contract`, `parseStatus: extracted`, `workAuthorizationRequired: [String]`, `role="alertdialog"`, `Modal` + `Toast` added, plain JS validation instead of `Zod`, `limit: 20`, `/admin/users?role=recruiter`).
- 4 minor doc-sync guardrails noted in `DESIGN_REVIEW.md` (authoritative rules in `DESIGN_SYSTEM.md` & `UX_INTERACTION_SPECIFICATION.md` govern Stage 4: `#0B0B10` text on `#8275FF`, `rose-*` danger tokens, `verificationStatus`, and plain JS validation).

**STOPPING HERE.** Awaiting explicit user approval of this Carbon Noir design package before starting **Stage 4 (Frontend Foundation)** implementation.
