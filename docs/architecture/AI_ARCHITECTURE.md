# CareerBridge AI — AI Systems Architecture & Contracts

**Status:** Frozen Contract (Phase 1)  
**Owner:** Agent D — AI Systems Architect  
**Implementation Owner (Phase 2+):** AI Engineer (`backend/src/services/ai/**`, `backend/tests/ai/**`)  
**Consumers:** Backend Engineer (`backend/src/controllers/**`, `backend/src/routes/**`), Integration Engineer (`shared/**`), QA & Security Engineer (`tests/**`)

---

## 1. Guiding Principles & Compliance

All AI components in CareerBridge AI strictly adhere to `AGENTS.md` (Sections 1, 3, and 4):
1. **Server-Side Only:** All Gemini API calls execute exclusively on the backend. `GEMINI_API_KEY` must never be exposed to frontend code, client bundles, API responses, or logs.
2. **Strict Grounding:** Resume extraction must ground every claim strictly in the provided resume text. Missing fields must remain `null` (scalars) or `[]` (arrays)—never fabricated or inferred.
3. **Deterministic Eligibility First:** Hard placement eligibility rules (CGPA, branch, backlogs, graduation year, explicit requirements) are evaluated deterministically in code before any AI scoring. An ineligible candidate can never be promoted by a high AI score.
4. **Bias & Fairness:** Protected personal characteristics (age, gender, race, ethnicity, religion, nationality, marital status, photo) are stripped before AI matching/scoring and explicitly excluded from prompts and weights.
5. **Schema-Validated Outputs:** Every Gemini response is parsed and validated with Zod schemas before persistence or API return.
6. **Graceful Degradation:** When Gemini is unavailable, rate-limited, or returns invalid output, non-AI placement workflows (profile management, job CRUD, applications, deterministic eligibility filtering) continue uninterrupted.

---

## 2. Resume Processing Pipeline

```
[PDF Upload (Multipart)]
        │
        ▼
1. Transport & File Validation
   - Allowed MIME: application/pdf
   - Max file size: 5 MB (5 * 1024 * 1024 bytes)
   - Magic-byte check: Buffer starts with "%PDF-" (0x25 0x50 0x44 0x46 0x2D)
        │ (fail -> 400 INVALID_FILE_TYPE / FILE_TOO_LARGE)
        ▼
2. PDF Text Extraction (pdf-parse)
   - Extract raw text with page/timeout guard
   - Scanned/Image PDF check: non-whitespace char count >= 50
        │ (fail -> 422 EMPTY_OR_SCANNED_PDF / PDF_PARSE_FAILED)
        ▼
3. Text Normalization & Sanitization
   - Normalize Unicode (NFKC)
   - Strip null bytes (\x00) and non-printable control chars (preserve \n, \t)
   - Collapse >2 consecutive newlines and redundant horizontal spaces
   - Enforce max character budget (e.g., 24,000 chars) with explicit truncation flag
   - Redact/strip obvious PII headers if configured for matching
        │
        ▼
4. Gemini Structured Extraction
   - Invoke AIProvider.generateStructuredJSON(...) with ResumeAnalysisSchema
   - Post-validate with Zod + grounding checks
   - Persist rawText + structured analysis + aiAnalysisStatus ("completed" | "failed")
```

### Pipeline Error Codes
| Code | HTTP Status | Trigger |
|---|---|---|
| `INVALID_FILE_TYPE` | `400` | MIME type is not `application/pdf` or magic bytes do not match `%PDF-` |
| `FILE_TOO_LARGE` | `400` | File exceeds 5 MB limit |
| `EMPTY_OR_SCANNED_PDF` | `422` | Extracted text has fewer than 50 non-whitespace characters |
| `PDF_PARSE_FAILED` | `422` | Corrupted or encrypted PDF cannot be parsed |
| `AI_UNAVAILABLE` | `503` (or degraded) | Gemini API timeout, network error, or 429/503 after retry |
| `AI_OUTPUT_INVALID` | `502` (or degraded) | Gemini response failed Zod validation after max 1 repair attempt |

---

## 3. Server-Side Gemini Provider Abstraction (`backend/src/services/ai/`)

