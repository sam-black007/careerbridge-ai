# CareerBridge AI — Database Schema Contract (`DATABASE_SCHEMA.md`)

**Status:** Frozen (Phase 1 Contract)  
**Database:** MongoDB Atlas  
**ODM:** Mongoose (v8.x)  
**Owner:** Database Architect (Agent C) — changes require Master Orchestrator / Integration Engineer approval.

---

## 1. Global Schema & Modeling Conventions

1. **Identity & Reference Convention (`User._id` as Primary Actor Key):**
   - `StudentProfile` and `RecruiterProfile` maintain a strict `1:1` relationship with `User` via a unique `userId` (`ObjectId`, `ref: 'User'`).
   - All transactional and domain collections (`Job`, `Resume`, `ResumeAnalysis`, `JobMatch`, `Application`, `Notification`, `AuditLog`) reference `User._id` for `studentId`, `recruiterId`, `actorId`, and `recipientId`. This allows Express auth middleware (`req.user.id`) to enforce ownership checks without extra profile-lookup queries.
2. **Timestamps:**
   - All collections enable Mongoose `{ timestamps: true }` (`createdAt`, `updatedAt` in UTC `Date`), except `AuditLog` which is append-only (`createdAt` only, `updatedAt: false`).
3. **Soft Delete & Archival:**
   - Mutable domain collections (`User`, `StudentProfile`, `RecruiterProfile`, `Job`, `Resume`, `Application`) use `isDeleted: { type: Boolean, default: false, index: true }`, `deletedAt: { type: Date, default: null }`, and `deletedBy: { type: ObjectId, ref: 'User', default: null }`.
   - Hard deletes are prohibited on audit-sensitive records (`Application`, `AuditLog`, `ResumeAnalysis`, `Job`).
   - Queries in application services must filter `{ isDeleted: false }` by default unless explicitly querying archived/admin views.
4. **Security & AI Reliability Invariants (per `AGENTS.md`):**
   - Sensitive fields (`passwordHash`, `refreshTokenHash`, `resetTokenHash`) must set `select: false` in Mongoose and be stripped in `toJSON` / `toObject` transforms.
   - AI-generated documents (`ResumeAnalysis`, `JobMatch`) must be schema-validated before persistence, never fabricate missing resume data (missing fields remain `null` or `[]`), and never store or score protected personal characteristics (age, gender, race, religion, nationality, marital status).
   - `JobMatch` strictly separates deterministic **hard eligibility** (`eligibility.isEligible`, `eligibility.failedCriteria`) from **soft AI ranking** (`ranking.overallScore`).

---

## 2. Entity-Relationship Overview

```text
User (1) ────── (0..1) StudentProfile
User (1) ────── (0..1) RecruiterProfile

User [student] (1) ────── (0..N) Resume (1) ────── (0..1) ResumeAnalysis
User [student] (1) ────── (0..N) JobMatch (N) ────── (1) Job
User [student] (1) ────── (0..N) Application (N) ────── (1) Job
Application (N) ────── (1) Resume (snapshot of resume version used)

User [recruiter] (1) ────── (0..N) Job
User [recipient] (1) ────── (0..N) Notification
User [actor]     (1) ────── (0..N) AuditLog
```

---

## 3. Collection Specifications

---

### 3.1 `User` (Collection: `users`)

Core authentication, identity, role assignment, and account lifecycle record.

#### Fields

| Field | Type | Required | Default / Enum | Validation & Constraints |
|---|---|---|---|---|
| `_id` | `ObjectId` | Auto | — | Primary key |
| `email` | `String` | Yes | — | Lowercase, trimmed, valid email regex, max 254 chars |
| `passwordHash` | `String` | Yes | — | `select: false`; bcrypt/argon2 hash (never plaintext) |
| `role` | `String` | Yes | Enum: `['student', 'recruiter', 'admin']` | Immutable after creation (except by `admin` via audited action) |
| `fullName` | `String` | Yes | — | Trimmed, 2–120 chars |
| `isActive` | `Boolean` | Yes | `true` | Active/suspended account flag checked by `authenticate` and Admin |
| `tokenVersion` | `Number` | Yes | `0` | Integer `>= 0`; incremented on `/logout` and `/password` to revoke prior JWTs |
| `status` | `String` | Yes | `'active'`; Enum: `['pending_verification', 'active', 'suspended', 'deactivated']` | Account state |
| `isEmailVerified` | `Boolean` | Yes | `false` | — |
| `emailVerificationTokenHash` | `String` | No | `null` | `select: false` |
| `passwordResetTokenHash` | `String` | No | `null` | `select: false` |
| `passwordResetExpiresAt` | `Date` | No | `null` | `select: false` |
| `lastLoginAt` | `Date` | No | `null` | Updated on successful auth |
| `isDeleted` | `Boolean` | Yes | `false` | Soft-delete flag |
| `deletedAt` | `Date` | No | `null` | Set when `isDeleted = true` |
| `deletedBy` | `ObjectId` | No | `null` | `ref: 'User'` |
| `createdAt` | `Date` | Auto | — | Mongoose timestamp |
| `updatedAt` | `Date` | Auto | — | Mongoose timestamp |

