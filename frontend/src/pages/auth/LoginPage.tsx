import { useState, useEffect, type FormEvent } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  LogIn,
  Stethoscope,
  UserCheck,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  User,
  Calendar,
} from 'lucide-react';
import { AuthShell } from '@/components/auth/AuthShell';
import { useMockAuth } from '@/hooks/useMockAuth';

type PortalTab = 'patient' | 'clinician' | 'admin';

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

function resolvePortalParam(raw: string | null): PortalTab {
  const val = (raw || '').trim().toLowerCase();
  if (val === 'clinician' || val === 'doctor') return 'clinician';
  if (val === 'admin' || val === 'administrator') return 'admin';
  return 'patient';
}

function getDefaultRouteForRole(role: string): string {
  if (role === 'admin') return '/admin';
  if (role === 'clinician') return '/clinician';
  return '/dashboard';
}

function isRedirectAllowedForRole(path: string | undefined, role: string): boolean {
  if (!path || path === '/login' || path === '/') return false;
  if (path.startsWith('/admin')) return role === 'admin';
  if (path.startsWith('/clinician')) return role === 'clinician';
  if (path.startsWith('/research')) return role === 'researcher';
  if (path.startsWith('/ml-dashboard')) return role === 'ml_engineer';
  return true;
}

const PORTAL_INFO: Record<
  PortalTab,
  {
    label: string;
    title: string;
    subtitle: string;
    namePlaceholder: string;
    emailPlaceholder: string;
  }
> = {
  patient: {
    label: 'Patient',
    title: 'Patient Sign In',
    subtitle: 'Enter your Name, Age, Email, and Password to open your patient dashboard',
    namePlaceholder: 'e.g. Alex Morgan',
    emailPlaceholder: 'you@example.com',
  },
  clinician: {
    label: 'Doctor',
    title: 'Doctor Sign In',
    subtitle: 'Enter your Name, Age, Email, and Password to open the clinical dashboard',
    namePlaceholder: 'e.g. Dr. Sarah Chen',
    emailPlaceholder: 'doctor@hospital.org',
  },
  admin: {
    label: 'Admin',
    title: 'Admin Sign In',
    subtitle: 'Enter your Name, Age, Email, and Password to open the admin dashboard',
    namePlaceholder: 'e.g. Clinic Administrator',
    emailPlaceholder: 'admin@clinic.org',
  },
};

