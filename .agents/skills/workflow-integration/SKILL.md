---
name: workflow-integration
description: >-
  Workflow E (Integration): Validate shared API contracts, connect frontend and backend,
  test real end-to-end workflows, check error handling, and confirm no regressions.
---

# Workflow E: Integration

Use this workflow after specialist tasks complete and pass unit checks.

## Steps

1. **Validate API Contracts:** **Integration Engineer** verifies Backend routes, AI service interfaces, and Frontend API clients match the frozen contract.
2. **Connect Frontend & Backend:** Verify CORS, base URLs, auth token flow, and payload serialization without overwriting unrelated files.
3. **Test Real Workflows:** Exercise end-to-end flows (auth, resume upload/extraction, job matching, error states).
4. **Check Error Handling:** Confirm AI failures and invalid inputs degrade gracefully without crashing non-AI features.
5. **Confirm No Regressions:** Re-run full test and build checks after integration.
