# Design-Readiness & Data Visualization Reconciliation Report — CareerBridge AI

**Date:** 2026-12-02  
**Status:** **STOPPED AT EXPLICIT APPROVAL GATE** (Zero Application Code Modified)  
**Git Baseline:** Branch `main` (root commit `6a92a30`; all Phase 2 code & Phase 3 docs preserved uncommitted)

---

## 1. Existing Stage 3 Design Package Status

- **Carbon Noir Identity:** Approved tokens (`#0B0B10` Carbon Black, `#181821` Graphite, `#292938` Slate, `#8275FF` Violet Blue with `#0B0B10` text, `#FF792F` Neon Orange, `#C5C7D0` Silver; zero lavender) are documented across all 10 core files in `docs/ui-ux/design/`.
- **Design Review (`DESIGN_REVIEW.md`):** **PASS** (Stage 3 findings `F-01`–`F-12` resolved; 4 minor doc-sync guardrails documented for Stage 4).
- **Conceptual Visual Mockups:** 1 Carbon Noir mockup (`docs/ui-ux/design/mockups/student-dashboard.jpg`); 5 others blocked by image-model `HTTP 429` quota exhaustion and unauthenticated Stitch MCP.

---

## 2. New Data Visualization & Widget Decisions Requiring User Approval

Before Stage 4 begins, the following **3 decisions** from Sections 5–9 of the Phase 3 Execution Prompt require explicit confirmation:

### Decision 1 — Charting Implementation Strategy (Zero-Dependency SVG vs. `recharts`)
- **Current `frontend/package.json`:** Contains `axios`, `lucide-react`, `react` (`^18.3.1`), `react-dom`, `react-router-dom`, `tailwindcss` (`^3.4.17`) — **no charting library installed**.
- **Option A (Recommended):** Build custom, lightweight, Carbon Noir-themed accessible SVG chart primitives (`KpiMetricCard`, `BarDistributionChart`, `LineAreaTrendChart`, `CircularProgressRing`, `RadarSkillChart`, `PipelineFunnel`, `ActivityTimeline`) in `frontend/src/components/charts/` with zero new npm dependencies, full keyboard/screen-reader `<table>` summaries, and zero bundle bloat.
- **Option B:** Install `recharts` (React 18 compatible, adds ~150KB+ gzipped bundle).

### Decision 2 — Visualization Data Integrity Mapping (Frozen `/api/v1/*` Contracts)
Per Section 8 (*"Never fabricate production metrics... Never interpret unavailable data as zero"*):

| Requested Visualization / Metric | Actual Backend Source Verified | Status & Handling |
|---|---|---|
| **Admin KPIs & Branch/Status/Skills Charts** (`Total Students`, `Placed`, `Placement Rate`, `Open Jobs`, `Recruiters`, `byBranch`, `byStatus`, `topSkills`) | `GET /api/v1/admin/overview` + `GET /api/v1/admin/analytics/placements` (`admin.service.js` L11–28, L187–244) | **Directly Backed** |
| **Recruiter KPIs & Pipeline Funnel** (`Open Jobs`, `Total Applicants`, `Shortlisted`, `Interview`, `Offered`, `Job.applicationCount`) | `GET /api/v1/jobs` + `GET /api/v1/applications?limit=1&status=...` (`pagination.total`) | **Directly Backed** |
| **Student Readiness, Eligibility, AI Match & Skill-Gap** | `StudentProfile`, `Resume`, `ResumeAnalysis`, `JobMatchResult`, `SkillGapAnalysisResult` | **Directly Backed** |
| **Application Timelines** | `Application.statusHistory[]` (`GET /api/v1/applications/:id/progress`) | **Directly Backed** |
| **Job Package (`packageLpa`) Comparisons** | `Job.packageLpa` (`GET /api/v1/jobs`) | **Directly Backed (Jobs)**; Admin placed-salary aggregation **Unavailable** |
| **Time-Series Activity / Monthly Trends** | No dedicated `/analytics/trends` endpoint; derivable only from `appliedAt`/`changedAt` on fetched paginated `Application` slices | **Scoped / Limited** (label clearly as fetched-window activity, or defer full-history trends) |
| **Previous-Period `% Change` Trends, `Accepted` Offers, Recruitment Events, Sankey/Heatmaps** | Not present in `API_CONTRACT.md` or `APPLICATION_STATUSES` (ends at `offered`) | **Unavailable in Frozen Contracts** — render clean empty/unavailable state; omit `% change` & `accepted` unless backend extension is approved |

### Decision 3 — Pre-Stage 8 Tooling Prerequisite
- Refresh Antigravity MCP servers (`Agent Panel → More options → MCP Servers → Refresh`) before Stage 8 so Playwright MCP (`--browser msedge --isolated`) mounts live.

---

## 3. Approval Gate

**STOPPING HERE.** No application source code (`frontend/src/**`, `backend/src/**`, `package.json`) was modified.  
To proceed to **Stages 4–9**, please reply with:
1. Explicit authorization (e.g., `"I approve the Stage 3 design approval package and authorize implementation of Phase 3 Stages 4–9."`), and
2. Your preference on **Decision 1** (Option A: custom Carbon Noir SVG charts [Recommended] vs. Option B: `recharts`) and **Decision 2** (confirm keeping frozen backend contracts with clean unavailable states for unbacked metrics).