export function LoginPage() {
  const { loginWithCredentials, isAuthenticated, user } = useMockAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [portal, setPortal] = useState<PortalTab>(() =>
    resolvePortalParam(searchParams.get('portal') || searchParams.get('role'))
  );
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const justLoggedOut =
    searchParams.get('logged_out') === '1' ||
    Boolean((location.state as { loggedOut?: boolean })?.loggedOut);
  const redirectFrom = (location.state as { from?: { pathname?: string } })?.from?.pathname;

  useEffect(() => {
    const paramPortal = searchParams.get('portal') || searchParams.get('role');
    if (paramPortal) {
      setPortal(resolvePortalParam(paramPortal));
      setError('');
    }
  }, [searchParams]);

  useEffect(() => {
    if (isAuthenticated && user) {
      const target = isRedirectAllowedForRole(redirectFrom, user.role)
        ? redirectFrom!
        : getDefaultRouteForRole(user.role);
      navigate(target, { replace: true });
    }
  }, [isAuthenticated, user, navigate, redirectFrom]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanedName = name.trim();
    const parsedAge = Number(age);
    const cleanedEmail = email.trim().toLowerCase();

    if (!cleanedName) {
      setError('Please enter your Name.');
      return;
    }
    if (!age.trim() || !Number.isInteger(parsedAge) || parsedAge < 1 || parsedAge > 120) {
      setError('Please enter a valid Age between 1 and 120.');
      return;
    }
    if (!cleanedEmail || !EMAIL_REGEX.test(cleanedEmail)) {
      setError('Please enter a valid Email address (e.g. name@example.com).');
      return;
    }
    if (!password) {
      setError('Please enter a Password.');
      return;
    }

    setLoading(true);
    try {
      const authenticatedUser = await loginWithCredentials(
        {
          name: cleanedName,
          age: parsedAge,
          email: cleanedEmail,
          password,
          role: portal,
        },
        true
      );
      const target = isRedirectAllowedForRole(redirectFrom, authenticatedUser.role)
        ? redirectFrom!
        : getDefaultRouteForRole(authenticatedUser.role);
      navigate(target, { replace: true });
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to sign in. Please check your details and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const activeInfo = PORTAL_INFO[portal];

  return (
    <AuthShell title={activeInfo.title} subtitle={activeInfo.subtitle}>
      {/* Role Selector Tabs: Patient, Doctor, Admin */}
      <div className="mb-5 grid grid-cols-3 gap-1.5 rounded-xl bg-cool-100 p-1">
        <button
          type="button"
          onClick={() => {
            setPortal('patient');
            setError('');
          }}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
            portal === 'patient'
              ? 'bg-white text-primary-800 shadow-xs'
              : 'text-cool-600 hover:text-navy-900'
          }`}
        >
          <UserCheck className="h-3.5 w-3.5" />
          Patient
        </button>
        <button
          type="button"
          onClick={() => {
            setPortal('clinician');
            setError('');
          }}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
            portal === 'clinician'
              ? 'bg-white text-mint-800 shadow-xs'
              : 'text-cool-600 hover:text-navy-900'
          }`}
        >
          <Stethoscope className="h-3.5 w-3.5" />
          Doctor
        </button>
        <button
          type="button"
          onClick={() => {
            setPortal('admin');
            setError('');
          }}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
            portal === 'admin'
              ? 'bg-white text-amber-800 shadow-xs'
              : 'text-cool-600 hover:text-navy-900'
          }`}
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          Admin
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {justLoggedOut && !error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-primary-200 bg-primary-50/70 p-3 text-xs text-primary-900 animate-fade-in">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-primary-600 mt-0.5" />
            <div className="flex-1 leading-relaxed">
              You have been signed out. Select a role and enter your details to continue.
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700 animate-fade-in"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
            <div className="flex-1 leading-relaxed">{error}</div>
          </div>
        )}

        <div>
          <label htmlFor="login-name" className="label text-xs font-semibold text-navy-800">
            Name *
          </label>
          <div className="relative mt-1">
            <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cool-400" />
            <input
              id="login-name"
              name="name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              placeholder={activeInfo.namePlaceholder}
              className="input pl-9 text-sm"
              autoComplete="name"
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="login-age" className="label text-xs font-semibold text-navy-800">
            Age *
          </label>
          <div className="relative mt-1">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cool-400" />
            <input
              id="login-age"
              name="age"
              type="number"
              min={1}
              max={120}
              value={age}
              onChange={(e) => {
                setAge(e.target.value);
                setError('');
              }}
              placeholder="Enter age (e.g. 28)"
              className="input pl-9 text-sm"
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="login-email" className="label text-xs font-semibold text-navy-800">
            Email *
          </label>
          <div className="relative mt-1">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cool-400" />
            <input
              id="login-email"
              name="email"
              type="email"
              inputMode="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError('');
              }}
              placeholder={activeInfo.emailPlaceholder}
              className="input pl-9 text-sm"
              autoComplete="email"
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="login-password" className="label text-xs font-semibold text-navy-800">
            Password *
          </label>
          <div className="relative mt-1">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cool-400" />
            <input
              id="login-password"
              name="password"
              type={showPw ? 'text' : 'password'}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError('');
              }}
              placeholder="Enter password"
              className="input pl-9 pr-10 text-sm"
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-cool-400 hover:text-navy-700 transition"
              aria-label={showPw ? 'Hide password' : 'Show password'}
            >
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className={`btn-primary w-full justify-center py-2.5 text-sm font-semibold shadow-sm transition ${
            portal === 'clinician'
              ? 'bg-mint-700 hover:bg-mint-800 border-mint-700'
              : portal === 'admin'
              ? 'bg-amber-600 hover:bg-amber-700 border-amber-600'
              : ''
          }`}
        >
          <LogIn className="h-4 w-4" />
          {loading ? 'Signing In...' : `Sign In as ${activeInfo.label}`}
        </button>
      </form>
    </AuthShell>
  );
}
