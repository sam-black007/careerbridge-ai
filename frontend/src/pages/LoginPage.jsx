import { useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { GraduationCap, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLE_HOME_PATHS } from '../utils/constants';
import ErrorBanner from '../components/ErrorBanner';
import FormField, { getFormInputClassName } from '../components/FormField';
import { useToast } from '../components/Toast';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateLoginField(name, value) {
  if (name === 'email') {
    const trimmed = value.trim();
    if (!trimmed) return 'Email address is required.';
    if (trimmed.length > 254) return 'Email address must be 254 characters or fewer.';
    if (!EMAIL_REGEX.test(trimmed)) return 'Enter a valid email address.';
    return '';
  }

  if (name === 'password') {
    if (!value) return 'Password is required.';
    if (value.length > 128) return 'Password must be 128 characters or fewer.';
    return '';
  }

  return '';
}

function validateLoginForm(values) {
  const errors = {};
  const emailError = validateLoginField('email', values.email);
  if (emailError) errors.email = emailError;

  const passwordError = validateLoginField('password', values.password);
  if (passwordError) errors.password = passwordError;

  return errors;
}

export default function LoginPage() {
  const { isAuthenticated, roleHomePath, login, sessionMessage, dismissSessionMessage } =
    useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  if (isAuthenticated) {
    return <Navigate to={roleHomePath} replace />;
  }

  function handleFieldChange(name, value) {
    if (name === 'email') setEmail(value);
    if (name === 'password') setPassword(value);

    if (touched[name] || fieldErrors[name] || error?.fieldErrors?.[name]) {
      const nextMsg = validateLoginField(name, value);
      setFieldErrors((prev) => ({ ...prev, [name]: nextMsg || undefined }));
    }
  }

  function handleFieldBlur(name, value) {
    setTouched((prev) => ({ ...prev, [name]: true }));
    const nextMsg = validateLoginField(name, value);
    setFieldErrors((prev) => ({ ...prev, [name]: nextMsg || undefined }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    const validationErrors = validateLoginForm({ email, password });
    if (Object.keys(validationErrors).length > 0) {
      setTouched({ email: true, password: true });
      setFieldErrors(validationErrors);
      if (validationErrors.email) {
        emailRef.current?.focus();
      } else if (validationErrors.password) {
        passwordRef.current?.focus();
      }
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password });
      toast.success('Signed in', 'Welcome back to CareerBridge AI.');
      const target =
        location.state?.from?.pathname ||
        ROLE_HOME_PATHS[user?.role] ||
        '/';
      navigate(target, { replace: true });
    } catch (err) {
      setError(err);
      if (err?.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
        setFieldErrors((prev) => ({ ...prev, ...err.fieldErrors }));
      }
    } finally {
      setSubmitting(false);
    }
  }

  const emailError = fieldErrors.email || error?.fieldErrors?.email;
  const passwordError = fieldErrors.password || error?.fieldErrors?.password;

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#0B0B10] px-4 py-12 text-[#C5C7D0] sm:px-6 lg:px-8">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-md focus:outline-none">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#8275FF] text-[#0B0B10]">
            <GraduationCap className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-[#F4F4F8]">
            Sign in to CareerBridge AI
          </h1>
          <p className="mt-1 text-sm text-[#8E92A4]">
            University Placement &amp; Talent Intelligence Portal
          </p>
        </div>

        <div className="space-y-5 rounded-lg border border-[#292938] bg-[#181821] p-6 sm:p-8">
          {sessionMessage && (
            <ErrorBanner
              variant="warning"
              message={sessionMessage}
              onDismiss={dismissSessionMessage}
            />
          )}

          {error && (
            <ErrorBanner
              message={error.message}
              details={error.details}
            />
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <FormField
              id="login-email"
              label="Email address"
              required
              error={emailError}
            >
              <input
                ref={emailRef}
                type="email"
                autoComplete="email"
                required
                disabled={submitting}
                value={email}
                onChange={(e) => handleFieldChange('email', e.target.value)}
                onBlur={(e) => handleFieldBlur('email', e.target.value)}
                className={getFormInputClassName(Boolean(emailError))}
                placeholder="you@university.edu"
              />
            </FormField>

            <FormField
              id="login-password"
              label="Password"
              required
              error={passwordError}
            >
              <input
                ref={passwordRef}
                type="password"
                autoComplete="current-password"
                required
                disabled={submitting}
                value={password}
                onChange={(e) => handleFieldChange('password', e.target.value)}
                onBlur={(e) => handleFieldBlur('password', e.target.value)}
                className={getFormInputClassName(Boolean(passwordError))}
                placeholder="••••••••"
              />
            </FormField>

            <button
              type="submit"
              disabled={submitting}
              aria-busy={submitting}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[#8275FF] px-4 text-sm font-semibold text-[#0B0B10] transition-colors duration-150 hover:bg-[#9388FF] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
            >
              {submitting && (
                <Loader2
                  className="h-4 w-4 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              )}
              {submitting ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          <p className="text-center text-sm text-[#C5C7D0]">
            New to CareerBridge AI?{' '}
            <Link
              to="/register"
              className="rounded-sm font-medium text-[#8275FF] transition-colors duration-150 hover:text-[#9388FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
            >
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
