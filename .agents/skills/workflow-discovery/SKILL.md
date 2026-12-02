---
name: workflow-discovery
description: >-
  Workflow A (Project Discovery): Inspect the CareerBridge AI repository, map architecture
  and dependencies, identify risks, and propose an implementation plan before coding.
---

# Workflow A: Project Discovery

Use this workflow at the start of a milestone or unfamiliar area.

## Steps

1. **Inspect Repository:** Dispatch a read-only **Research & Planning Agent** (`TypeName: "research"`, `Workspace: "inherit"`) to survey existing files, `package.json` manifests, and docs.
2. **Understand Architecture:** Map existing modules, entry points, data models, and API routes.
3. **Identify Dependencies & Risks:** Check runtime/package dependencies, missing environment variables, and integration risks.
4. **Propose Implementation Plan:** Produce an ordered, contract-first plan with explicit agent ownership (`docs/orchestration/AGENT_OWNERSHIP.md`) and acceptance criteria.
5. **Gate:** Present the plan for approval before dispatching implementation workers.
