# MCP Configuration Report — CareerBridge AI

**Date:** 2026-12-02

---

## 1. Configuration Files & Preservation

| File | Scope | Existing Entries Preserved | Changes Made |
|---|---|---|---|
| `c:\Users\samjo\Downloads\projedct\.agents\mcp_config.json` | Workspace | N/A (did not exist previously) | Created with `playwright` server entry using `npx.cmd` |
| `C:\Users\samjo\.gemini\config\mcp_config.json` | Global User | `solidcraft` | **Untouched** (no Stitch API key provided yet; no unverified placeholder written) |

---

## 2. Configured Servers

### Playwright MCP (`playwright`)
- **Location:** `.agents/mcp_config.json`
- **Config:**
  ```json
  {
    "mcpServers": {
      "playwright": {
        "command": "npx.cmd",
        "args": ["@playwright/mcp@latest"]
      }
    }
  }
  ```
- **JSON Validation:** Passed (`ConvertFrom-Json` parsed cleanly).
- **CLI Startup Check:** `npx.cmd -y @playwright/mcp@latest --help` executed and printed CLI options cleanly.
- **Session Status:** Requires Antigravity MCP server refresh/restart (`Agent Panel → More options → MCP Servers → Refresh`) to mount tools in the active conversation.

---

## 3. Pending / Excluded Remote MCP Servers

### Google Stitch MCP (`stitch`) — **PENDING AUTHENTICATION**
- **Endpoint:** `https://stitch.googleapis.com/mcp`
- **Why Pending:** No Google Stitch API key (`X-Goog-Api-Key`) or active Stitch MCP Store connection is present yet. Per security rules, no API key was invented and none was placed in `.agents/mcp_config.json`.
- **Manual Action Required:**
  1. Open Antigravity **Agent Panel → More options → MCP Servers** and install/authenticate **Google Stitch** if listed, **OR**
  2. Create a free Stitch API key at `https://stitch.withgoogle.com` (**Settings → API Keys** — do not enable paid GCP billing) and add it to `C:\Users\samjo\.gemini\config\mcp_config.json` (global user config, never project-tracked).

### Figma MCP (`https://mcp.figma.com/mcp`) — **NOT INSTALLED**
- **Reason:** Figma's remote MCP OAuth endpoint enforces a strict client allowlist (VS Code, Cursor, Claude Code, Xcode, Codex) and does not officially support Antigravity as a remote OAuth client. Per Phase E policy, no unofficial proxy or third-party relay was installed.
