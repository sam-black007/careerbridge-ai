# Architecture Decisions & Conflict Resolution — CareerBridge AI

**Date:** 2026-12-02  
**Status:** APPROVED (Phase 1)

---

## 1. Key Architecture Decision Records (ADRs)

| ID | Decision | Rationale |
|---|---|---|
| **ADR-001** | **Modular Monolith (`frontend/` + `backend/` + `shared/`)** | Eliminates microservice/Docker/Redis overhead for the 3-day MVP while preserving clean module boundaries. |
| **ADR-002** | **Stateless Bearer JWT + `tokenVersion` Revocation** | Simpler and more reliable than refresh-token rotation for MVP; `logout` and `password` changes increment `User.tokenVersion` to immediately revoke prior tokens. |
| **ADR-003** | **PDF-Only Resume Upload (`application/pdf`, ≤ 5 MB, `%PDF-` magic bytes, in-memory extraction)** | Resolves earlier PDF/DOCX draft discrepancy; eliminates DOCX parser surface area and disk-path traversal risks. |
| **ADR-004** | **Deterministic Eligibility Gate Separate from AI Ranking** | Hard academic criteria (`minCgpa`, `allowedBranches`, `maxBacklogs`, `graduationYears`) are evaluated deterministically in code. Ineligible candidates always have `isEligible: false` and `overallScore: null`. |
| **ADR-005** | **Server-Side Gemini Abstraction (`backend/src/services/ai/`) with Zod Validation & Graceful Degradation** | Keeps `GEMINI_API_KEY` off the client, validates every AI output against frozen JSON schemas (`AI_OUTPUT_CONTRACT.md`), strips protected personal attributes, and ensures non-AI features work when Gemini is down. |
| **ADR-006** | **Canonical API & Error Envelopes (`/api/v1/*`)** | Standardizes `{ success, data, pagination }` and `{ success: false, error: { code, message, details, requestId } }` across Backend and Frontend. |

---

## 2. Cross-Document Conflicts Resolved in Phase 1

1. **Resume Format (`PDF/DOCX` vs `PDF-only`):** `BACKEND_ARCHITECTURE.md`, `FRONTEND_ARCHITECTURE.md`, and `DATABASE_SCHEMA.md` originally mentioned DOCX alongside PDF, whereas `AI_ARCHITECTURE.md` and `QA_SECURITY_STRATEGY.md` specified PDF-only. **Resolved:** `FILE_UPLOAD_CONTRACT.md` and `DATABASE_SCHEMA.md` are frozen to **PDF-only (`application/pdf`)** for MVP.
2. **JobMatch Field Naming (`failedCriteria` vs `ineligibilityReasons`, `0` vs `null`):** `DATABASE_SCHEMA.md` used `failedCriteria` and `null`, while `AI_ARCHITECTURE.md` used `ineligibilityReasons` and `0`. **Resolved:** `AI_OUTPUT_CONTRACT.md` and `DATABASE_SCHEMA.md` now both use `ineligibilityReasons: string[]` and `overallScore: number | null` (`null` when skipped or AI unavailable).
3. **Auth Token Strategy (Refresh Token vs `tokenVersion`):** `FRONTEND_ARCHITECTURE.md` mentioned optional refresh-token locking while `BACKEND_ARCHITECTURE.md` specified stateless JWT + `tokenVersion`. **Resolved:** `AUTHORIZATION_MATRIX.md` and `API_CONTRACT.md` freeze **Bearer JWT + `tokenVersion` revocation** (no refresh endpoint for MVP).
4. **QA Route Placeholders:** `QA_SECURITY_STRATEGY.md` used `/api/...` placeholders pending API freeze. **Resolved:** All endpoints are frozen under `/api/v1/...` in `API_CONTRACT.md` and `AUTHORIZATION_MATRIX.md`.
