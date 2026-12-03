import { useState } from 'react';
import {
  BarChart3,
  Briefcase,
  CheckCircle2,
  FileText,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';

const PREVIEW_MODES = [
  {
    id: 'student',
    label: 'Student',
    badge: 'Resume -> Match',
    steps: [
      {
        icon: FileText,
        title: 'Grounded Resume PDF',
        detail: 'Extracted: React, TypeScript, Node.js, PostgreSQL',
        tag: 'Parsed',
        tone: 'neutral',
      },
      {
        icon: CheckCircle2,
        title: 'Deterministic Eligibility Gate',
        detail: 'CGPA >= 7.5 · Active backlogs: 0 · Branch: CSE',
        tag: 'Eligible',
        tone: 'success',
      },
      {
        icon: Sparkles,
        title: 'Role Match & Skill-Gap',
        detail: 'Software Engineer Intern · 88% skill overlap',
        tag: '88% Match',
        tone: 'primary',
      },
    ],
  },
  {
    id: 'recruiter',
    label: 'Recruiter',
    badge: 'Fair Triage',
    steps: [
      {
        icon: Briefcase,
        title: 'Hard Criteria Definition',
        detail: 'Min CGPA, allowed branches, required skills',
        tag: 'Rule Gate',
        tone: 'neutral',
      },
      {
        icon: Users,
        title: 'Verified Applicant Pool',
        detail: 'Sorted by qualification without protected attributes',
        tag: 'Screened',
        tone: 'success',
      },
      {
        icon: ShieldCheck,
        title: 'Structured Stage Pipeline',
        detail: 'Applied -> Shortlisted -> Interview -> Offered',
        tag: 'Audited',
        tone: 'primary',
      },
    ],
  },
  {
    id: 'admin',
    label: 'Placement Cell',
    badge: 'Governance',
    steps: [
      {
        icon: ShieldCheck,
        title: 'Job & Recruiter Oversight',
        detail: 'Approve, flag, or remove postings with audit notes',
        tag: 'AuditLog',
        tone: 'neutral',
      },
      {
        icon: Users,
        title: 'Account Access Control',
        detail: 'Activate or suspend student and recruiter accounts',
        tag: 'RBAC',
        tone: 'success',
      },
      {
        icon: BarChart3,
        title: 'Placement Analytics',
        detail: 'Department placement rates, funnel & skill demand',
        tag: 'Live Data',
        tone: 'primary',
      },
    ],
  },
];

const TAG_TONE = {
  success: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500',
  primary: 'border-cb-primary/40 bg-cb-primary/10 text-cb-link',
  neutral: 'border-cb-border-strong bg-cb-elevated text-cb-muted',
};

/**
 * Interactive workspace preview tailored to CareerBridge AI workflows.
 */
export default function AuthProductPreview() {
  const [activeId, setActiveId] = useState('student');
  const active = PREVIEW_MODES.find((m) => m.id === activeId) || PREVIEW_MODES[0];

  return (
    <div className="rounded-xl border border-cb-border bg-cb-surface p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cb-border pb-3">
        <div className="flex items-center gap-1.5" role="tablist" aria-label="Workspace preview by role">
          {PREVIEW_MODES.map((mode) => {
            const selected = mode.id === activeId;
            return (
              <button
                key={mode.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveId(mode.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cb-primary ${
                  selected
                    ? 'bg-cb-primary text-white'
                    : 'text-cb-muted hover:bg-cb-elevated hover:text-cb-heading'
                }`}
              >
                {mode.label}
              </button>
            );
          })}
        </div>
        <span className="font-mono text-[11px] text-cb-muted">
          {active.badge}
        </span>
      </div>

      <div className="mt-3 space-y-2.5" role="tabpanel" aria-label={`${active.label} workflow preview`}>
        {active.steps.map((step, index) => {
          const Icon = step.icon;
          return (
            <div
              key={step.title}
              className="flex items-start justify-between gap-3 rounded-lg border border-cb-border bg-cb-canvas/60 px-3 py-2.5 transition-colors duration-150 hover:border-cb-border-strong"
            >
              <div className="flex min-w-0 items-start gap-2.5">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-cb-border bg-cb-surface font-mono text-[11px] font-semibold text-cb-muted">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-cb-heading">
                    <Icon className="h-3.5 w-3.5 shrink-0 text-cb-link" aria-hidden="true" />
                    <span className="truncate">{step.title}</span>
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-cb-muted">
                    {step.detail}
                  </p>
                </div>
              </div>
              <span
                className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium ${
                  TAG_TONE[step.tone] || TAG_TONE.neutral
                }`}
              >
                {step.tag}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
