# Visual Regression & Playwright Browser QA Report — CareerBridge AI (Stage 8)

**Date:** 2026-12-03**Stage 8 Visual QA Decision:** **PASS** *(Microsoft Edge `158.0.4370.45` via Playwright MCP)*

---

## 1. Viewport Matrix Results

| Viewport | Resolution | Horizontal Overflow (`scrollWidth <= innerWidth`) | Carbon Noir & Component Check | Screenshot Evidence |
|---|---|---|---|---|
| **Desktop** | `1440 × 900` | **PASS** (`1440 <= 1440`) | `#0B0B10` canvas, `#181821` panels, `#8275FF` w/ `#0B0B10` text, charts & Data Table toggle | `01-login`, `02-student-dashboard`, `03-student-jobs`, `04-student-resume`, `06-recruiter-dashboard`, `07-recruiter-job-modal`, `08-recruiter-applicants`, `09-admin-dashboard`, `10-admin-analytics` |
| **Laptop** | `1366 × 768` | **PASS** (`1351 <= 1366`) | Clean layout, no vertical/horizontal clipping | Verified via `viewportChecks` |
| **Tablet** | `768 × 1024` | **PASS** (`753 <= 768`) | Responsive grid & drawer collapse | `11-admin-tablet-768x1024.png` |
| **Mobile** | `390 × 844` | **PASS** (`375 <= 390`) | `NotificationBell` popover `x: 16, width: 343.2` | `05-student-bell-390x844.png`, `12-admin-mobile-390x844.png` |
| **Small Mobile** | `320 × 720` | **PASS** (`305 <= 320`) | `NotificationBell` `x: 16, width: 272.8`; Mobile Nav Drawer clean | `05-student-bell-320x720.png`, `13-mobile-nav-drawer-320x720.png` |

## 2. Browser Diagnostics

- **Uncaught JS Exceptions (`pageerror`):** `0`
- **Failed Network Requests (`requestfailed`):** `0`
- **Inspected Screenshots:** `02-student-dashboard-1440x900.png`, `06-recruiter-dashboard-1440x900.png`, `10-admin-analytics-1440x900.png`, `13-mobile-nav-drawer-320x720.png` directly inspected — zero lavender, crisp `#292938` borders, readable typography, and clear `Unavailable` analytics state.