### 3.1 Module Layout
```text
backend/src/services/ai/
├── interfaces.ts        # Frozen TypeScript interfaces & DTO types (readable by Backend Engineer)
├── schemas.ts           # Zod schemas for all AI inputs/outputs
├── errors.ts            # Typed AI error hierarchy
├── geminiClient.ts      # Server-side @google/genai wrapper + retry/timeout + MockAIProvider
├── prompts.ts           # Versioned, bias-free, grounded prompt templates
├── resumeParser.ts      # PDF validation, pdf-parse extraction, normalization, Gemini analysis
├── jobMatcher.ts        # Layer 1 deterministic gate + Layer 2 weighted scoring
├── skillGapAnalyzer.ts  # Deterministic skill diff + AI learning recommendations
└── index.ts             # Public barrel exports for backend controllers
```

### 3.2 Provider Interface Contract (`interfaces.ts`)
```typescript
export interface AIGenerationOptions {
  temperature?: number;       // Default: 0.1 for extraction/scoring determinism
  maxOutputTokens?: number;   // Bounded per operation
  timeoutMs?: number;         // Default: 15000 ms
}

export interface AIProvider {
  readonly providerName: string;
  isAvailable(): boolean;
  generateStructuredJSON<T>(
    systemPrompt: string,
    userPrompt: string,
    schema: ZodType<T>,
    options?: AIGenerationOptions
  ): Promise<T>;
}
```

### 3.3 Provider Configuration & Resilience
- **Environment Variables (Server-Only):**
  - `GEMINI_API_KEY`: Required for live AI calls. If absent, `geminiClient.isAvailable()` returns `false` and services degrade gracefully without crashing server startup.
  - `GEMINI_MODEL`: Default `gemini-2.5-flash`.
  - `AI_REQUEST_TIMEOUT_MS`: Default `15000`.
- **Retries:** At most 2 retries with exponential backoff + jitter on transient `429` (rate limit) or `503` (service unavailable). No retry on `400`/`401`/`403`.
- **Testability:** Unit and integration tests inject `MockAIProvider` implementing `AIProvider` so tests never call production Gemini endpoints or require production credentials.

### 3.4 Typed Error Hierarchy (`errors.ts`)
- `AIServiceError` (base class with `code`, `retryable`, `cause`)
- `ResumeExtractionError` (`INVALID_FILE_TYPE`, `FILE_TOO_LARGE`, `EMPTY_OR_SCANNED_PDF`, `PDF_PARSE_FAILED`)
- `AIUnavailableError` (missing key, timeout, network, 5xx)
- `AIRateLimitError` (429 exhausted)
- `AIValidationError` (JSON parse or Zod schema failure after repair attempt)

---

## 4. AI Resume Analysis Contract

### 4.1 Grounding & Anti-Fabrication Rules
- Every extracted field must come directly from the normalized resume text.
- If a field (e.g., `cgpa`, `graduationYear`, `company`, `duration`) is not explicitly stated in the resume text, it **must** be `null` (for scalars) or `[]` (for lists).
- Certifications, degrees, and job titles must never be extrapolated from project descriptions or inferred.
- Protected attributes (age/DOB, gender, race, religion, nationality, marital status) must never be extracted or included in the output schema.

### 4.2 Output Schema (`ResumeAnalysisResult`)
```typescript
export interface ResumeEducationItem {
  institution: string | null;
  degree: string | null;
  branch: string | null;
  graduationYear: number | null;
  cgpa: number | null;
  percentage: number | null;
}

export interface ResumeExperienceItem {
  role: string | null;
  company: string | null;
  duration: string | null;
  highlights: string[];
}

export interface ResumeProjectItem {
  title: string | null;
  description: string | null;
  technologies: string[];
}

export interface ResumeAnalysisResult {
  schemaVersion: "1.0";
  extractedAt: string; // ISO-8601
  candidateSummary: string | null;
  education: ResumeEducationItem[];
  skills: {
    technical: string[];
    toolsAndFrameworks: string[];
    soft: string[];
  };
  experience: ResumeExperienceItem[];
  projects: ResumeProjectItem[];
  certifications: string[];
  achievements: string[];
  totalExperienceMonths: number | null;
  groundingWarnings: string[];
}
```

