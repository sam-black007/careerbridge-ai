import { useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLE_HOME_PATHS } from '../utils/constants';
import AuthShell from '../components/AuthShell';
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
  const [showPassword, setShowPassword] = useState(false);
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
    <AuthShell
      title="Sign in to CareerBridge AI"
      subtitle="Access your student, recruiter, or placement cell workspace."
    >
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
          {(a11yProps) => (
            <div className="relative">
              <input
                {...a11yProps}
                ref={passwordRef}
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                disabled={submitting}
                value={password}
                onChange={(e) => handleFieldChange('password', e.target.value)}
                onBlur={(e) => handleFieldBlur('password', e.target.value)}
                className={getFormInputClassName(Boolean(passwordError), 'pr-10')}
                placeholder="Enter your password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[#9FA3B8] transition-colors hover:text-[#F7F7FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          )}
        </FormField>

        <button
          type="submit"
          disabled={submitting}
          aria-busy={submitting}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[#8275FF] px-4 text-sm font-semibold text-[#0B0B10] transition-colors duration-150 hover:bg-[#968BFF] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#14141D]"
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

      <p className="text-center text-sm text-[#D4D6E0]">
        New to CareerBridge AI?{' '}
        <Link
          to="/register"
          className="rounded-sm font-medium text-[#A89FFF] transition-colors duration-150 hover:text-[#C2BCFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#14141D]"
        >
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}
