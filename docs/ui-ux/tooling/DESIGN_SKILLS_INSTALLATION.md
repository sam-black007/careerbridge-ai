# Design Skills Installation Report — CareerBridge AI

**Date:** 2026-12-02  
**Target Directory:** `c:\Users\samjo\Downloads\projedct\.agents\skills\`

---

## 1. UI UX Pro Max (`ui-ux-pro-max-cli` v2.15.0)

- **Global CLI Install:** `npm.cmd install -g ui-ux-pro-max-cli` (23 packages added).
- **Project Initialization:** `uipro.cmd init --ai antigravity` (note: `--dry-run` is not supported by `uipro` v2.15.0; `--ai antigravity` installs exclusively into `.agents/skills/ui-ux-pro-max/`).
- **Verified Artifacts:**
  - `.agents/skills/ui-ux-pro-max/SKILL.md` (valid YAML frontmatter: `name: ui-ux-pro-max`)
  - `.agents/skills/ui-ux-pro-max/data/` (bundled styles, palettes, font pairings, UX guidelines)
  - `.agents/skills/ui-ux-pro-max/scripts/search.py`
- **Python 3 Verification:** Ran `python ".agents\skills\ui-ux-pro-max\scripts\search.py" "academic campus placement" --design-system` -> returned structured Minimalism & Swiss Style design system recommendation without modifying any application files.

---

## 2. Google Stitch Design Skills (`C:\AI-Tools\stitch-skills`)

Cloned outside the workspace to `C:\AI-Tools\stitch-skills` and selectively installed **9 compatible skills** (zero name collisions with existing `.agents/skills/`):

| Skill Directory | Frontmatter `name` | Purpose |
|---|---|---|
| `react-components` | `stitch::react-components` | Convert Stitch designs into modular Vite/React components |
| `react-vite-dashboard` | `react-vite-dashboard` | Convert Stitch designs into React + Vite dashboards |
| `shadcn-ui` | `shadcn-ui` | Component discovery, installation, and customization guidance |
| `generate-design` | `stitch::generate-design` | Generate/edit screens from prompts or images (requires Stitch MCP) |
| `manage-design-system` | `stitch::manage-design-system` | Manage Stitch design systems via MCP (requires Stitch MCP) |
| `extract-design-md` | `stitch::extract-design-md` | Extract `DESIGN.md` from frontend source |
| `design-md` | `design-md` | Synthesize semantic `DESIGN.md` from Stitch projects |
| `enhance-prompt` | `enhance-prompt` | Refine vague UI prompts into Stitch-optimized prompts |
| `stitch-loop` | `stitch-loop` | Iterative multi-screen Stitch build loop |

**Excluded:** `react-native`, `remotion`, `code-to-design`, `extract-static-html`, `upload-to-stitch`, `site-md`, `taste-design`, and plugin manifests.
