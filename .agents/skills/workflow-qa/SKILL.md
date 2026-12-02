---
name: workflow-qa
description: >-
  Workflow D (QA Verification): Independently inspect changed files, run unit and integration
  tests, check security and AI reliability rules, verify frontend build, and report defects.
---

# Workflow D: QA Verification

Use this workflow before approving any feature or milestone.

## Steps

1. **Inspect Changed Files:** Dispatch **QA & Security Engineer** to review diffs/files against `AGENTS.md` and `docs/orchestration/AGENT_OWNERSHIP.md`.
2. **Run Unit & Integration Tests:** Execute backend, AI, and frontend test suites (`npm.cmd test`) and record exact pass/fail counts.
3. **Security Check:** Verify no secrets/keys in code or logs, input validation at all boundaries, auth/authz enforcement, and AI output validation + bias/grounding rules.
4. **Frontend Build Check:** Run `npm.cmd run build` in `frontend/` (when present) to confirm zero TypeScript/Vite build errors.
5. **Report Defects:** Return a structured pass/fail report. Route defects back to the owning specialist; never patch production code silently.
