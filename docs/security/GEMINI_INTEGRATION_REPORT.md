# CareerBridge AI — Gemini Integration & Orchestration Report

**Task ID:** `REM-AI-01`
**Date:** 2026-12-03
**Scope:** Backend `@google/genai` integration, `aiOrchestration.service.js` error mapping, graceful degradation, and live Gemini API verification.

---

## 1. Live Gemini Verification Status: PASS

- Verified locally against `backend/.env` (`GEMINI_API_KEY` configured; no credentials logged).
- **Model compatibility fix:** Live API testing against `gemini-2.5-flash` returned HTTP `404` (`models/gemini-2.5-flash is no longer available to new users`). Updated default model to `gemini-3.5-flash-lite` in:
  - `backend/src/env.js`
  - `backend/src/config/env.js`
  - `backend/src/services/ai/geminiClient.js`
  - `backend/.env.example`
- **Controlled Live Smoke Test Results (`gemini-3.5-flash-lite`):**
  - `analyzeResume`: **PASS** (completed with schema-validated structured output).
  - `matchJob`: **PASS** (`overallScore: 66`, `scoringStatus: 'completed'`, `matchedCount: 2`).
  - `analyzeSkillGap`: **PASS** (`status: 'completed'`).

---

## 2. Error-Mapping & Graceful Degradation (`backend/src/services/aiOrchestration.service.js`)

1. Added `mapAiServiceError(err)` to translate `AI_UNAVAILABLE` -> `AiUnavailableError` (503), `AI_RATE_LIMITED` -> `AiRateLimitError` (429), and `AI_VALIDATION_ERROR` -> `AiValidationError` (502).
2. Wrapped `aiModule.analyzeResume(...)` in `try/catch`, persisting `ResumeAnalysis.status` (`'ai_unavailable'` or `'schema_failed'`) before rethrowing the mapped `AppError`.
3. Wrapped `aiModule.matchJob(...)` in `try/catch` so AI unavailability degrades gracefully to `ranking.scoringStatus: 'ai_unavailable'` with `null` scores while preserving deterministic `eligibility`.
4. Wrapped `aiModule.analyzeSkillGap(...)` in `try/catch` with `mapAiServiceError(err)`.

---

## 3. Automated Verification

- `backend/tests/ai/orchestrationWiring.test.js` + `backend/tests/ai/geminiClient.test.js` + `backend/tests/integration/adminAndNotifications.test.js` verify `MockAIProvider`, `503`/`429`/`502` error mapping, and graceful degradation.
