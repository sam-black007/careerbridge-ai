# UI/UX Tool Compatibility Report — CareerBridge AI

**Audit Date:** 2026-12-02  
**Host:** Google Antigravity 2.0 (`v2.37.0.0`) on Windows 11 (`Node v26.14.0`, `npm 11.21.3`, `Python 3.12.10`)

---

| Tool / Service | Purpose | Antigravity Compatibility | License / Free Tier | Installation Requirement | Security & Billing Notes | Decision |
|---|---|---|---|---|---|---|
| **UI UX Pro Max** (`ui-ux-pro-max-cli`) | Local design intelligence engine (styles, palettes, fonts, UX guidelines) | **Full** (`uipro.cmd init --ai antigravity` -> `.agents/skills/ui-ux-pro-max/`) | Open-source / Free core | `npm.cmd install -g ui-ux-pro-max-cli` + Python 3 stdlib | Zero network calls at runtime; no API key or billing required | **INSTALLED** |
| **Google Stitch MCP** (`https://stitch.googleapis.com/mcp`) | Remote AI UI/screen generation & design system MCP server | **Supported** (via Antigravity MCP Store or global `~/.gemini/config/mcp_config.json` with `serverUrl` + `X-Goog-Api-Key`) | Free tier at `stitch.withgoogle.com` | User-generated Stitch API key or Antigravity MCP Store auth | Never store API key in tracked `.agents/mcp_config.json`; do not enable paid GCP billing | **PENDING AUTH** (Manual user key/MCP Store login required) |
| **Google Stitch Design Skills** (`google-labs-code/stitch-skills`) | Open-source Agent Skills for Stitch design/build workflows | **Full** (Agent Skills standard `SKILL.md` in `.agents/skills/`) | Open-source (Apache-2.0 / repo license) | Cloned to `C:\AI-Tools\stitch-skills`; 9 compatible skills copied | Community/open-source repo; MCP-dependent skills require Stitch MCP auth | **INSTALLED (9 skills)** |
| **Playwright MCP** (`@playwright/mcp`) | Local browser automation, accessibility snapshot, and screenshot MCP server | **Full** (`.agents/mcp_config.json` via `npx.cmd @playwright/mcp@latest`) | Apache-2.0 / Free | Node.js ≥ 20 (`v26.14.0` present) + Chromium (`chromium-1255` cached) | Local stdio server; no private browser profiles/cookies exposed; requires Antigravity MCP refresh to load in session | **CONFIGURED** (Pending Antigravity MCP refresh for live tool call) |
| **Figma MCP** (`https://mcp.figma.com/mcp`) | Remote Figma design-to-code MCP server | **Not Officially Supported** (Figma remote OAuth endpoint enforces client allowlist: VS Code, Cursor, Claude Code, Xcode, Codex) | Free Starter plan has read limits; write/seat features vary | Would require unofficial proxy or partner plugin | Per Phase E rule: do not use unofficial proxies or third-party credential relays | **NOT INSTALLED** |
| **shadcn/ui** (`https://ui.shadcn.com/`) | Accessible React + Tailwind CSS component toolkit | **Full** (React 18.3.1, Vite 6.0.7, Tailwind CSS 3.4.17 already in `frontend/package.json`) | MIT / Free | `npx.cmd shadcn@latest init` & `add` (deferred to frontend phase) | Not an MCP server; zero frontend code/config modified in this phase | **DOCUMENTED** (Deferred) |
