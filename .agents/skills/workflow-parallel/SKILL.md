---
name: workflow-parallel
description: >-
  Workflow C (Parallel Development): Freeze shared contracts, dispatch independent
  CareerBridge AI specialists concurrently, monitor progress, resolve conflicts, and integrate.
---

# Workflow C: Parallel Development

Use this workflow when Backend, Frontend, AI, and/or Documentation work can proceed concurrently.

## Steps

1. **Freeze Shared Contracts:** Master + Integration Engineer (`gateway`, `schema`) lock API endpoints, DTOs, Mongoose models, and AI service interfaces before fan-out.
2. **Identify Independent Tasks:** Verify zero write-scope overlap per `docs/orchestration/AGENT_OWNERSHIP.md`.
3. **Delegate Concurrently:** Dispatch independent subagents (`Workspace: "branch"` when Git is initialized; otherwise strictly disjoint paths).
4. **Monitor Progress:** Wait for reactive completion messages (never poll/sleep). Track subagents in the Auxiliary Pane.
5. **Resolve Conflicts:** Route interface mismatches through the Integration Engineer and message existing owners via `send_message`.
6. **Integrate:** Merge/land verified outputs via `/workflow-integration` and verify with `/workflow-qa`.
