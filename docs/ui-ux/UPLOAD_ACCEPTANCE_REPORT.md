# CareerBridge AI — Browser Resume Upload Acceptance Report

**Task ID:** `REM-UI-01`
**Date:** 2026-12-03
**Browser:** Microsoft Edge (Playwright MCP, `--browser=msedge --isolated`)
**Route Tested:** `/student/resume` (`http://localhost:5173/student/resume`) against local `e2eDevServer.js` (`http://localhost:5000/api/v1`)
**Viewports:** `1440×900` (desktop) and `390×844` (mobile)

---

## 1. Test Cases & Observed Results

| # | Scenario | Observed Result | Status |
| --- | --- | --- | --- |
| 1 | Upload non-PDF (`invalid.txt`) | Rejected with PDF/file-type validation error in UI | PASS |
| 2 | Upload oversized PDF (`oversized.pdf`, >5 MB) | Rejected with 5 MB size-limit error in UI | PASS |
| 3 | Upload spoofed PDF (`spoofed.pdf`, `%PDF-1.4` header, invalid body) | Rejected with PDF extraction/validation error in UI | PASS |
| 4 | Upload valid text-selectable PDF (`valid_resume.pdf`) | Uploaded and listed in resume list (`validUploaded: true`) | PASS |
| 5 | Trigger `Analyze` without `GEMINI_API_KEY` | Displayed `503` / AI unavailable warning banner (`analyzeShows503Banner: true`) | PASS |
| 6 | Click `Delete` -> `role="alertdialog"` -> `Cancel` -> Confirm `Delete` | Confirmation `role="alertdialog"` opened (`dialogVisible: true`), `Cancel` dismissed dialog, and confirm `Delete` removed the resume | PASS |
| 7 | Mobile viewport (`390×844`) layout check | `scrollWidth: 390`, `innerWidth: 390` (zero horizontal overflow) | PASS |

---

## 2. Screenshots Captured

Saved under `docs/ui-ux/stage8-screenshots/`:
- `upload-01-invalid-txt.png`
- `upload-02-oversized-pdf.png`
- `upload-03-spoofed-pdf.png`
- `upload-04-valid-pdf.png`
- `upload-05-analyze-503.png`
- `upload-06-delete-cancel.png`
- `upload-07-delete-confirm.png`
- `upload-08-mobile-390x844.png`
