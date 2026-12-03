import { Component, Suspense, lazy } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ROLES } from './utils/constants';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './components/AppLayout';
import LoadingSkeleton from './components/LoadingSkeleton';
import { ToastProvider } from './components/Toast';

function lazyWithReload(importer) {
  return lazy(() =>
    importer().catch((err) => {
      const msg = String(err?.message || '');
      const isChunkErr =
        /Failed to fetch dynamically imported module|Importing a module script failed|ChunkLoadError/i.test(
          msg
        );
      if (isChunkErr && typeof window !== 'undefined' && !sessionStorage.getItem('cb_chunk_reloaded')) {
        sessionStorage.setItem('cb_chunk_reloaded', '1');
        window.location.reload();
        return new Promise(() => {});
      }
      throw err;
    })
  );
}

if (typeof window !== 'undefined') {
  sessionStorage.removeItem('cb_chunk_reloaded');
}

const LoginPage = lazyWithReload(() => import('./pages/LoginPage'));
const RegisterPage = lazyWithReload(() => import('./pages/RegisterPage'));
const StudentDashboard = lazyWithReload(() => import('./pages/StudentDashboard'));
const StudentProfilePage = lazyWithReload(() => import('./pages/StudentProfilePage'));
const StudentResumePage = lazyWithReload(() => import('./pages/StudentResumePage'));
const StudentJobsPage = lazyWithReload(() => import('./pages/StudentJobsPage'));
const StudentApplicationsPage = lazyWithReload(() => import('./pages/StudentApplicationsPage'));
const RecruiterDashboard = lazyWithReload(() => import('./pages/RecruiterDashboard'));
const RecruiterProfilePage = lazyWithReload(() => import('./pages/RecruiterProfilePage'));
const RecruiterJobsPage = lazyWithReload(() => import('./pages/RecruiterJobsPage'));
const RecruiterApplicantsPage = lazyWithReload(() => import('./pages/RecruiterApplicantsPage'));
const AdminDashboard = lazyWithReload(() => import('./pages/AdminDashboard'));
const AdminUsersPage = lazyWithReload(() => import('./pages/AdminUsersPage'));
const AdminJobsPage = lazyWithReload(() => import('./pages/AdminJobsPage'));
const AdminAnalyticsPage = lazyWithReload(() => import('./pages/AdminAnalyticsPage'));

class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#0B0B10] px-4">
          <div className="max-w-md rounded-lg border border-[#292938] bg-[#181821] p-8 text-center">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#FF792F]">
              Unexpected Error
            </p>
            <h1 className="mt-2 text-xl font-semibold text-[#F4F4F8]">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-[#C5C7D0]">
              This view encountered an unexpected error. Try reloading the page or navigating to another section.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex rounded-md bg-[#8275FF] px-4 py-2 text-sm font-semibold text-[#0B0B10] hover:bg-[#9388FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function RouteLoadingFallback() {
  return (
    <div className="min-h-screen bg-[#0B0B10] p-6" aria-busy="true" aria-label="Loading view">
      <div className="mx-auto max-w-6xl">
        <LoadingSkeleton variant="page" />
      </div>
    </div>
  );
}

function RootRedirect() {
  const { isAuthenticated, isInitializing, roleHomePath } = useAuth();
  if (isInitializing) return null;
  return <Navigate to={isAuthenticated ? roleHomePath : '/login'} replace />;
}

function UnauthorizedPage() {
  const { roleHomePath } = useAuth();
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0B0B10] px-4">
      <div className="max-w-md rounded-lg border border-[#292938] bg-[#181821] p-8 text-center">
        <p className="font-mono text-sm font-semibold text-rose-400">403</p>
        <h1 className="mt-2 text-xl font-semibold text-[#F4F4F8]">
          Access Restricted
        </h1>
        <p className="mt-2 text-sm text-[#C5C7D0]">
          Your current role does not have permission to view this page.
        </p>
        <Link
          to={roleHomePath}
          className="mt-5 inline-flex rounded-md bg-[#8275FF] px-4 py-2 text-sm font-semibold text-[#0B0B10] hover:bg-[#9388FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
        >
          Return to Dashboard
        </Link>
      </div>
    </div>
  );
}

function NotFoundPage() {
  const { isAuthenticated, roleHomePath } = useAuth();
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0B0B10] px-4">
      <div className="max-w-md rounded-lg border border-[#292938] bg-[#181821] p-8 text-center">
        <p className="font-mono text-sm font-semibold text-[#8E92A4]">404</p>
        <h1 className="mt-2 text-xl font-semibold text-[#F4F4F8]">
          Page Not Found
        </h1>
        <p className="mt-2 text-sm text-[#C5C7D0]">
          The page you requested does not exist.
        </p>
        <Link
          to={isAuthenticated ? roleHomePath : '/login'}
          className="mt-5 inline-flex rounded-md bg-[#8275FF] px-4 py-2 text-sm font-semibold text-[#0B0B10] hover:bg-[#9388FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
        >
          Go Home
        </Link>
      </div>
    </div>
  );
}

function AppRoutesWithBoundary() {
  const location = useLocation();
  return (
    <RouteErrorBoundary resetKey={location.pathname}>
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />

          {/* Student Routes */}
          <Route element={<ProtectedRoute allowedRoles={[ROLES.STUDENT]} />}>
            <Route element={<AppLayout title="Student Portal" />}>
              <Route path="/student/dashboard" element={<StudentDashboard />} />
              <Route path="/student/profile" element={<StudentProfilePage />} />
              <Route path="/student/resume" element={<StudentResumePage />} />
              <Route path="/student/jobs" element={<StudentJobsPage />} />
              <Route
                path="/student/applications"
                element={<StudentApplicationsPage />}
              />
            </Route>
          </Route>

          {/* Recruiter Routes */}
          <Route element={<ProtectedRoute allowedRoles={[ROLES.RECRUITER]} />}>
            <Route element={<AppLayout title="Recruiter Portal" />}>
              <Route path="/recruiter/dashboard" element={<RecruiterDashboard />} />
              <Route path="/recruiter/profile" element={<RecruiterProfilePage />} />
              <Route path="/recruiter/jobs" element={<RecruiterJobsPage />} />
              <Route
                path="/recruiter/applicants"
                element={<RecruiterApplicantsPage />}
              />
            </Route>
          </Route>

          {/* Admin Routes */}
          <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
            <Route element={<AppLayout title="Placement Cell Admin" />}>
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/users" element={<AdminUsersPage />} />
              <Route path="/admin/jobs" element={<AdminJobsPage />} />
              <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </RouteErrorBoundary>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider>
            <AppRoutesWithBoundary />
          </ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
