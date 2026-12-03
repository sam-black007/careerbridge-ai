# CareerBridge AI — Global Project & Orchestration Rules

This file is always active for the CareerBridge AI workspace. All agents (Master Orchestrator and Specialist Subagents) must follow these rules.

---

## 1. Engineering Rules

- **Inspect before modifying:** Read relevant files, schemas, and contracts before editing.
- **Plan before implementation:** Define acceptance criteria and task breakdown before writing code.
- **Define contracts before parallel execution:** Freeze API routes, DTOs, Mongoose schemas, and AI service interfaces before dispatching concurrent writers.
- **Avoid unnecessary dependencies:** Reuse existing packages and standard library features unless a new dependency is justified and approved.
- **Follow existing project conventions:** Match established folder structure, naming, formatting, and error-handling patterns.
- **Use readable, maintainable code:** Keep functions focused, shallow, and well-typed.
- **Validate all inputs:** Validate request payloads, params, query strings, file uploads, and external responses at system boundaries.
- **Handle errors explicitly:** Never swallow exceptions silently; return structured errors.
- **Never report an untested implementation as verified:** Always run the relevant tests/builds after your final edit and report observed results.

---

## 2. Agent Coordination Rules

- **Always prefer parallel execution:** Whenever a task spans multiple independent files, modules, layers (Backend, Frontend, AI, QA/Security, Docs), or research angles, decompose it and dispatch multiple specialist subagents concurrently in a single turn via `invoke_subagent`. Do not serialize independent work.
- **Up to 10 concurrent subagents & Ponytail token optimization:** Dispatch up to 10 independent `invoke_subagent` workers in parallel when needed (subject to live API quota), defaulting workers to `Model: "flash"` or `"flash_lite"` with concise `ponytail`-style prompts and minimal diffs.
- **Every task must have an owner:** No orphan tasks or unowned shared files.
- **Every task must have clear acceptance criteria:** Concrete, verifiable outcomes.
- **Agents must know which files they own:** Follow [AGENT_OWNERSHIP.md](docs/orchestration/AGENT_OWNERSHIP.md) strictly.
- **Agents must not overwrite another agent's work:** Stay within assigned write scope; use `Workspace: "branch"` (Git is initialized) or strictly disjoint paths under `Workspace: "inherit"` for concurrent writers.
- **Shared files require explicit coordination:** Only one designated owner per task may edit shared contracts or manifests.
- **Agents must report changed files:** List every created or modified file in the Completion Report.
- **Agents must report tests executed:** Include exact commands and observed pass/fail counts.
- **Agents must report unresolved issues:** Surface blockers, skipped checks, or risks explicitly.
- **The Master Orchestrator approves integration:** Follow [INTEGRATION_PROTOCOL.md](docs/orchestration/INTEGRATION_PROTOCOL.md) before merging or marking milestones complete.

---

## 3. Security Rules

- **Never expose API keys:** Never print, log, or hardcode secrets (Gemini API keys, MongoDB URIs, JWT secrets).
- **Never commit `.env` files:** Keep `.env` out of version control; maintain `.env.example` with placeholder values only.
- **Never place private API credentials in frontend code:** All Gemini API and database calls must go through the backend.
- **Never use production credentials for testing:** Use local/test databases and mocked or dedicated test credentials.
- **Never execute destructive commands without approval:** No `rm -rf`, database drops, or force-pushes without explicit user approval.
- **Never disable security checks to make tests pass:** Fix the underlying issue instead of bypassing auth, validation, or CORS/CSRF controls.

---

## 4. AI Reliability Rules

- **AI outputs must be validated:** Parse and schema-validate every Gemini API response before persisting or returning it.
- **AI must not invent student qualifications:** Resume extraction and analysis must ground claims strictly in the provided resume text.
- **AI must not invent resume information:** Missing fields must remain null/absent, never fabricated.
- **AI failures must not break non-AI functionality:** Degrade gracefully with explicit error states when the AI service is unavailable or rate-limited.
- **Matching must distinguish mandatory eligibility from ranking scores:** Hard eligibility filters (degree, required skills, location/work authorization) must be evaluated separately from soft ranking/similarity scores.
- **Protected personal characteristics must not influence candidate ranking:** Exclude age, gender, race, religion, nationality, marital status, and similar protected attributes from matching prompts and scoring logic.

---

## 5. Windows Environment Note

- PowerShell execution policy blocks `npm.ps1` by default on this machine. Run npm commands via `npm.cmd` (or `cmd /c npm ...`) instead of altering global PowerShell execution policies.
