import { useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { GraduationCap, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLES, ROLE_HOME_PATHS } from '../utils/constants';
import ErrorBanner from '../components/ErrorBanner';
import FormField, { getFormInputClassName } from '../components/FormField';
import { useToast } from '../components/Toast';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_REGISTER_ROLES = new Set([ROLES.STUDENT, ROLES.RECRUITER]);

function validateRegisterField(name, value) {
  if (name === 'fullName') {
    const trimmed = value.trim();
    if (!trimmed) return 'Full name is required.';
    if (trimmed.length < 2) return 'Full name must be at least 2 characters.';
    if (trimmed.length > 120) return 'Full name must be 120 characters or fewer.';
    return '';
  }

  if (name === 'email') {
    const trimmed = value.trim();
    if (!trimmed) return 'Email address is required.';
    if (trimmed.length > 254) return 'Email address must be 254 characters or fewer.';
    if (!EMAIL_REGEX.test(trimmed)) return 'Enter a valid email address.';
    return '';
  }

  if (name === 'password') {
    if (!value) return 'Password is required.';
    if (value.length < 8) return 'Password must be at least 8 characters.';
    if (value.length > 128) return 'Password must be 128 characters or fewer.';
    return '';
  }

  if (name === 'role') {
    if (!ALLOWED_REGISTER_ROLES.has(value)) {
      return 'Please select Student or Recruiter.';
    }
    return '';
  }

  return '';
}

function validateRegisterForm(values) {
  const errors = {};
  const fullNameError = validateRegisterField('fullName', values.fullName);
  if (fullNameError) errors.fullName = fullNameError;

  const emailError = validateRegisterField('email', values.email);
  if (emailError) errors.email = emailError;

  const passwordError = validateRegisterField('password', values.password);
  if (passwordError) errors.password = passwordError;

  const roleError = validateRegisterField('role', values.role);
  if (roleError) errors.role = roleError;

  return errors;
}

export default function RegisterPage() {
  const { isAuthenticated, roleHomePath, register } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const fullNameRef = useRef(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState(ROLES.STUDENT);
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  if (isAuthenticated) {
    return <Navigate to={roleHomePath} replace />;
  }

  function handleFieldChange(name, value) {
    if (name === 'fullName') setFullName(value);
    if (name === 'email') setEmail(value);
    if (name === 'password') setPassword(value);

    if (touched[name] || fieldErrors[name] || error?.fieldErrors?.[name]) {
      const nextMsg = validateRegisterField(name, value);
      setFieldErrors((prev) => ({ ...prev, [name]: nextMsg || undefined }));
    }
  }

  function handleFieldBlur(name, value) {
    setTouched((prev) => ({ ...prev, [name]: true }));
    const nextMsg = validateRegisterField(name, value);
    setFieldErrors((prev) => ({ ...prev, [name]: nextMsg || undefined }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    const validationErrors = validateRegisterForm({ fullName, email, password, role });
    if (Object.keys(validationErrors).length > 0) {
      setTouched({ fullName: true, email: true, password: true, role: true });
      setFieldErrors(validationErrors);
      if (validationErrors.fullName) {
        fullNameRef.current?.focus();
      } else if (validationErrors.email) {
        emailRef.current?.focus();
      } else if (validationErrors.password) {
        passwordRef.current?.focus();
      }
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        role,
      });
      toast.success('Account created', 'Welcome to CareerBridge AI.');
      navigate(ROLE_HOME_PATHS[user?.role] || '/', { replace: true });
    } catch (err) {
      setError(err);
      if (err?.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
        setFieldErrors((prev) => ({ ...prev, ...err.fieldErrors }));
      }
    } finally {
      setSubmitting(false);
    }
  }

  const fullNameError = fieldErrors.fullName || error?.fieldErrors?.fullName;
  const emailError = fieldErrors.email || error?.fieldErrors?.email;
  const passwordError = fieldErrors.password || error?.fieldErrors?.password;
  const roleError = fieldErrors.role || error?.fieldErrors?.role;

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
            Create your account
          </h1>
          <p className="mt-1 text-sm text-[#8E92A4]">
            Register as a Student or Recruiter
          </p>
        </div>

        <div className="space-y-5 rounded-lg border border-[#292938] bg-[#181821] p-6 sm:p-8">
          {error && (
            <ErrorBanner message={error.message} details={error.details} />
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <span id="register-role-label" className="block text-sm font-medium text-[#C5C7D0]">
                Account Role
                <span className="text-rose-400" aria-hidden="true">
                  {' '}
                  *
                </span>
              </span>
              <div
                role="group"
                aria-labelledby="register-role-label"
                className="grid grid-cols-2 gap-3"
              >
                {[
                  { value: ROLES.STUDENT, label: 'Student' },
                  { value: ROLES.RECRUITER, label: 'Recruiter' },
                ].map((opt) => {
                  const selected = role === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={submitting}
                      onClick={() => {
                        setRole(opt.value);
                        setFieldErrors((prev) => ({ ...prev, role: undefined }));
                      }}
                      aria-pressed={selected}
                      className={`h-10 rounded-md border px-3 text-sm font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10] ${
                        selected
                          ? 'border-[#8275FF]/60 bg-[#8275FF]/15 text-[#F4F4F8]'
                          : 'border-[#292938] bg-[#0B0B10] text-[#C5C7D0] hover:bg-[#292938]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              {roleError && (
                <p role="alert" className="text-xs font-medium text-rose-400">
                  {roleError}
                </p>
              )}
            </div>

            <FormField
              id="register-name"
              label="Full Name"
              required
              error={fullNameError}
            >
              <input
                ref={fullNameRef}
                type="text"
                autoComplete="name"
                required
                disabled={submitting}
                value={fullName}
                onChange={(e) => handleFieldChange('fullName', e.target.value)}
                onBlur={(e) => handleFieldBlur('fullName', e.target.value)}
                className={getFormInputClassName(Boolean(fullNameError))}
                placeholder="Aarav Sharma"
              />
            </FormField>

            <FormField
              id="register-email"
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
              id="register-password"
              label="Password"
              required
              hint="Minimum 8 characters"
              error={passwordError}
            >
              <input
                ref={passwordRef}
                type="password"
                autoComplete="new-password"
                required
                disabled={submitting}
                value={password}
                onChange={(e) => handleFieldChange('password', e.target.value)}
                onBlur={(e) => handleFieldBlur('password', e.target.value)}
                className={getFormInputClassName(Boolean(passwordError))}
                placeholder="Minimum 8 characters"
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
              {submitting ? 'Creating account…' : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-sm text-[#C5C7D0]">
            Already have an account?{' '}
            <Link
              to="/login"
              className="rounded-sm font-medium text-[#8275FF] transition-colors duration-150 hover:text-[#9388FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
            >
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