---

## 5. Deterministic + Explainable Job Matching Methodology

Job matching operates as a strict **two-layer pipeline**. Layer 1 always executes deterministically in code. Layer 2 produces a transparent 0–100 score and explanation.

### 5.1 Layer 1: Deterministic Eligibility Gate (Pure Code)
Evaluates authoritative student profile & verified academic data against job requirements:

| Criterion | Deterministic Check | Failure Behavior |
|---|---|---|
| **Minimum CGPA** | `student.cgpa !== null && student.cgpa >= job.minCgpa` (when `job.minCgpa != null`) | `passed: false`, reason: `"CGPA {actual} is below minimum required {minCgpa}"` (or `"CGPA not provided"`) |
| **Allowed Branch** | `job.allowedBranches.length === 0` OR normalized `student.branch` in normalized `job.allowedBranches` | `passed: false`, reason: `"Branch '{actual}' is not in allowed branches"` |
| **Max Backlogs** | `student.activeBacklogs !== null && student.activeBacklogs <= job.maxBacklogs` (when `job.maxBacklogs != null`) | `passed: false`, reason: `"Active backlogs ({actual}) exceed maximum allowed ({maxBacklogs})"` |
| **Graduation Year** | `job.eligibleGraduationYears.length === 0` OR `student.graduationYear` in `job.eligibleGraduationYears` | `passed: false`, reason: `"Graduation year {actual} is not eligible"` |
| **Mandatory Requirements** | Explicit hard requirements (e.g., work authorization, required degree level, mandatory certification) | `passed: false`, explicit missing requirement reason |

**Non-Override Invariant:**
- If any Layer 1 check fails, `isEligible` is `false` and `ineligibilityReasons` lists every failed criterion.
- Ineligible candidates **must never** be promoted into eligible shortlists regardless of Layer 2 AI score. Shortlist queries and rankings filter/partition on `isEligible === true` first.

### 5.2 Layer 2: Candidate Matching Score (0–100)
Transparent weighted breakdown across four dimensions (each scored `0`–`100`):

| Dimension | Weight | Evaluation Scope |
|---|---|---|
| `skillRelevance` | **0.45** (45%) | Match between candidate skills and `job.requiredSkills` + `job.preferredSkills` |
| `projectRelevance` | **0.25** (25%) | Relevance of projects and tech stack to job domain and responsibilities |
| `experienceRelevance` | **0.20** (20%) | Relevance of internships/work history to role level and domain |
| `educationRelevance` | **0.10** (10%) | Alignment of degree/branch/coursework beyond the minimum gate |

**Formula:**
```text
overallScore = clamp(0, 100, Math.round(
  0.45 * skillRelevance +
  0.25 * projectRelevance +
  0.20 * experienceRelevance +
  0.10 * educationRelevance
))
```

### 5.3 Bias & Fairness Guardrail
Before constructing any matching prompt:
1. **Anonymized Projection:** Build a sanitized `AnonymizedCandidateProfile` containing **only** `branch`, `degree`, `graduationYear`, `cgpa`, `skills`, `projects`, `experience`, `certifications`, and `achievements`.
2. **Explicit Stripping:** `name`, `email`, `phone`, `address`, `age`, `dateOfBirth`, `gender`, `race`, `ethnicity`, `religion`, `nationality`, `maritalStatus`, and `photoUrl` are never passed to the AI provider.
3. **Prompt Guardrail:** System prompt explicitly instructs the model to score solely on job-relevant qualifications and never infer or weight protected personal attributes.

### 5.4 Output Contract (`JobMatchResult`)
```typescript
export interface EligibilityGateCheck {
  criterion: string;
  passed: boolean;
  expected: string;
  actual: string | null;
}

export interface JobMatchResult {
  schemaVersion: "1.0";
  jobId: string;
  studentId: string;
  isEligible: boolean;
  ineligibilityReasons: string[];
  gateChecks: EligibilityGateCheck[];
  overallScore: number; // 0-100; 0 if Layer 2 skipped for ineligible candidates
  breakdown: {
    skillRelevance: number;
    projectRelevance: number;
    experienceRelevance: number;
    educationRelevance: number;
  };
  weights: {
    skillRelevance: 0.45;
    projectRelevance: 0.25;
    experienceRelevance: 0.20;
    educationRelevance: 0.10;
  };
  matchedHighlights: string[];
  gaps: string[];
  explanationSummary: string;
  scoringMode: "ai" | "deterministic_fallback" | "skipped_ineligible";
  evaluatedAt: string; // ISO-8601
}
```

