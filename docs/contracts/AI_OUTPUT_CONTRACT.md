# AI Output Contract — CareerBridge AI

**Status:** FROZEN (Phase 1)  
**Owner:** AI Engineer (`backend/src/services/ai/**`)  
**Consumers:** Backend Orchestration Service, Frontend UI

---

## 1. Strict Grounding & Fairness Rules

1. **Zero Fabrication:** Resume analysis MUST extract only facts present in the provided resume text. Missing fields MUST be `null` or `[]`.
2. **Schema Validation:** Every Gemini response MUST pass Zod schema validation before persistence or API return (with at most 1 repair retry; otherwise fail with `AI_VALIDATION_ERROR`).
3. **Bias Exclusion:** Protected characteristics (age, gender, race, religion, nationality, marital status) MUST be stripped before prompt construction and MUST NOT influence any score.
4. **Eligibility vs. Ranking Separation:** Layer 1 deterministic eligibility (`isEligible`, `ineligibilityReasons`) is evaluated in code and CANNOT be overridden by Layer 2 AI matching scores.
5. **Graceful Degradation:** When Gemini is unavailable (`AI_UNAVAILABLE`) or rate-limited (`AI_RATE_LIMITED`), non-AI placement workflows continue uninterrupted.

---

## 2. `ResumeAnalysisResult` Schema

```json
{
  "summary": "Final-year B.Tech CS student with full-stack MERN and REST API project experience.",
  "skills": {
    "technical": ["JavaScript", "React", "Node.js", "Express", "MongoDB"],
    "tools": ["Git", "Vite", "Tailwind CSS"],
    "soft": ["Team collaboration"]
  },
  "education": [
    {
      "institution": "ABC Institute of Technology",
      "degree": "B.Tech",
      "fieldOfStudy": "Computer Science",
      "startYear": 2023,
      "endYear": 2027,
      "cgpa": 8.4
    }
  ],
  "experience": [
    {
      "title": "Software Engineering Intern",
      "organization": "Acme Labs",
      "duration": "May 2026 - Jul 2026",
      "highlights": ["Built Express REST endpoints for internal analytics"]
    }
  ],
  "projects": [
    {
      "name": "Campus Event Portal",
      "technologies": ["React", "Node.js", "MongoDB"],
      "description": "Implemented role-based event registration and attendance tracking."
    }
  ],
  "certifications": [],
  "missingSections": ["certifications"],
  "analysisStatus": "completed"
}
```

---

## 3. `JobMatchResult` Schema

```json
{
  "eligibility": {
    "isEligible": false,
    "ineligibilityReasons": [
      "CGPA 6.80 is below minimum required 7.50",
      "Active backlogs (2) exceed maximum allowed (1)"
    ],
    "gateChecks": {
      "cgpa": { "passed": false, "required": 7.5, "actual": 6.8 },
      "branch": { "passed": true, "allowed": ["CSE", "IT"], "actual": "CSE" },
      "backlogs": { "passed": false, "maxAllowed": 1, "actual": 2 },
      "graduationYear": { "passed": true, "allowed": [2027], "actual": 2027 },
      "workAuthorization": { "passed": true }
    }
  },
  "ranking": {
    "overallScore": null,
    "breakdown": {
      "skillRelevance": null,
      "projectRelevance": null,
      "experienceRelevance": null,
      "educationRelevance": null
    },
    "matchedSkills": ["React", "Node.js"],
    "missingRequiredSkills": ["TypeScript"],
    "explanation": "Candidate does not meet mandatory eligibility criteria; AI ranking score skipped.",
    "scoringStatus": "skipped_ineligible"
  }
}
```

- When `eligibility.isEligible === true` and Gemini succeeds:
  - `overallScore` is `0..100` (`Math.round(0.45*skillRelevance + 0.25*projectRelevance + 0.20*experienceRelevance + 0.10*educationRelevance)`).
  - `scoringStatus` is `"completed"`.
- When `eligibility.isEligible === true` and Gemini fails:
  - `overallScore` is `null` and `scoringStatus` is `"ai_unavailable"` (eligibility result is still returned).

---

## 4. `SkillGapAnalysisResult` Schema

```json
{
  "jobId": "674f1c...",
  "resumeId": "674f2a...",
  "matchedSkills": ["React", "Node.js", "MongoDB"],
  "missingRequiredSkills": ["TypeScript", "Automated Testing"],
  "missingPreferredSkills": ["Docker"],
  "recommendations": [
    {
      "skill": "TypeScript",
      "priority": "high",
      "reason": "Listed as a mandatory requirement for the role.",
      "actionableStep": "Convert an existing React or Express project module to strict TypeScript."
    }
  ],
  "status": "completed"
}
```
