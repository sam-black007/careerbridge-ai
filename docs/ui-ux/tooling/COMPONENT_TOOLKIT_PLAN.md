# Component Toolkit Plan (`shadcn/ui`) — CareerBridge AI

**Date:** 2026-12-02  
**Status:** Documented & Deferred (No `shadcn init` or frontend changes executed in this setup phase)

---

## 1. Stack Compatibility

Verified against `frontend/package.json` and `frontend/tailwind.config.js`:
- **React:** `^18.3.1` (Compatible)
- **Vite:** `^6.0.7` (Compatible)
- **Tailwind CSS:** `^3.4.17` (Compatible)
- **Icons:** `lucide-react` `^0.469.0` (Already installed; standard icon library for `shadcn/ui`)

---

## 2. Deferred Installation Strategy (When Frontend Polish Phase Is Approved)

1. Ensure path alias (`@/*` -> `./src/*`) is configured in `frontend/vite.config.js` and `frontend/jsconfig.json`.
2. Run inside `frontend/`:
   ```powershell
   npx.cmd shadcn@latest init
   ```
   Select **New York** or **Default** style, **Slate** base color (matching `FRONTEND_ARCHITECTURE.md` academic palette), and CSS variables (`yes`).
3. Install only needed accessible Radix-backed primitives:
   ```powershell
   npx.cmd shadcn@latest add button card badge table dialog sheet tabs input label select alert skeleton
   ```

---

## 3. Alignment with UI UX Pro Max & Design System

- Map `UI UX Pro Max` / `DESIGN.md` tokens (`--primary`, `--background`, `--foreground`, `--border`) to `frontend/src/index.css` CSS variables so `shadcn/ui` components inherit the exact academic slate/indigo theme with WCAG AA contrast and keyboard focus rings.
