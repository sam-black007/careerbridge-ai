# Agent File Ownership Matrix — CareerBridge AI

Every task dispatched by the Master Orchestrator **must** declare explicit file ownership. An agent must never modify files outside its assigned write scope.

---

## 1. Ownership Matrix

| Logical Agent | Primary Ownership (Write Scope) | Read Scope | Forbidden Write Scope |
|---|---|---|---|
| **Master Orchestrator** | Global architecture (`AGENTS.md`, `GEMINI.md`, `docs/orchestration/`), task contracts, final approvals | Entire repository | Direct feature implementation when delegated to specialists |
| **Backend Engineer** | `backend/src/**` (excluding `backend/src/services/ai/**`), `backend/tests/**` (excluding AI-specific tests), `backend/package.json` | `shared/`, `docs/`, `backend/src/services/ai/interfaces*` | `frontend/**`, `backend/src/services/ai/**`, `.env*` |
| **Frontend Engineer** | `frontend/src/**`, `frontend/tests/**`, `frontend/index.html`, `frontend/package.json`, Tailwind/Vite config | `shared/`, `docs/api*` | `backend/**`, `.env*` |
| **AI Engineer** | `backend/src/services/ai/**`, `backend/tests/ai/**` | `backend/src/models/**`, `shared/`, `docs/` | `frontend/**`, non-AI routes/controllers in `backend/src/**`, `.env*` |
| **QA & Security Engineer** | `tests/**` (E2E/integration suites), `docs/qa/**`, test configs (with Master approval) | Entire repository | Production `backend/src/**` or `frontend/src/**` (report defects to owner instead of silent patching) |
| **Integration Engineer** | `shared/**` (API/DTO contracts), root integration/workspace scripts, `docker-compose*` / integration configs | Entire repository | Unilateral feature rewrites inside `frontend/src/**` or `backend/src/**` without owner coordination |
| **Documentation Engineer** | `README.md`, `docs/**` (excluding `docs/orchestration/` unless approved) | Entire repository | Application source code (`frontend/src/**`, `backend/src/**`) |
| **Research & Planning Agent** | None (read-only; returns plans/reports in response or designated `docs/plans/` if explicitly authorized) | Entire repository | All application & config files |

---

## 2. Resolving the Backend / AI Engineer Overlap

- `backend/src/services/ai/**` and `backend/tests/ai/**` belong **exclusively** to the **AI Engineer**.
- The **AI Engineer** exposes typed service interfaces (e.g., `resumeParser.analyze(text)`, `jobMatcher.score(profile, job)`), schema validators, and explicit error types.
- The **Backend Engineer** consumes those interfaces from Express routes/controllers and **must not** edit files inside `backend/src/services/ai/**`.
- Any interface change requires a shared contract update approved by the Master Orchestrator / Integration Engineer before either side edits.

---

## 3. Shared Files Protocol

Shared files (`package.json`, lockfiles, `shared/contracts/**`, `.env.example`, `README.md`) have **one designated owner per task**. No two concurrent agents may edit the same shared file simultaneously.
