---
name: workflow-feature
description: >-
  Workflow B (Feature Development): Break down a CareerBridge AI feature into owned tasks,
  delegate to specialist subagents, verify tests, and review outputs.
---

# Workflow B: Feature Development

Use this workflow to implement a bounded feature across one or more layers.

## Steps

1. **Task Breakdown:** Master Orchestrator defines acceptance criteria, shared contracts, and file ownership per `docs/orchestration/AGENT_OWNERSHIP.md`.
2. **Delegate Independent Tasks:** Dispatch specialist subagents (`invoke_subagent` with `TypeName: "self"`, `Workspace: "branch"` if Git is initialized or strictly disjoint `inherit` scopes).
3. **Implement & Test:** Each specialist implements only within its write scope, runs unit tests (`npm.cmd test`), and returns a structured Completion Report (`docs/orchestration/INTEGRATION_PROTOCOL.md`).
4. **Master Review:** Verify changed files stay in scope, confirm observed test outputs, and send targeted corrections via `send_message` if any item is incomplete.
5. **Hand Off to QA:** Proceed to `/workflow-qa` before marking the feature complete.
