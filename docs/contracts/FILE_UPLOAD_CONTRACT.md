# File Upload Contract — CareerBridge AI

**Status:** FROZEN (Phase 1)  
**Resolution Note:** Standardized to **PDF-only** for MVP (resolving earlier PDF/DOCX discrepancy across discovery drafts).

---

## 1. Upload Endpoint & Limits

- **Endpoint:** `POST /api/v1/students/resume`
- **Auth / Role:** Authenticated `student` only
- **Content-Type:** `multipart/form-data`
- **Form Field Name:** `file` (single file per request; optional text field `label` / `setAsPrimary` boolean)
- **Allowed Format:** PDF only (`.pdf`, `application/pdf`)
- **Maximum File Size:** `5 MB` (`5,242,880` bytes)
- **Storage Strategy (MVP):** `multer.memoryStorage()` — process buffer in memory, extract text immediately, never execute or serve uploaded bytes as active HTML/JS. If binary persistence is enabled later, store outside web root with UUID filenames.

---

## 2. Server-Side Validation Pipeline

1. **Multer Size & File Count Gate:** Reject > 5 MB with `413 FILE_TOO_LARGE`; reject missing file or > 1 file with `400 VALIDATION_ERROR`.
2. **MIME & Extension Check:** Require `file.mimetype === 'application/pdf'` and `.pdf` extension (case-insensitive). Reject otherwise with `400 INVALID_FILE_TYPE`.
3. **Magic-Byte Verification:** Inspect the first 5 bytes of `file.buffer` (`buffer.subarray(0, 5).toString('ascii') === '%PDF-'`). Reject spoofed files with `400 INVALID_FILE_TYPE`.
4. **Filename Sanitization:** Strip directory traversal (`../`, `\`, null bytes) and store only a sanitized display name (`originalName`) plus an internal UUID/ObjectId key.
5. **PDF Text Extraction (`pdf-parse`):**
   - Timeout / memory guard around extraction.
   - Normalize whitespace and strip control characters.
   - If extraction throws (corrupted/encrypted PDF) or extracted text is `< 50` non-whitespace characters (likely scanned image PDF), return `422 PDF_EXTRACTION_FAILED` with a clear message instructing the student to upload a text-selectable PDF.
6. **Non-AI Resilience:** Resume upload and text extraction succeed independently of Gemini. If the student requests automatic AI analysis on upload and Gemini is down, the `Resume` record is still saved (`parseStatus: "extracted"`) and AI status is marked `ai_unavailable`.
