import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Briefcase,
  Building2,
  ChevronRight,
  ClipboardList,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Search,
  ShieldCheck,
  Upload,
  User,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../utils/constants';
import NotificationBell from './NotificationBell';
import StatusBadge from './StatusBadge';

const NAV_GROUPS_BY_ROLE = {
  [ROLES.STUDENT]: [
    {
      label: 'Overview',
      items: [
        { to: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      ],
    },
    {
      label: 'Career Readiness',
      items: [
        { to: '/student/profile', label: 'Academic Profile', icon: User },
        { to: '/student/resume', label: 'Resume & AI', icon: FileText },
      ],
    },
    {
      label: 'Opportunities',
      items: [
        { to: '/student/jobs', label: 'Job Discovery', icon: Briefcase },
        { to: '/student/applications', label: 'My Applications', icon: ClipboardList },
      ],
    },
  ],
  [ROLES.RECRUITER]: [
    {
      label: 'Overview',
      items: [
        { to: '/recruiter/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      ],
    },
    {
      label: 'Organization',
      items: [
        { to: '/recruiter/profile', label: 'Company Profile', icon: Building2 },
      ],
    },
    {
      label: 'Hiring Pipeline',
      items: [
        { to: '/recruiter/jobs', label: 'Job Postings', icon: Briefcase },
        { to: '/recruiter/applicants', label: 'Applicant Review', icon: Users },
      ],
    },
  ],
  [ROLES.ADMIN]: [
    {
      label: 'Overview',
      items: [
        { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard },
      ],
    },
    {
      label: 'Governance',
      items: [
        { to: '/admin/users', label: 'User Management', icon: Users },
        { to: '/admin/jobs', label: 'Job Oversight', icon: Briefcase },
      ],
    },
    {
      label: 'Insights',
      items: [
        { to: '/admin/analytics', label: 'Placement Analytics', icon: BarChart3 },
      ],
    },
  ],
};

const BREADCRUMB_MAP = {
  '/student/dashboard': ['Student', 'Dashboard'],
  '/student/profile': ['Student', 'Academic Profile'],
  '/student/resume': ['Student', 'Resume & AI'],
  '/student/jobs': ['Student', 'Job Discovery'],
  '/student/applications': ['Student', 'Applications'],
  '/recruiter/dashboard': ['Recruiter', 'Dashboard'],
  '/recruiter/profile': ['Recruiter', 'Company Profile'],
  '/recruiter/jobs': ['Recruiter', 'Job Postings'],
  '/recruiter/applicants': ['Recruiter', 'Applicants'],
  '/admin/dashboard': ['Admin', 'Overview'],
  '/admin/users': ['Admin', 'Users'],
  '/admin/jobs': ['Admin', 'Job Oversight'],
  '/admin/analytics': ['Admin', 'Analytics'],
};

const ROLE_CONTEXT_LABELS = {
  [ROLES.STUDENT]: 'Student Portal',
  [ROLES.RECRUITER]: 'Recruiter Portal',
  [ROLES.ADMIN]: 'Admin Console',
};

function getQuickAction(role, pathname) {
  if (role === ROLES.STUDENT) {
    if (pathname === '/student/resume') {
      return { to: '/student/jobs', label: 'Explore Jobs', icon: Briefcase };
    }
    return { to: '/student/resume', label: 'Upload Resume', icon: Upload };
  }
  if (role === ROLES.RECRUITER) {
    return { to: '/recruiter/jobs', label: 'New Job Posting', icon: Plus };
  }
  if (role === ROLES.ADMIN) {
    return { to: '/admin/jobs', label: 'Moderate Jobs', icon: ShieldCheck };
  }
  return null;
}

function SidebarContent({ navGroups, role, user, onNavigate, onLogout }) {
  const roleContext = ROLE_CONTEXT_LABELS[role] || 'Workspace';

  return (
    <div className="flex h-full flex-col border-r border-[#262636] bg-[#12121A]">
      <div className="flex h-16 items-center gap-2.5 border-b border-[#262636] px-5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#8275FF] text-[#0B0B10]">
          <GraduationCap className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="truncate font-display text-sm font-semibold text-[#F7F7FA]">
            CareerBridge AI
          </p>
          <p className="truncate text-xs text-[#9FA3B8]">
            University Placement Cell
          </p>
        </div>
      </div>

      <div className="border-b border-[#262636] px-4 py-2.5">
        <span className="inline-flex items-center rounded-md border border-[#36364C] bg-[#1B1B26] px-2.5 py-0.5 text-xs font-medium text-[#D4D6E0]">
          {roleContext}
        </span>
      </div>

      <nav
        aria-label="Primary navigation"
        className="flex-1 space-y-5 overflow-y-auto p-3"
      >
        {navGroups.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-xs font-medium text-[#9FA3B8]">
              {group.label}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `group relative flex items-center gap-3 rounded-md border px-3 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10] ${
                        isActive
                          ? 'border-[#8275FF]/40 bg-[#8275FF]/15 text-[#F7F7FA]'
                          : 'border-transparent text-[#D4D6E0] hover:bg-[#1B1B26] hover:text-[#F7F7FA]'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <span
                            className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-[#8275FF]"
                            aria-hidden="true"
                          />
                        )}
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isActive
                              ? 'text-[#A89FFF]'
                              : 'text-[#9FA3B8] group-hover:text-[#D4D6E0]'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.label}</span>
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-[#262636] p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-[#F7F7FA]">
              {user?.fullName || 'User'}
            </p>
            <p className="truncate text-xs text-[#9FA3B8]">{user?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="flex h-9 w-full items-center justify-center gap-2 rounded-md border border-[#262636] bg-[#0B0B10] px-3 text-xs font-medium text-[#D4D6E0] transition-colors duration-150 hover:border-[#36364C] hover:bg-[#1B1B26] hover:text-[#F7F7FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          Sign Out
        </button>
      </div>
    </div>
  );
}

export default function AppLayout({ title }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');
  const menuButtonRef = useRef(null);
  const closeButtonRef = useRef(null);
  const paletteInputRef = useRef(null);
  const wasOpenRef = useRef(false);

  const navGroups = NAV_GROUPS_BY_ROLE[user?.role] || [];
  const breadcrumbs = BREADCRUMB_MAP[location.pathname] || null;
  const quickAction = getQuickAction(user?.role, location.pathname);

  const commandItems = navGroups.flatMap((group) =>
    group.items.map((item) => ({ ...item, group: group.label }))
  );
  const filteredCommands = paletteQuery.trim()
    ? commandItems.filter((item) =>
        `${item.label} ${item.group}`.toLowerCase().includes(paletteQuery.trim().toLowerCase())
      )
    : commandItems;

  useEffect(() => {
    if (mobileOpen) {
      wasOpenRef.current = true;
      closeButtonRef.current?.focus();
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      menuButtonRef.current?.focus();
    }
  }, [mobileOpen]);

  useEffect(() => {
    setMobileOpen(false);
    setPaletteOpen(false);
    setPaletteQuery('');
    const mainEl = document.getElementById('main-content');
    if (mainEl && typeof mainEl.scrollTo === 'function') {
      mainEl.scrollTo(0, 0);
    }
  }, [location.pathname]);

  useEffect(() => {
    function onGlobalKeyDown(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    }
    document.addEventListener('keydown', onGlobalKeyDown);
    return () => document.removeEventListener('keydown', onGlobalKeyDown);
  }, []);

  useEffect(() => {
    if (!paletteOpen) return;
    setPaletteQuery('');
    const timer = setTimeout(() => paletteInputRef.current?.focus(), 0);
    function onPaletteKeyDown(e) {
      if (e.key === 'Escape') setPaletteOpen(false);
    }
    document.addEventListener('keydown', onPaletteKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', onPaletteKeyDown);
    };
  }, [paletteOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') setMobileOpen(false);
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-[#0B0B10] text-[#D4D6E0]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Desktop 256px sidebar */}
      <aside
        className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block"
        inert={mobileOpen ? '' : undefined}
      >
        <SidebarContent
          navGroups={navGroups}
          role={user?.role}
          user={user}
          onLogout={handleLogout}
        />
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className="fixed inset-0 z-40 flex lg:hidden"
        >
          <div
            className="fixed inset-0 bg-[#0B0B10]/80"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-50 w-64 max-w-[80vw]">
            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-3 top-4 rounded-md p-1.5 text-[#8E92A4] transition-colors duration-150 hover:bg-[#292938] hover:text-[#F4F4F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <SidebarContent
              navGroups={navGroups}
              role={user?.role}
              user={user}
              onNavigate={() => setMobileOpen(false)}
              onLogout={handleLogout}
            />
          </div>
        </div>
      )}

      {/* Right column */}
      <div
        className="flex min-h-screen flex-col lg:pl-64"
        inert={mobileOpen ? '' : undefined}
      >
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[#262636] bg-[#12121A] px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav"
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#262636] bg-[#0B0B10] text-[#D4D6E0] transition-colors duration-150 hover:bg-[#1B1B26] hover:text-[#F7F7FA] lg:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>

            {breadcrumbs ? (
              <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
                <span className="hidden text-[#9FA3B8] sm:inline">
                  {breadcrumbs[0]}
                </span>
                <ChevronRight
                  className="hidden h-3.5 w-3.5 shrink-0 text-[#9FA3B8] sm:inline"
                  aria-hidden="true"
                />
                <span className="truncate font-display font-semibold text-[#F7F7FA]">
                  {breadcrumbs[1]}
                </span>
              </nav>
            ) : (
              <span className="truncate font-display text-base font-semibold text-[#F7F7FA] sm:text-lg">
                {title || 'CareerBridge AI'}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Quick navigation search (Ctrl+K)"
              className="inline-flex h-9 items-center gap-2 rounded-md border border-[#262636] bg-[#0B0B10] px-2.5 text-xs text-[#9FA3B8] transition-colors duration-150 hover:border-[#36364C] hover:text-[#F7F7FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Jump to…</span>
              <kbd className="hidden rounded border border-[#262636] bg-[#14141D] px-1.5 py-0.5 font-mono text-[10px] text-[#9FA3B8] md:inline">
                Ctrl K
              </kbd>
            </button>
            {quickAction && (
              <Link
                to={quickAction.to}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#8275FF] px-3 text-xs font-semibold text-[#0B0B10] transition-colors duration-150 hover:bg-[#968BFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
              >
                <quickAction.icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{quickAction.label}</span>
              </Link>
            )}
            <NotificationBell />
            <div className="hidden items-center gap-2 sm:flex">
              <StatusBadge
                variant="info"
                label={
                  user?.role
                    ? user.role.charAt(0).toUpperCase() + user.role.slice(1)
                    : 'Member'
                }
                icon={<ShieldCheck className="h-3 w-3" aria-hidden="true" />}
              />
            </div>
          </div>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-7xl flex-1 scroll-mt-20 bg-[#0B0B10] p-4 focus:outline-none sm:p-6 lg:p-8"
        >
          <div key={location.pathname} className="animate-cb-fade-up">
            <Outlet />
          </div>
        </main>
      </div>

      {paletteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Quick navigation"
          className="fixed inset-0 z-50 flex items-start justify-center bg-[#0B0B10]/80 px-4 pt-20"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPaletteOpen(false);
          }}
        >
          <div className="w-full max-w-md overflow-hidden rounded-xl border border-[#262636] bg-[#14141D] shadow-2xl shadow-black/60">
            <div className="flex items-center gap-2.5 border-b border-[#262636] px-4 py-3">
              <Search className="h-4 w-4 shrink-0 text-[#9FA3B8]" aria-hidden="true" />
              <input
                ref={paletteInputRef}
                type="text"
                value={paletteQuery}
                onChange={(e) => setPaletteQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && filteredCommands[0]) {
                    e.preventDefault();
                    navigate(filteredCommands[0].to);
                    setPaletteOpen(false);
                  }
                }}
                placeholder="Jump to a page…"
                aria-label="Filter navigation pages"
                className="w-full bg-transparent text-sm text-[#F7F7FA] placeholder:text-[#9FA3B8] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setPaletteOpen(false)}
                className="rounded px-1.5 py-0.5 font-mono text-[11px] text-[#9FA3B8] hover:bg-[#1B1B26] hover:text-[#F7F7FA]"
              >
                Esc
              </button>
            </div>
            <ul className="max-h-72 divide-y divide-[#262636]/60 overflow-y-auto p-2">
              {filteredCommands.length === 0 ? (
                <li className="px-3 py-6 text-center text-xs text-[#9FA3B8]">
                  No matching views.
                </li>
              ) : (
                filteredCommands.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <button
                        type="button"
                        onClick={() => {
                          navigate(item.to);
                          setPaletteOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-md px-3 py-2.5 text-left text-sm text-[#D4D6E0] transition-colors hover:bg-[#1B1B26] hover:text-[#F7F7FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 text-[#A89FFF]" aria-hidden="true" />
                          <span className="font-medium">{item.label}</span>
                        </span>
                        <span className="text-xs text-[#9FA3B8]">{item.group}</span>
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
