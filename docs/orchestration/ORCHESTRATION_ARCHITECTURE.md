# Orchestration Architecture — CareerBridge AI

This architecture adapts the three-layer multi-agent model to **Google Antigravity 2.0** (`v2.37.0.0`) on Windows 11, using only verified native runtime capabilities.

---

## 1. Layer 1 — Master Orchestrator

- **Runtime Identity:** The primary Antigravity coordinator session, guided by root `AGENTS.md` and `.agents/skills/orchestrate-task-force/SKILL.md` (+ `references/antigravity-profile.md`).
- **Native Control Primitives:**
  - `define_subagent` — registers custom specialist roles (`EnableWriteTools`, `EnableMCPTools`, `EnableSubagentTools`, `SystemPrompt`).
  - `invoke_subagent` — dispatches isolated specialist workers (`TypeName`, `Role`, `Prompt`, `Workspace`: `"inherit" | "branch" | "share"`, `Model`).
  - `send_message` — sends follow-up corrections or revised requirements to an existing worker's `conversationId`.
  - `manage_subagents` — inspects live worker states (`list`) or terminates completed owned workers (`kill` — never routine `kill_all`).
  - `run_workflow` — optional Python orchestration for large fan-outs when needed.
- **Core Responsibilities:**
  1. Understand project objectives and decompose work into independent, contract-bound tasks for **parallel-first execution**.
  2. Freeze shared API/data contracts **before** parallel execution.
  3. Assign explicit, non-overlapping file ownership per task and dispatch independent specialists **concurrently in a single turn** via `invoke_subagent`.
  4. Monitor reactive worker completions (no polling/sleeping) and reject stale or incomplete outputs.
  5. Coordinate independent QA verification and Integration validation before approving milestones.

---

## 2. Layer 2 — Task Planning & Specialist Skills

Skills are installed in `.agents/skills/<name>/SKILL.md` (workspace-scoped, progressive disclosure, slash-command invocable via `/<name>`), keeping third-party skills cleanly separated from project rules in `AGENTS.md`.

### Primary Orchestration Skill
- `orchestrate-task-force` (from `alexpsz/orchestrate-task-force`) — governs subagent dispatch, workspace isolation (`branch` / `share` / `inherit`), Auxiliary Pane tracking, and recovery.

### Task Planning & Specialist Skills (from `simota/agent-skills`, selected subset)
| Skill | Domain | CareerBridge AI Role |
|---|---|---|
| `nexus` | Chain planning & delivery | Classifies multi-domain tasks and designs minimum-viable specialist chains (executed via Antigravity `invoke_subagent`) |
| `gateway` | API Engineering | OpenAPI/REST contract design, versioning, breaking-change checks |
| `schema` | Data Modeling | MongoDB/Mongoose schemas, indexes, validation rules |
| `builder` | Backend Engineering | Type-safe Node.js/Express service and API implementation |
| `artisan` | Frontend Engineering | Production React, Vite, Tailwind CSS, routing, state |
| `oracle` | AI Engineering | Gemini API integration, prompt design, output validation, AI safety guardrails |
| `radar` | Testing | Unit/integration tests, test-data factories, flaky-test prevention |
| `sentinel` | Security | SAST, input validation, auth/JWT hardening, OWASP checks |
| `judge` | Code Review | Multi-axis code review, bug/hallucination detection |
| `scribe` | Documentation | Architecture specs, API docs, setup/testing guides |

*(These complement the globally installed Addy Osmani `agent-skills` plugin without duplicating all 90 skills.)*

### Reusable Workflow Skills (Antigravity-native)
Because `.agents/workflows/*.md` is deprecated in Antigravity, reusable workflows A–F are implemented as first-class skills in `.agents/skills/`:
- `workflow-discovery` (Workflow A: Project Discovery)
- `workflow-feature` (Workflow B: Feature Development)
- `workflow-parallel` (Workflow C: Parallel Development)
- `workflow-qa` (Workflow D: QA Verification)
- `workflow-integration` (Workflow E: Integration)
- `workflow-release` (Workflow F: Release Readiness)

---

## 3. Layer 3 — Specialist Agents (Logical Roles)

Antigravity does not pre-register these 7 names globally; instead, the Master Orchestrator instantiates them per session via `define_subagent` (or `invoke_subagent` with `TypeName: "self"` for writers and `TypeName: "research"` for read-only roles) using the role prompts and ownership boundaries defined in [AGENT_OWNERSHIP.md](file:///c:/Users/samjo/Downloads/projedct/docs/orchestration/AGENT_OWNERSHIP.md).

| # | Logical Role | Subagent Mode | Workspace Mode | Primary Skills |
|---|---|---|---|---|
| 1 | **Backend Engineer** | `self` (or `define_subagent` w/ write) | `branch` (or disjoint `inherit`) | `builder`, `gateway`, `schema`, `radar` |
| 2 | **Frontend Engineer** | `self` (or `define_subagent` w/ write) | `branch` (or disjoint `inherit`) | `artisan`, `radar` |
| 3 | **AI Engineer** | `self` (or `define_subagent` w/ write) | `branch` (or disjoint `inherit`) | `oracle`, `radar` |
| 4 | **QA & Security Engineer** | `research` (audit) / `self` (tests) | `inherit` (read) / `branch` (test fixes) | `radar`, `sentinel`, `judge` |
| 5 | **Integration Engineer** | `self` (or `define_subagent` w/ write) | `inherit` (after branch validation) / `branch` | `gateway`, `judge`, `radar` |
| 6 | **Documentation Engineer** | `self` (or `define_subagent` w/ write) | `branch` (or disjoint `inherit`) | `scribe` |
| 7 | **Research & Planning Agent** | `research` (read-only) | `inherit` | `nexus`, `gateway`, `schema` |

---

## 4. Workspace Isolation & Parallel Dispatch Strategy

- **Default Parallel Execution:** Multi-part tasks (spanning Backend, Frontend, AI, QA/Security, Docs, or independent feature slices) **must** fan out concurrently across multiple `invoke_subagent` workers in the same turn rather than executing sequentially. Only truly single-file or strictly dependent tasks run sequentially.
- **Git Branch Isolation:** Git is initialized in this workspace. Concurrent writers should use `Workspace: "branch"` (isolated clone) when touching adjacent areas, or strictly disjoint write scopes under `Workspace: "inherit"` per [AGENT_OWNERSHIP.md](file:///c:/Users/samjo/Downloads/projedct/docs/orchestration/AGENT_OWNERSHIP.md), merging/integrating only after QA/Integration validation.
- **Read-Only Roles:** Research, Planning, and read-only QA audits use `TypeName: "research"` with `Workspace: "inherit"` and may also run in parallel.
