import { CheckCircle2, GraduationCap, Layers, ShieldCheck } from 'lucide-react';
import HairlineBridgeFigure from './HairlineBridgeFigure';
import ThemeToggle from './ThemeToggle';

const PORTAL_PILLARS = [
  {
    icon: CheckCircle2,
    title: 'Deterministic Eligibility First',
    description:
      'CGPA, branch, and backlog rules are verified explicitly before AI match ranking runs.',
  },
  {
    icon: Layers,
    title: 'Grounded Resume Intelligence',
    description:
      'Structured skill extraction and role-gap diagnostics built strictly from uploaded PDFs.',
  },
  {
    icon: ShieldCheck,
    title: 'Placement Cell Governance',
    description:
      'Centralized job moderation, verified recruiter onboarding, and auditable hiring stages.',
  },
];

/**
 * Shared split-screen Carbon Noir shell for Login and Registration pages.
 */
export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-[#0B0B10] text-[#D4D6E0]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <div className="mx-auto grid min-h-screen max-w-6xl grid-cols-1 lg:grid-cols-12">
        {/* Left editorial brief (desktop) */}
        <aside className="hidden flex-col justify-between border-r border-[#262636] bg-[#0F0F16] p-10 lg:col-span-6 lg:flex xl:p-12">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#8275FF] text-[#0B0B10]">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-display text-base font-semibold text-[#F7F7FA]">
                CareerBridge AI
              </p>
              <p className="text-xs text-[#9FA3B8]">
                University Placement &amp; Talent Portal
              </p>
            </div>
          </div>

          <div className="space-y-8">
            <div className="space-y-3">
              <p className="inline-flex items-center rounded-md border border-[#8275FF]/35 bg-[#8275FF]/10 px-2.5 py-1 text-xs font-medium text-[#A89FFF]">
                Campus Hiring Workspace
              </p>
              <h2 className="font-display text-3xl font-bold leading-tight tracking-tight text-[#F7F7FA]">
                Transparent eligibility, structured hiring, real placement signal.
              </h2>
              <p className="max-w-md text-sm leading-relaxed text-[#9FA3B8]">
                One unified workspace connecting students, verified campus recruiters,
                and the university placement cell without opaque black-box scoring.
              </p>
            </div>

            <HairlineBridgeFigure />

            <ul className="space-y-4 border-t border-[#262636] pt-6">
              {PORTAL_PILLARS.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.title} className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#262636] bg-[#14141D] text-[#A89FFF]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#F7F7FA]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#9FA3B8]">
                        {item.description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-cb-muted">
            <span className="rounded border border-cb-border bg-cb-surface px-2 py-0.5">
              Student
            </span>
            <span className="rounded border border-cb-border bg-cb-surface px-2 py-0.5">
              Recruiter
            </span>
            <span className="rounded border border-cb-border bg-cb-surface px-2 py-0.5">
              Placement Cell Administration
            </span>
          </div>
        </aside>

        {/* Right form column */}
        <main
          id="main-content"
          tabIndex={-1}
          className="relative flex flex-col justify-center px-4 py-10 focus:outline-none sm:px-8 lg:col-span-6 lg:px-12"
        >
          <div className="absolute right-4 top-4 sm:right-8 sm:top-6">
            <ThemeToggle />
          </div>
          <div className="mx-auto w-full max-w-md">
            <div className="mb-6 flex items-center gap-3 lg:hidden">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#8275FF] text-[#0B0B10]">
                <GraduationCap className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="font-display text-sm font-semibold text-[#F7F7FA]">
                  CareerBridge AI
                </p>
                <p className="text-xs text-[#9FA3B8]">
                  University Placement Portal
                </p>
              </div>
            </div>

            <div className="mb-6">
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#F7F7FA]">
                {title}
              </h1>
              <p className="mt-1 text-sm text-[#9FA3B8]">{subtitle}</p>
            </div>

            <div className="space-y-5 rounded-xl border border-[#262636] bg-[#14141D] p-6 sm:p-8">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
