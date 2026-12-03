# CareerBridge AI — Frontend Acceptance Matrix

**Legend:** Only `PASS`, `FAIL`, `BLOCKED`, `NOT TESTED` used.

| ID | Role | Feature | Expected behavior | Actual result | Status | Evidence |
|---|---|---|---|---|---|---|
| **ACC-01** | Auth | Login & password reveal | Validates empty fields, toggles password visibility, routes by role | Validated inputs, toggled `type="text"`, routed to role dashboard | **PASS** | `01-login-1440x900.png` |
| **ACC-02** | Auth | Protected routes & RBAC | Logged-out `/admin/dashboard` → `/login`; Student → `/unauthorized` | Redirected to `/login` and `/unauthorized` respectively | **PASS** | Edge Pass 1 JSON |
| **ACC-03** | Auth | Logout flow | Clears token and returns to `/login` for all 3 roles | Student, Recruiter, and Admin logouts returned to `/login` | **PASS** | Edge Passes 1–3 |
| **ACC-04** | Student | Dashboard metrics & charts | Displays accurate eligible count, job titles, scores, and funnel | Shows `"Eligible Jobs: 0"` (false 0) & `"Role / Campus Partner"` (DEF-002, DEF-005) | **FAIL** | `02-student-dashboard-1440x900.png` |
| **ACC-05** | Student | Profile edit & persistence | Saves academic edits across reload; binds all labels cleanly | `rollNumber` persisted; `skillInput` `<label>` bound to `<div>` & stale skill save (DEF-003) | **FAIL** | `03-student-profile-1440x900.png` |
| **ACC-06** | Student | Resume upload, cancel, delete | Rejects `.txt`, uploads PDF, cancels delete, confirms delete | Rejected `.txt`, uploaded PDF, preserved on Cancel, removed on Confirm | **PASS** | Edge Pass 1 JSON |
| **ACC-07** | Student | Resume list filenames & AI 503 | Shows real uploaded filenames; degrades cleanly on 503 | Every resume displays `"Resume.pdf"` (DEF-010); AI stays graceful on 503 | **FAIL** | `04-student-resume-1440x900.png` |
| **ACC-08** | Student | Job discovery & drawer | Lists open approved jobs and opens `Details & Match` drawer | Open job listed and drawer opened cleanly | **PASS** | `05-student-jobs-drawer-1440x900.png` |
| **ACC-09** | Student | Application tracking & timeline | Shows job title, company, match %, and timestamps | Shows `"Role / Campus Partner"`, `"—"` match, and `"Unknown time"` (DEF-002, DEF-006) | **FAIL** | `06-student-applications-1440x900.png` |
| **ACC-10** | Recruiter | Dashboard KPIs & charts | Displays pipeline funnel, job volume, and recent applicant names | Funnel & job chart pass; `Recent Applicants` shows `"Candidate / Role"` (DEF-002) | **FAIL** | `07-recruiter-dashboard-1440x900.png` |
| **ACC-11** | Recruiter | Company profile load | Loads verified organization details | Loaded `Acme Cloud Systems` | **PASS** | Edge Pass 2 JSON |
| **ACC-12** | Recruiter | Job creation & cleanup | Opens modal, validates, creates job, and soft-closes it | Created & soft-closed job; `openingsCount` input missing (DEF-012) | **FAIL** | `08-recruiter-jobs-modal-1440x900.png` |
| **ACC-13** | Recruiter | Applicant inspection & AI match | Shows applicant/job names and runs `Refresh AI Match` | Shows `"Candidate / Role"` and throws 400 `"Request validation failed."` (DEF-001, DEF-002) | **FAIL** | `09-recruiter-applicants-1440x900.png` |
| **ACC-14** | Admin | Admin dashboard & moderation queue | Renders KPIs, pending jobs, pipeline funnel, placement rate & branch chart | All panels rendered with consistent cumulative counts | **PASS** | `10-admin-dashboard-1440x900.png` |
| **ACC-15** | Admin | User management & job oversight | Lists users and opens job oversight drawer | Listed `Ananya Sharma` & `Vikram Rao`; opened `Platform Intern` drawer | **PASS** | Edge Pass 3 JSON |
| **ACC-16** | Admin | Placement analytics & funnel | Charts match cumulative funnel math; Data Table toggle works | Data Table toggle passes; `Application Funnel` non-cumulative (`0` Applied, `1` Shortlisted) (DEF-007) | **FAIL** | `11-admin-analytics-1440x900.png` |
| **ACC-17** | Cross | 5-Viewport responsiveness | Zero horizontal overflow from `1440×900` down to `320×720` | `hasOverflow: false` on all 5 viewports; mobile drawer usable at `320×720` | **PASS** | `12-mobile-nav-320x720.png`, `13-admin-tablet-768x1024.png` |
| **ACC-18** | Cross | Automated tests, build & audit | Backend/Frontend tests, `vite build`, and prod `npm audit` pass | Backend `46/46`, Frontend `15/15`, Build `0` warnings, `npm audit` `0` vulns | **PASS** | CLI run (`task-329`) |
