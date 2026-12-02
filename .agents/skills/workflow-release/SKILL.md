---
name: workflow-release
description: >-
  Workflow F (Release Readiness): Run final tests, verify configuration and environment
  templates, check documentation, and produce a release readiness report.
---

# Workflow F: Release Readiness

Use this workflow before tagging or delivering a milestone.

## Steps

1. **Run Final Tests:** Execute full backend, AI, frontend, and integration test suites and production builds.
2. **Verify Configuration:** Confirm `.env` is excluded from Git, `.env.example` documents all required variables, and no test/dev secrets are hardcoded.
3. **Verify Documentation:** **Documentation Engineer** confirms `README.md`, API docs, setup instructions, and testing docs match the actual codebase.
4. **Produce Release Report:** Summarize test results, known limitations, and manual deployment steps for Master Orchestrator approval.
