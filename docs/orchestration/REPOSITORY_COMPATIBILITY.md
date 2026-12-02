# Repository Compatibility Report — CareerBridge AI

**Evaluation Date:** 2026-12-02  
**Target Host:** Google Antigravity 2.0 Desktop / IDE (`v2.37.0.0`) on Windows 11 (`agy` CLI not installed)  
**Inspection Source:** Cloned read-only into `C:\AI-Tools\` (no installation scripts executed)

---

## 1. Repository Comparison Table

| Criterion | `alexpsz/orchestrate-task-force` | `simota/agent-skills` | `edmret/ed-orchestrate` |
|---|---|---|---|
| **Actual Purpose** | Instruction-only multi-agent orchestration skill for coordinating independent work packages with visible subagents and workspace isolation | Collection of 90 global specialist skills + 3 project-local skills + `nexus` chain orchestrator | Cross-harness role delegation (`ed-orchestrate`, `ed-orchestrate-init`) via Orca CLI |
| **Supported Environments** | Antigravity (IDE & 2.0), Claude Code, Codex Desktop | Claude Code, Codex CLI, Antigravity CLI (`agy`), Gemini CLI / Cursor (secondary) | Claude Code, OpenCode, Antigravity CLI (`agy`), Codex, Gemini CLI |
| **Antigravity Compatibility** | **Full / Native** (dedicated `references/antigravity-profile.md` verified for `invoke_subagent`, `define_subagent`, `send_message`, `manage_subagents`, `Workspace: "branch"/"share"/"inherit"`, Auxiliary Pane) | **Partial / Selective** (`SKILL.md` format works in `.agents/skills/`; `Makefile` uses POSIX `ln -s` targeting `antigravity-cli`; `nexus` references `agy -p` CLI) | **Incompatible / Blocked** (requires `orca` CLI, headless `agy -p --dangerously-skip-permissions`, POSIX symlinks for `.ai-memory/`) |
| **Dependencies** | None (instruction-only Markdown) | None for individual `SKILL.md` files; `Makefile` requires GNU `make` + POSIX shell + symlinks | `orca` CLI (`orca-cli`, `orchestration` skills), `python3`, optional `engram` & `laya` |
| **Required CLI Tools** | None beyond Antigravity built-in tools | None if selectively copied into `.agents/skills/` | `orca`, `agy` / `claude` / `opencode` / `codex` |
| **Required MCP Servers** | None | None (some optional skills like `frame` use Figma MCP if present) | None (optional Engram) |
| **Agent / Skill / Workflow Definitions** | 1 core skill (`SKILL.md`), 6 reference adapters/guides, `plugin.json`, `evals/` | 90 global skills (`<name>/SKILL.md`), 3 project-local (`orbit`, `lore`, `darwin`), `_common/`, `_templates/` | 2 skills (`ed-orchestrate`, `ed-orchestrate-init`), Python validators, graph/Laya/Engram references |
| **Known Limitations on Windows / Antigravity** | Antigravity lacks arbitrary sidebar section creation tools; subagents group natively under the active conversation's Auxiliary Pane | Full 90-skill install bloats context budget and overlaps with globally installed `agent-skills` (Addy Osmani); `make link` fails on native Windows without bash/symlinks | Cannot run without `orca` binary and `agy` CLI; headless `agy` requires `--dangerously-skip-permissions`; POSIX `ln -s` / `readlink -f` assumptions |
| **Conflicts with Other Repos** | None | Overlaps with global `agent-skills` (Addy Osmani) if all 90 skills are installed; `rally`/`nexus` spawning overlaps with `orchestrate-task-force` if not bounded | Duplicates `orchestrate-task-force` orchestration; modifies `AGENTS.md`, `CLAUDE.md`, `.gemini/settings.json` |
| **Security Implications** | **Low** — explicitly preserves host permissions, forbids escalating denied actions to subagents, forbids `kill_all` | **Low** — markdown instructions only (when `Makefile` and untrusted scripts are not blindly executed) | **Medium/High** — proposes `--dangerously-skip-permissions` for headless `agy`, writes user-global settings, adds external `orca` execution layer |
| **Installation Decision** | **INSTALL** (Primary Orchestration Skill in `.agents/skills/orchestrate-task-force`) | **SELECTIVE INSTALL** (Copy only high-value, non-duplicative specialist skills + `nexus` planning patterns into `.agents/skills/`) | **DO NOT INSTALL** (Blocked by missing `orca`/`agy` CLIs and duplicates primary orchestration) |

---

## 2. Detailed Repository Findings

### 2.1 `alexpsz/orchestrate-task-force`
- **Why Install:** It is specifically engineered for Google Antigravity 2.0 Desktop and IDE (`references/antigravity-profile.md`), using Antigravity's actual runtime tools (`invoke_subagent`, `define_subagent`, `send_message`, `manage_subagents`) and workspace isolation modes (`branch`, `share`, `inherit`). It requires zero external binaries, zero background daemons, and zero global config changes.

### 2.2 `simota/agent-skills`
- **Why Selective Install Only:** Installing all 90 skills would exceed practical skill discovery budgets and duplicate general engineering skills already installed globally in `C:\Users\samjo\.gemini\config\plugins\agent-skills` (Addy Osmani's 26-skill pack).
- **Selected Components for CareerBridge AI:**
  1. `nexus` — Chain classification, minimum-viable-chain planning, and verification gates (adapted so execution uses `orchestrate-task-force` / Antigravity `invoke_subagent` rather than `agy -p`).
  2. `gateway` — REST/OpenAPI contract design and breaking-change checks (Node.js/Express API contracts).
  3. `schema` — Database schema, indexing, and migration design (MongoDB/Mongoose data modeling).
  4. `artisan` — Production React/Vite/Tailwind frontend engineering.
  5. `builder` — Type-safe backend/service implementation.
  6. `oracle` — AI/LLM architecture, prompt engineering, output validation, and safety guardrails (Gemini API resume analysis & job matching).
  7. `radar` — Unit/integration test authoring and test-data fixtures.
  8. `sentinel` — SAST / input validation / auth & OWASP security review.
  9. `judge` — Multi-axis code review and AI hallucination detection.
  10. `scribe` — Technical specifications, API docs, and README/setup documentation.
- **Excluded:** `orbit`, `lore`, `darwin` (project-local repo-self-modification skills), `rally` (Claude Code Agent Teams / Codex CLI spawner), mobile/native/video/slide skills (`native`, `cue`, `stage`, `muse`, `pixel`, etc.), and duplicate general skills.

### 2.3 `edmret/ed-orchestrate`
- **Why Excluded:**
  1. **Missing Required Dependencies:** Hard-depends on `orca` CLI (`orca skills get orca-cli`) and `agy` CLI (`agy -p ... --dangerously-skip-permissions`), neither of which is installed.
  2. **Environment Mismatch:** Built around POSIX symlinks (`ln -s` for `.ai-memory/`), bash scripts, and headless CLI worker loops rather than Antigravity 2.0's native `invoke_subagent` / `Workspace: "branch"` runtime.
  3. **Security & Maintenance Cost:** Requires `--dangerously-skip-permissions` for headless `agy` workers, plus optional Engram/Laya services, adding unnecessary operational and security overhead.
  4. **Duplication:** Duplicates `orchestrate-task-force` without offering any usable benefit in this Antigravity 2.0 Desktop environment.