#### Indexes & Uniqueness
- `{ email: 1 }` — **Unique** (partial filter: `{ isDeleted: false }` so deactivated/deleted emails can be re-registered if needed, or global unique if policy forbids reuse; recommended: global unique `{ email: 1 }` with `unique: true`).
- `{ role: 1, status: 1, isDeleted: 1 }` — Compound index for admin user-management filtering.

#### Ownership & Access Rules
- **Create:** Public registration (`student`, `recruiter` only); `admin` accounts created only via seed/admin-only endpoint.
- **Read:** User reads own record (excluding `select: false` fields); `admin` reads any user.
- **Update:** User updates own `fullName` / password; only `admin` updates `role` or `status` (`suspended`/`active`).
- **Delete:** User can self-deactivate (`status: 'deactivated'`, `isDeleted: true`); `admin` can soft-delete.

#### Lifecycle & Soft-Delete
- Soft-deleting a `User` cascades asynchronously (or via service transaction) to mark their `StudentProfile` / `RecruiterProfile` `isDeleted: true`, close active `Job`s (if recruiter), and withdraw open `Application`s (if student).

---

### 3.2 `StudentProfile` (Collection: `student_profiles`)

Academic credentials, skills, and job-seeking preferences for a `student` user.

#### Fields

| Field | Type | Required | Default / Enum | Validation & Constraints |
|---|---|---|---|---|
| `_id` | `ObjectId` | Auto | — | Primary key |
| `userId` | `ObjectId` | Yes | — | `ref: 'User'`, immutable |
| `rollNumber` | `String` | No | `null` | Trimmed, uppercase, max 40 chars |
| `degree` | `String` | Yes | Enum: `['B.Tech', 'B.E', 'B.Sc', 'M.Tech', 'M.Sc', 'MCA', 'MBA', 'PhD', 'Other']` | — |
| `branch` | `String` | Yes | — | Trimmed, normalized (e.g., `'CSE'`, `'ECE'`, `'IT'`), max 80 chars |
| `graduationYear` | `Number` | Yes | — | Integer, `2020 <= val <= 2035` |
| `cgpa` | `Number` | Yes | — | `0.0 <= val <= 10.0` (10-point scale) |
| `activeBacklogs` | `Number` | Yes | `0` | Integer, `>= 0`, `<= 50` |
| `skills` | `[String]` | Yes | `[]` | Trimmed, lowercase, deduplicated, max 100 items, each max 50 chars |
| `preferredLocations` | `[String]` | No | `[]` | Trimmed, max 20 items |
| `workAuthorization` | `String` | No | `null` | Trimmed, max 80 chars (e.g., `'citizen'`, `'student_visa'`, `'work_permit'`) |
| `phone` | `String` | No | `null` | Valid E.164 or 10–15 digit phone regex |
| `linkedinUrl` | `String` | No | `null` | Valid `https://` URL |
| `githubUrl` | `String` | No | `null` | Valid `https://` URL |
| `portfolioUrl` | `String` | No | `null` | Valid `https://` URL |
| `placementStatus` | `String` | Yes | `'seeking'`; Enum: `['seeking', 'placed', 'opted_out']` | — |
| `profileCompleteness` | `Number` | Yes | `0` | Integer `0..100`, computed on save |
| `isDeleted` | `Boolean` | Yes | `false` | Soft-delete flag |
| `deletedAt` | `Date` | No | `null` | — |
| `deletedBy` | `ObjectId` | No | `null` | `ref: 'User'` |
| `createdAt` | `Date` | Auto | — | — |
| `updatedAt` | `Date` | Auto | — | — |