---

## 6. Skill-Gap Analysis Contract

### 6.1 Hybrid Computation
1. **Deterministic Skill Set Diff (Always Runs):**
   - Canonicalize skill strings (lowercase, trimmed, alias-normalized e.g. `js` -> `javascript`, `reactjs` -> `react`).
   - Compute `matchedSkills`, `missingRequiredSkills`, and `missingPreferredSkills` deterministically against `job.requiredSkills` and `job.preferredSkills`.
2. **AI Actionable Recommendations (With Fallback):**
   - When Gemini is available, generate prioritized, concrete learning recommendations (`high` for missing required skills, `medium`/`low` for preferred skills).
   - When Gemini is unavailable, emit deterministic baseline recommendations from the missing skill lists (`analysisMode: "deterministic_fallback"`).

### 6.2 Output Contract (`SkillGapAnalysisResult`)
```typescript
export interface SkillRecommendation {
  skill: string;
  priority: "high" | "medium" | "low";
  rationale: string;
  actionItems: string[];
  estimatedEffort: string | null;
}

export interface SkillGapAnalysisResult {
  schemaVersion: "1.0";
  jobId: string;
  studentId: string;
  matchedSkills: string[];
  missingRequiredSkills: string[];
  missingPreferredSkills: string[];
  readinessLevel: "ready" | "minor_gaps" | "significant_gaps";
  recommendations: SkillRecommendation[];
  analysisMode: "ai" | "deterministic_fallback";
  generatedAt: string; // ISO-8601
}
```

---

## 7. AI Output Validation & Graceful Degradation

### 7.1 Validation & Repair Flow
1. Request JSON output from Gemini (`responseMimeType: "application/json"`).
2. Strip accidental markdown fences (` ```json ... ``` `) and `JSON.parse`.
3. Validate parsed object against the corresponding Zod schema.
4. **Single Repair Attempt:** If `JSON.parse` or `schema.safeParse` fails, send **at most 1** repair prompt containing the validation error summary.
5. If the repair attempt also fails, throw `AIValidationError` and trigger the service's degradation path.

### 7.2 Graceful Degradation Matrix
| Feature | Normal Behavior (Gemini Up) | Degraded Behavior (Gemini Down / Rate-Limited / Invalid) |
|---|---|---|
| **Auth, Profiles, Job CRUD, Applications** | Fully operational | Fully operational (zero dependency on AI) |
| **Resume Upload** | Extracts PDF text + runs Gemini analysis (`aiAnalysisStatus: "completed"`) | Saves PDF & extracted `rawText`, sets `aiAnalysisStatus: "failed"`, allows manual profile editing & retry |
| **Job Matching** | Layer 1 deterministic gate + Layer 2 Gemini weighted score (`scoringMode: "ai"`) | Layer 1 deterministic gate runs normally; Layer 2 uses deterministic keyword/skill overlap (`scoringMode: "deterministic_fallback"`) |
| **Skill-Gap Analysis** | Deterministic skill diff + AI learning plan (`analysisMode: "ai"`) | Deterministic skill diff + structured fallback recommendations (`analysisMode: "deterministic_fallback"`) |

---

## 8. Acceptance Criteria for Phase 2 AI Implementation
1. All modules in `backend/src/services/ai/` implement the exact interfaces and Zod schemas defined above.
2. Unit tests in `backend/tests/ai/` cover:
   - PDF magic-byte, MIME, size, and scanned-PDF rejection.
   - Resume grounding (missing fields stay `null`/`[]`, no hallucinated certs/experience).
   - Layer 1 eligibility gate rejecting ineligible candidates even if Layer 2 score is 100.
   - Protected attribute invariance (identical scores when protected attributes are omitted or varied).
   - Zod validation + single repair retry + graceful fallback when `MockAIProvider` throws `AIUnavailableError` or returns malformed JSON.
