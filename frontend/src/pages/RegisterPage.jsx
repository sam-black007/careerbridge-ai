import { useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLES, ROLE_HOME_PATHS } from '../utils/constants';
import AuthShell from '../components/AuthShell';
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
  const [showPassword, setShowPassword] = useState(false);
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
    <AuthShell
      title="Create your account"
      subtitle="Register as a Student or Recruiter to join the campus cycle."
    >
      {error && (
        <ErrorBanner message={error.message} details={error.details} />
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <span id="register-role-label" className="block text-sm font-medium text-[#D4D6E0]">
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
                  className={`h-10 rounded-md border px-3 text-sm font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#14141D] ${
                    selected
                      ? 'border-[#8275FF]/70 bg-[#8275FF]/15 text-[#F7F7FA]'
                      : 'border-[#262636] bg-[#0B0B10] text-[#D4D6E0] hover:bg-[#1B1B26]'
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
          {(a11yProps) => (
            <div className="relative">
              <input
                {...a11yProps}
                ref={passwordRef}
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                disabled={submitting}
                value={password}
                onChange={(e) => handleFieldChange('password', e.target.value)}
                onBlur={(e) => handleFieldBlur('password', e.target.value)}
                className={getFormInputClassName(Boolean(passwordError), 'pr-10')}
                placeholder="Minimum 8 characters"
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
          {submitting ? 'Creating account…' : 'Create Account'}
        </button>
      </form>

      <p className="text-center text-sm text-[#D4D6E0]">
        Already have an account?{' '}
        <Link
          to="/login"
          className="rounded-sm font-medium text-[#A89FFF] transition-colors duration-150 hover:text-[#C2BCFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#14141D]"
        >
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