> **AI Reliability Note:** Do **not** add fields for age, date of birth, gender, race, religion, nationality, or marital status.

#### Indexes & Uniqueness
- `{ userId: 1 }` — **Unique**.
- `{ rollNumber: 1 }` — **Unique, Sparse** (only when `rollNumber` is non-null).
- `{ branch: 1, graduationYear: 1, cgpa: -1, activeBacklogs: 1 }` — Compound index for eligibility filtering.
- `{ skills: 1 }` — Multikey index for skill-based lookups.

#### Ownership & Access Rules
- **Create / Update:** Owner (`userId === req.user.id` with role `student`). `admin` may update `placementStatus` or academic verification fields.
- **Read:** Owner, `admin`, and `recruiter` (only for students who have applied to that recruiter's `Job`, or if student is in active placement pool per platform policy).

---

### 3.3 `RecruiterProfile` (Collection: `recruiter_profiles`)

Company metadata and verification status for a `recruiter` user.

#### Fields

| Field | Type | Required | Default / Enum | Validation & Constraints |
|---|---|---|---|---|
| `_id` | `ObjectId` | Auto | — | Primary key |
| `userId` | `ObjectId` | Yes | — | `ref: 'User'`, immutable |
| `companyName` | `String` | Yes | — | Trimmed, 2–150 chars |
| `companyWebsite` | `String` | No | `null` | Valid `http://` or `https://` URL |
| `industry` | `String` | No | `null` | Trimmed, max 80 chars |
| `companySize` | `String` | No | `null`; Enum: `['1-10', '11-50', '51-200', '201-1000', '1000+', null]` | — |
| `designation` | `String` | Yes | — | Trimmed, 2–100 chars (e.g., `'Campus Recruiter'`) |
| `workEmail` | `String` | No | `null` | Lowercase, valid email regex |
| `headquartersLocation` | `String` | No | `null` | Trimmed, max 120 chars |
| `description` | `String` | No | `null` | Max 2000 chars |
| `verificationStatus` | `String` | Yes | `'pending'`; Enum: `['pending', 'verified', 'rejected', 'suspended']` | Only `admin` may modify |
| `verifiedBy` | `ObjectId` | No | `null` | `ref: 'User'` (`admin`) |
| `verifiedAt` | `Date` | No | `null` | — |
| `rejectionReason` | `String` | No | `null` | Max 500 chars |
| `isDeleted` | `Boolean` | Yes | `false` | Soft-delete flag |
| `deletedAt` | `Date` | No | `null` | — |
| `deletedBy` | `ObjectId` | No | `null` | `ref: 'User'` |
| `createdAt` | `Date` | Auto | — | — |
| `updatedAt` | `Date` | Auto | — | — |

#### Indexes & Uniqueness
- `{ userId: 1 }` — **Unique**.
- `{ verificationStatus: 1, isDeleted: 1 }` — Admin verification queue.
- `{ companyName: 1 }` — Search/filter by company.

#### Ownership & Access Rules
- **Create / Update:** Owner (`userId === req.user.id` with role `recruiter`) can edit company/profile fields; **cannot** edit `verificationStatus`, `verifiedBy`, `verifiedAt`, or `rejectionReason`.
- **Admin Oversight:** Only `admin` can transition `verificationStatus`. Unverified recruiters cannot publish `Job`s (`status: 'open'`).
- **Read:** Public/authenticated users can read verified company details; `admin` and owner can read all states.

---

### 3.4 `Job` (Collection: `jobs`)

Job/internship postings created by recruiters with structured hard eligibility criteria and admin moderation.

#### Fields

| Field | Type | Required | Default / Enum | Validation & Constraints |
|---|---|---|---|---|
| `_id` | `ObjectId` | Auto | — | Primary key |
| `recruiterId` | `ObjectId` | Yes | — | `ref: 'User'` (`role: 'recruiter'`), immutable |
| `companyName` | `String` | Yes | — | Denormalized from `RecruiterProfile.companyName`, trimmed, 2–150 chars |
| `title` | `String` | Yes | — | Trimmed, 3–150 chars |
| `description` | `String` | Yes | — | Trimmed, 20–10000 chars |
| `jobType` | `String` | Yes | Enum: `['full_time', 'internship', 'part_time', 'contract']` | — |
| `workMode` | `String` | Yes | Enum: `['onsite', 'remote', 'hybrid']` | — |
| `location` | `String` | Yes | — | Trimmed city/remote label (e.g., `'Bengaluru'` or `'Remote'`) |
| `packageLpa` | `Number` | No | `null` | Compensation in LPA (`>= 0`) |
| `openingsCount` | `Number` | Yes | `1` | Integer `>= 1` |
| `deadline` | `Date` | Yes | — | Application deadline (must be in the future on publish) |
| **Eligibility Subdocument (`eligibility`)** | | | | **Hard Eligibility Filters** |
| `eligibility.minCgpa` | `Number` | Yes | `0` | `0.0 <= val <= 10.0` |
| `eligibility.allowedBranches` | `[String]` | Yes | `[]` | Empty `[]` = all branches allowed; otherwise normalized branch codes |
| `eligibility.allowedDegrees` | `[String]` | Yes | `[]` | Empty `[]` = all degrees allowed; values from `StudentProfile.degree` enum |
| `eligibility.maxBacklogs` | `Number` | No | `null` | Integer `>= 0`; `null` = no backlog limit |
| `eligibility.graduationYears` | `[Number]` | Yes | `[]` | Empty `[]` = all years allowed; integers `2020..2035` |
| `eligibility.requiredSkills` | `[String]` | Yes | `[]` | Trimmed, lowercase, deduplicated; mandatory skills for eligibility |
| `eligibility.workAuthorizationRequired` | `[String]` | No | `[]` | Empty `[]` = no restriction |
| **Soft Ranking Preferences** | | | | **Used for AI Ranking Only** |
| `preferredSkills` | `[String]` | No | `[]` | Trimmed, lowercase, deduplicated; bonus/soft-match skills |
| **Lifecycle & Moderation** | | | | |
| `status` | `String` | Yes | `'draft'`; Enum: `['draft', 'open', 'paused', 'closed', 'filled']` | Cannot set `'open'` unless recruiter is `verified` and `moderationStatus === 'approved'` (or auto-approved per policy) |
| `moderationStatus` | `String` | Yes | `'pending_review'`; Enum: `['pending_review', 'approved', 'flagged', 'suspended']` | Admin oversight |
| `moderatedBy` | `ObjectId` | No | `null` | `ref: 'User'` (`admin`) |
| `moderatedAt` | `Date` | No | `null` | — |
| `moderationNotes` | `String` | No | `null` | Max 1000 chars |
| `applicationCount` | `Number` | Yes | `0` | Denormalized counter, integer `>= 0` |
| `isDeleted` | `Boolean` | Yes | `false` | Soft-delete flag |
| `deletedAt` | `Date` | No | `null` | — |
| `deletedBy` | `ObjectId` | No | `null` | `ref: 'User'` |
| `createdAt` | `Date` | Auto | — | — |
| `updatedAt` | `Date` | Auto | — | — |

#### Indexes & Uniqueness
- `{ status: 1, moderationStatus: 1, applicationDeadline: 1, isDeleted: 1 }` — Student job board listing.
- `{ recruiterId: 1, status: 1, isDeleted: 1, createdAt: -1 }` — Recruiter dashboard.
- `{ 'eligibility.requiredSkills': 1, status: 1 }` — Skill filtering.
- `{ 'eligibility.graduationYears': 1, 'eligibility.allowedBranches': 1, 'eligibility.minCgpa': 1 }` — Eligibility pre-filtering.
- Text index: `{ title: 'text', companyName: 'text', description: 'text' }` — Keyword search.

#### Ownership & Access Rules
- **Create:** Verified `recruiter` (or `admin`). `recruiterId` forced to `req.user.id`.
- **Update:** Owner (`recruiterId === req.user.id`) can edit job details and `status` (`draft`/`open`/`paused`/`closed`), **cannot** edit `moderationStatus`, `moderatedBy`, `moderatedAt`, or `moderationNotes`.
- **Admin Oversight:** `admin` can read all jobs, update `moderationStatus` (`approved`/`flagged`/`suspended`), and close/soft-delete any job.
- **Read:** `student` can only read jobs where `status === 'open'`, `moderationStatus === 'approved'`, and `isDeleted === false`.

---

### 3.5 `Resume` (Collection: `resumes`)

Versioned resume uploads per student, supporting multiple versions with a single active primary resume.

#### Fields

| Field | Type | Required | Default / Enum | Validation & Constraints |
|---|---|---|---|---|
| `_id` | `ObjectId` | Auto | — | Primary key |
| `studentId` | `ObjectId` | Yes | — | `ref: 'User'` (`role: 'student'`), immutable |
| `version` | `Number` | Yes | `1` | Positive integer `>= 1`, monotonically incremented per `studentId` |
| `title` | `String` | No | `'Resume'` | Trimmed, max 100 chars (e.g., `'Backend SDE v2'`) |
| `fileName` | `String` | Yes | — | Sanitized original filename, max 255 chars |
| `mimeType` | `String` | Yes | Enum: `['application/pdf']` | PDF only for MVP (`%PDF-` magic-byte verified) |
| `fileSizeBytes` | `Number` | Yes | — | Integer `1 <= val <= 5242880` (max 5 MB) |
| `storageKey` | `String` | Yes | — | Object storage key or local relative path (never raw OS root paths exposed to client) |
| `checksumSha256` | `String` | Yes | — | 64-char hex string for deduplication/integrity |
| `extractedText` | `String` | No | `null` | Plain text extracted from PDF; max 100,000 chars |
| `parseStatus` | `String` | Yes | `'pending'`; Enum: `['pending', 'extracted', 'failed']` | Text extraction state |
| `parseError` | `String` | No | `null` | Max 500 chars |
| `isActive` | `Boolean` | Yes | `true` | `false` when archived by student |
| `isPrimary` | `Boolean` | Yes | `false` | At most ONE `isPrimary: true` per `studentId` (among non-deleted resumes) |
| `isDeleted` | `Boolean` | Yes | `false` | Soft-delete flag |
| `deletedAt` | `Date` | No | `null` | — |
| `deletedBy` | `ObjectId` | No | `null` | `ref: 'User'` |
| `createdAt` | `Date` | Auto | — | — |
| `updatedAt` | `Date` | Auto | — | — |

#### Indexes & Uniqueness
- `{ studentId: 1, version: 1 }` — **Unique** (guarantees distinct version numbers per student).
- `{ studentId: 1, isPrimary: 1 }` — **Unique, Partial** (`partialFilterExpression: { isPrimary: true, isDeleted: false }`) — database-level guarantee that a student has at most one primary resume at any time.
- `{ studentId: 1, isActive: 1, isDeleted: 1, version: -1 }` — Listing student's resume versions.

#### Ownership & Access Rules
- **Create / Update / Delete:** Owner (`studentId === req.user.id`) only. Switching `isPrimary` to `true` must unset the previous primary resume in a MongoDB transaction (or two-step unset-then-set).
- **Read:** Owner, `admin`, and any `recruiter` viewing an `Application` that references this `resumeId`.
- **Lifecycle:** Cannot hard-delete a `Resume` referenced by any `Application`; soft-delete sets `isDeleted: true`, `isActive: false`, `isPrimary: false`.

---

### 3.6 `ResumeAnalysis` (Collection: `resume_analyses`)

Structured, schema-validated AI extraction and quality feedback for a specific `Resume` version.

#### Fields

| Field | Type | Required | Default / Enum | Validation & Constraints |
|---|---|---|---|---|
| `_id` | `ObjectId` | Auto | — | Primary key |
| `resumeId` | `ObjectId` | Yes | — | `ref: 'Resume'`, immutable |
| `studentId` | `ObjectId` | Yes | — | `ref: 'User'`, immutable |
| `status` | `String` | Yes | `'pending'`; Enum: `['pending', 'completed', 'schema_failed', 'ai_unavailable']` | Tracks AI pipeline outcome |
| `extractedData` | `Object` | No | `null` | Grounded strictly in `Resume.extractedText`; missing fields remain `null` or `[]`: |
| `extractedData.skills` | `[String]` | No | `[]` | Lowercase, trimmed |
| `extractedData.education` | `[Object]` | No | `[]` | `{ institution: String\|null, degree: String\|null, branch: String\|null, graduationYear: Number\|null, cgpa: Number\|null }` |
| `extractedData.experience` | `[Object]` | No | `[]` | `{ company: String\|null, role: String\|null, durationMonths: Number\|null, highlights: [String] }` |
| `extractedData.projects` | `[Object]` | No | `[]` | `{ name: String\|null, technologies: [String], summary: String\|null }` |
| `extractedData.certifications` | `[String]` | No | `[]` | — |
| `qualityScore` | `Number` | No | `null` | `0..100` when `status === 'completed'`, else `null` |
| `strengths` | `[String]` | No | `[]` | Max 10 items |
| `improvementSuggestions` | `[String]` | No | `[]` | Max 10 items |
| `modelName` | `String` | No | `null` | e.g., `'gemini-2.5-flash'` |
| `promptVersion` | `String` | No | `null` | e.g., `'resume-v1.0'` |
| `errorMessage` | `String` | No | `null` | Populated on `schema_failed` / `ai_unavailable` |
| `analyzedAt` | `Date` | No | `null` | — |
| `createdAt` | `Date` | Auto | — | — |
| `updatedAt` | `Date` | Auto | — | — |

#### Indexes & Uniqueness
- `{ resumeId: 1 }` — **Unique** (1:1 with `Resume` version; re-analysis updates or replaces via upsert).
- `{ studentId: 1, createdAt: -1 }` — Student analysis history.

#### Ownership & Access Rules
- **Create / Update:** Backend AI service only (triggered by `student` owning `resumeId` or system).
- **Read:** Owner (`studentId === req.user.id`), `admin`.

---

### 3.7 `JobMatch` (Collection: `job_matches`)

Cached eligibility evaluation and AI ranking score for a `(studentId, jobId)` pair.

#### Fields

| Field | Type | Required | Default / Enum | Validation & Constraints |
|---|---|---|---|---|
| `_id` | `ObjectId` | Auto | — | Primary key |
| `studentId` | `ObjectId` | Yes | — | `ref: 'User'`, immutable |
| `jobId` | `ObjectId` | Yes | — | `ref: 'Job'`, immutable |
| `resumeId` | `ObjectId` | No | `null` | `ref: 'Resume'` used for matching |
| **Hard Eligibility Result** | | | | **Deterministic Rule Engine** |
| `eligibility.isEligible` | `Boolean` | Yes | — | `true` only if ALL hard criteria pass |
| `eligibility.ineligibilityReasons` | `[String]` | Yes | `[]` | Human-readable failed criteria (e.g., `minCgpa`, `allowedBranches`, `maxBacklogs`) |
| `eligibility.checkedAt` | `Date` | Yes | — | Timestamp of deterministic check |
| **Soft AI Ranking Result** | | | | **AI / Similarity Scoring (Protected attributes excluded)** |
| `ranking.overallScore` | `Number` | No | `null` | `0..100`; `null` if AI unavailable or skipped |
| `ranking.skillMatchScore` | `Number` | No | `null` | `0..100` |
| `ranking.experienceScore` | `Number` | No | `null` | `0..100` |
| `ranking.matchedSkills` | `[String]` | No | `[]` | — |
| `ranking.missingSkills` | `[String]` | No | `[]` | — |
| `ranking.explanation` | `String` | No | `null` | Max 1000 chars, grounded in skills/experience only |
| `ranking.scoringStatus` | `String` | Yes | `'pending'`; Enum: `['pending', 'completed', 'ai_unavailable', 'skipped_ineligible']` | — |
| `ranking.modelName` | `String` | No | `null` | — |
| `ranking.computedAt` | `Date` | No | `null` | — |
| `isStale` | `Boolean` | Yes | `false` | Set `true` when `Job`, `StudentProfile`, or primary `Resume` changes |
| `createdAt` | `Date` | Auto | — | — |
| `updatedAt` | `Date` | Auto | — | — |

#### Indexes & Uniqueness
- `{ jobId: 1, studentId: 1 }` — **Unique** (one match record per student-job pair).
- `{ jobId: 1, 'eligibility.isEligible': 1, 'ranking.overallScore': -1 }` — Recruiter/ranking leaderboard for a job.
- `{ studentId: 1, 'eligibility.isEligible': 1, 'ranking.overallScore': -1 }` — Student's top-matched jobs.

#### Ownership & Access Rules
- **Create / Update:** Backend matching service only.
- **Read:** Student reads own `JobMatch`; Recruiter reads `JobMatch` for their own `Job`s (`job.recruiterId === req.user.id`); `admin` reads all.

---

### 3.8 `Application` (Collection: `applications`)

Tracks a student's application to a specific job, snapshotting the resume used and enforcing valid status transitions.

#### Fields

| Field | Type | Required | Default / Enum | Validation & Constraints |
|---|---|---|---|---|
| `_id` | `ObjectId` | Auto | — | Primary key |
| `jobId` | `ObjectId` | Yes | — | `ref: 'Job'`, immutable |
| `studentId` | `ObjectId` | Yes | — | `ref: 'User'` (`role: 'student'`), immutable |
| `recruiterId` | `ObjectId` | Yes | — | `ref: 'User'` (denormalized from `Job.recruiterId` for fast ownership checks), immutable |
| `resumeId` | `ObjectId` | Yes | — | `ref: 'Resume'` (must belong to `studentId`) |
| `resumeVersion` | `Number` | Yes | — | Snapshot of `Resume.version` at time of submission |
| `coverNote` | `String` | No | `null` | Trimmed, max 2000 chars |
| `status` | `String` | Yes | `'applied'`; Enum: `['applied', 'shortlisted', 'interview', 'offered', 'rejected', 'withdrawn']` | Governed by state machine below |
| `eligibilitySnapshot` | `Object` | Yes | — | `{ isEligible: Boolean, checkedAt: Date }` — recorded at submission |
| `matchScoreSnapshot` | `Number` | No | `null` | `0..100` from `JobMatch.ranking.overallScore` at submission |
| `statusHistory` | `[Object]` | Yes | `[]` | Array of `{ status: String, changedBy: ObjectId (ref 'User'), changedAt: Date, note: String\|null }` |
| `recruiterNotes` | `String` | No | `null` | Max 2000 chars; **never** exposed to student |
| `interviewDetails` | `Object` | No | `null` | `{ scheduledAt: Date\|null, mode: Enum ['online', 'onsite', 'phone', null], meetingLink: String\|null, notes: String\|null }` |
| `appliedAt` | `Date` | Yes | `Date.now` | — |
| `isDeleted` | `Boolean` | Yes | `false` | Soft-delete flag |
| `deletedAt` | `Date` | No | `null` | — |
| `deletedBy` | `ObjectId` | No | `null` | `ref: 'User'` |
| `createdAt` | `Date` | Auto | — | — |
| `updatedAt` | `Date` | Auto | — | — |

#### Application Status Transition Matrix

| Current Status | Allowed Next Statuses | Allowed Actor(s) |
|---|---|---|
| `applied` | `shortlisted`, `rejected` | `recruiter` (job owner), `admin` |
| `applied` | `withdrawn` | `student` (applicant), `admin` |
| `shortlisted` | `interview`, `rejected` | `recruiter` (job owner), `admin` |
| `shortlisted` | `withdrawn` | `student` (applicant), `admin` |
| `interview` | `offered`, `rejected` | `recruiter` (job owner), `admin` |
| `interview` | `withdrawn` | `student` (applicant), `admin` |
| `offered` | `withdrawn` (decline offer) | `student` (applicant), `admin` |
| `rejected` | *(Terminal — none)* | — |
| `withdrawn` | *(Terminal — none)* | — |

#### Indexes & Uniqueness
- `{ jobId: 1, studentId: 1 }` — **Unique** (prevents duplicate applications by the same student to the same job).
- `{ jobId: 1, status: 1, appliedAt: -1 }` — Recruiter applicant pipeline filtering.
- `{ studentId: 1, status: 1, appliedAt: -1 }` — Student "My Applications" view.
- `{ recruiterId: 1, status: 1, createdAt: -1 }` — Recruiter cross-job overview.

#### Ownership & Access Rules
- **Create:** `student` only (must have `eligibility.isEligible === true`, `Job.status === 'open'`, `Job.moderationStatus === 'approved'`, and `applicationDeadline > now`).
- **Read:** Applicant (`studentId === req.user.id`, with `recruiterNotes` stripped), Job Owner (`recruiterId === req.user.id`), and `admin`.
- **Update:** Status transitions enforced strictly in service layer per transition matrix; every transition appends to `statusHistory` and emits a `Notification` + `AuditLog`.

---

### 3.9 `Notification` (Collection: `notifications`)

In-app notifications for students, recruiters, and admins.

#### Fields

| Field | Type | Required | Default / Enum | Validation & Constraints |
|---|---|---|---|---|
| `_id` | `ObjectId` | Auto | — | Primary key |
| `recipientId` | `ObjectId` | Yes | — | `ref: 'User'`, immutable |
| `type` | `String` | Yes | Enum: `['application_submitted', 'application_status_changed', 'interview_scheduled', 'job_moderated', 'recruiter_verified', 'resume_analyzed', 'system_alert']` | — |
| `title` | `String` | Yes | — | Trimmed, max 150 chars |
| `message` | `String` | Yes | — | Trimmed, max 1000 chars |
| `entityType` | `String` | No | `null`; Enum: `['Application', 'Job', 'Resume', 'RecruiterProfile', 'User', null]` | Related resource type |
| `entityId` | `ObjectId` | No | `null` | Related resource ID |
| `isRead` | `Boolean` | Yes | `false` | — |
| `readAt` | `Date` | No | `null` | Set when `isRead` becomes `true` |
| `expiresAt` | `Date` | No | `null` | Optional TTL expiration (e.g., 90 days) |
| `createdAt` | `Date` | Auto | — | — |
| `updatedAt` | `Date` | Auto | — | — |

#### Indexes & Uniqueness
- `{ recipientId: 1, isRead: 1, createdAt: -1 }` — Unread badge count and notification feed.
- `{ expiresAt: 1 }` — **TTL Index** (`expireAfterSeconds: 0`) for automatic cleanup of expired notifications.

#### Ownership & Access Rules
- **Create:** Backend system/services only (never direct client creation).
- **Read / Update (`isRead`):** Recipient (`recipientId === req.user.id`) only.
- **Delete:** Recipient may delete/dismiss own notifications; `admin` can read/manage system alerts.

---

### 3.10 `AuditLog` (Collection: `audit_logs`)

Immutable, append-only security and compliance log for sensitive actions (admin moderation, role/status changes, application transitions, soft-deletes, AI failures).

#### Fields

| Field | Type | Required | Default / Enum | Validation & Constraints |
|---|---|---|---|---|
| `_id` | `ObjectId` | Auto | — | Primary key |
| `actorId` | `ObjectId` | No | `null` | `ref: 'User'`; `null` for unauthenticated/system events |
| `actorRole` | `String` | Yes | Enum: `['student', 'recruiter', 'admin', 'system']` | — |
| `action` | `String` | Yes | — | Dotted event name, e.g., `'application.status_changed'`, `'job.moderated'`, `'recruiter.verified'`, `'user.suspended'` |
| `targetType` | `String` | Yes | Enum: `['User', 'StudentProfile', 'RecruiterProfile', 'Job', 'Resume', 'ResumeAnalysis', 'JobMatch', 'Application']` | — |
| `targetId` | `ObjectId` | Yes | — | Target document ID |
| `changes` | `Object` | No | `null` | `{ before: Mixed, after: Mixed }` — **must never contain secrets, tokens, or `passwordHash`** |
| `metadata` | `Object` | No | `{}` | `{ ipAddress: String\|null, userAgent: String\|null, requestId: String\|null }` |
| `createdAt` | `Date` | Auto | — | Append-only timestamp (`updatedAt: false`) |

#### Indexes & Uniqueness
- `{ targetType: 1, targetId: 1, createdAt: -1 }` — Entity audit trail.
- `{ actorId: 1, createdAt: -1 }` — Actor activity history.
- `{ action: 1, createdAt: -1 }` — Security/compliance event queries.

#### Ownership & Access Rules
- **Create:** Backend services/middleware only.
- **Read:** `admin` only.
- **Update / Delete:** **Prohibited** (append-only; enforce via Mongoose middleware/hooks blocking `updateOne`, `findOneAndUpdate`, `deleteOne`).

---

## 4. Cross-Collection Consistency & Transaction Rules

1. **Duplicate Application Prevention:** Enforced at the database layer via `Application` unique compound index `{ jobId: 1, studentId: 1 }`. Backend must catch MongoDB duplicate key error `E11000` and return HTTP `409 Conflict`.
2. **Primary Resume Uniqueness:** Enforced via `Resume` partial unique index `{ studentId: 1, isPrimary: 1 }` (`isPrimary: true, isDeleted: false`). Switching primary resume must execute inside a MongoDB session transaction (unset old primary, set new primary).
3. **Application Submission Counter:** Creating an `Application` should atomically increment `Job.applicationCount` (`$inc: { applicationCount: 1 }`) inside the same transaction.
4. **Job Eligibility vs. AI Ranking Separation:** `Job.eligibility` fields are evaluated deterministically before `JobMatch.ranking` is computed or used. An ineligible student (`eligibility.isEligible === false`) cannot submit an `Application` regardless of `ranking.overallScore`.
