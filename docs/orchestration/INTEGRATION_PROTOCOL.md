# Integration Protocol — CareerBridge AI

This protocol governs how the Master Orchestrator, Specialist Agents, QA, and Integration Engineer coordinate contracts, parallel execution, handoffs, and verification.

---

## 1. Contract-First Parallelism (Default Mode)

1. **Parallel-First Fan-Out:** Always execute independent workstreams concurrently by dispatching multiple specialist `invoke_subagent` calls in the same turn rather than running specialists sequentially.
2. **Freeze Contracts Before Fan-Out:** Before dispatching Backend, Frontend, or AI Engineers in parallel, the Master Orchestrator (with Integration Engineer / `gateway` / `schema`) freezes:
   - REST endpoints, HTTP methods, request/response JSON schemas, and error codes.
   - Mongoose data models and DTO shapes.
   - AI service input/output TypeScript/JSDoc interfaces and validation schemas.
3. **Disjoint Write Scopes:** Concurrent writers must either:
   - Run in isolated `Workspace: "branch"` clones (Git is initialized), **or**
   - Hold strictly non-overlapping directory/file write scopes under `Workspace: "inherit"`.

---

## 2. Mandatory Task Dispatch Contract

Every `invoke_subagent` prompt from the Master Orchestrator must include:
1. **Role & Scope:** Logical agent role and exact writable paths.
2. **Forbidden Paths:** Explicit list of paths the agent must not modify.
3. **Contract Reference:** Frozen API/schema/interface definitions.
4. **Acceptance Criteria:** Concrete, testable requirements.
5. **Required Checks:** Exact tests/linters/builds to run before reporting completion.

---

## 3. Structured Completion Report (Required from Every Worker)

Every specialist agent must end its final message with this exact structure:

```markdown
## Completion Report
- **Role:** <Agent Role>
- **Status:** COMPLETE | PARTIAL | BLOCKED
- **Changed Files:** <list of created/modified files, or "None">
- **Tests / Checks Executed:** <exact commands and observed pass/fail counts>
- **Contract Compliance:** <confirmed or deviations noted>
- **Unresolved Issues / Risks:** <none, or explicit list>
```

---

## 4. Verification & Rejection Rules

- **No Self-Certification:** An agent claiming "tests pass" without pasting or reporting observed command output is treated as **UNVERIFIED**.
- **Incomplete Work Detection:** The Master Orchestrator checks:
  1. `Status` is `COMPLETE` (not `PARTIAL`/`BLOCKED`).
  2. `Changed Files` stay strictly within the agent's assigned ownership.
  3. `Tests / Checks Executed` actually ran after the final edit.
- **Recovery on Failure / Incomplete Output:**
  1. Send a targeted correction via `send_message(Recipient: <conversationId>, Message: ...)` to the existing owner (never spawn a duplicate writer over an active owner).
  2. If a worker is unresponsive or errored, inspect the workspace state first, terminate the failed worker if needed (`manage_subagents(Action: "kill", ConversationIds: [...])`), and re-dispatch with narrowed scope.

---

## 5. Integration & QA Gate

Before any milestone is approved:
1. **QA & Security Engineer** independently inspects changed files, runs unit/integration/build checks, and checks security rules (no exposed keys, input validation, AI output validation).
2. **Integration Engineer** validates shared contracts, backend-frontend wiring, and end-to-end workflows without overwriting unrelated files.
3. **Master Orchestrator** approves the milestone only after all gates pass.
