# Error Response Contract — CareerBridge AI

**Status:** FROZEN (Phase 1)  
**Applies To:** All `/api/v1/*` endpoints and Axios frontend error normalization.

---

## 1. Canonical Error Envelope

Every `4xx` and `5xx` JSON response from the backend MUST use this exact structure:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "details": [
      {
        "field": "body.cgpa",
        "message": "CGPA must be between 0.0 and 10.0"
      }
    ],
    "requestId": "req_01J9X7K2M4P8Q"
  }
}
```

- `success` (`boolean`): Always `false` on errors (`true` on success).
- `error.code` (`string`): Machine-readable canonical error code (see §2).
- `error.message` (`string`): Safe, human-readable summary. Never include stack traces, DB URIs, or API keys.
- `error.details` (`array | null`): Optional field-level validation issues or structured context; `null` or omitted when not applicable.
- `error.requestId` (`string`): Correlation ID generated per request (`X-Request-Id` header or UUID).

---

## 2. Canonical Error Codes & HTTP Status Mapping

| `error.code` | HTTP Status | Trigger / Usage |
|---|---|---|
| `VALIDATION_ERROR` | `400` | Zod schema failure on body, query, params, or invalid `ObjectId` |
| `INVALID_FILE_TYPE` | `400` | Uploaded file is not `application/pdf` or fails `%PDF-` magic-byte check |
| `FILE_TOO_LARGE` | `413` | Uploaded PDF exceeds `5 MB` (`5 * 1024 * 1024` bytes) |
| `PDF_EXTRACTION_FAILED` | `422` | Corrupted, encrypted, or scanned/image-only PDF with insufficient extractable text |
| `UNAUTHORIZED` | `401` | Missing, expired, malformed, or revoked (`tokenVersion` mismatch) JWT |
| `FORBIDDEN` | `403` | Authenticated user lacks required role or resource ownership |
| `NOT_FOUND` | `404` | Requested resource (`User`, `Job`, `Resume`, `Application`, etc.) does not exist |
| `CONFLICT` | `409` | Duplicate email (`E11000`), duplicate job application (`{ jobId, studentId }`), or invalid state transition |
| `UNPROCESSABLE_ENTITY` | `422` | Business rule violation (e.g., applying to closed job, ineligible student if enforced) |
| `RATE_LIMITED` | `429` | Express rate limiter triggered on auth/API endpoints |
| `AI_RATE_LIMITED` | `429` | Upstream Gemini API quota/rate limit exceeded |
| `AI_UNAVAILABLE` | `503` | Gemini API key missing, network timeout, or upstream 5xx outage (non-AI features remain operational) |
| `AI_VALIDATION_ERROR` | `502` | Gemini response failed Zod schema validation even after single repair retry |
| `INTERNAL_ERROR` | `500` | Unhandled server exception (logged server-side with `requestId`; generic message returned) |

---

## 3. Standard Success & Pagination Envelopes

### Single Resource Success
```json
{
  "success": true,
  "data": { ... }
}
```

### Paginated List Success
```json
{
  "success": true,
  "data": [ ... ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 84,
    "totalPages": 5
  }
}
```
- Default `page`: `1` (min `1`)
- Default `limit`: `20` (min `1`, max `100`)
