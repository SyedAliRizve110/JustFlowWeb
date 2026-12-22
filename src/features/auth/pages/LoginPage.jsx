import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  Loader2,
  ShieldCheck,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
import { PERMISSIONS } from '@/app/permissions';
import { useAuth } from '@/shared/auth/AuthContext';
import { ForgotPasswordModal } from '@/features/auth/components/ForgotPasswordModal';
import { LoginForm } from '@/features/auth/components/LoginForm';

const DEMO_ROLES = [
  {
    key: 'admin',
    label: 'Admin',
    subtitle: 'All 19 permissions',
    icon: ShieldCheck,
    email: import.meta.env.VITE_DEMO_ADMIN_EMAIL || '',
    password: import.meta.env.VITE_DEMO_ADMIN_PASSWORD || '',
  },
  {
    key: 'hr',
    label: 'HR',
    subtitle: 'Onboarding & leaves',
    icon: Briefcase,
    email: import.meta.env.VITE_DEMO_HR_EMAIL || '',
    password: import.meta.env.VITE_DEMO_HR_PASSWORD || '',
  },
  {
    key: 'manager',
    label: 'Manager',
    subtitle: 'Team & approvals',
    icon: Users,
    email: import.meta.env.VITE_DEMO_MANAGER_EMAIL || '',
    password: import.meta.env.VITE_DEMO_MANAGER_PASSWORD || '',
  },
  {
    key: 'employee',
    label: 'Employee',
    subtitle: 'Self-service view',
    icon: User,
    email: import.meta.env.VITE_DEMO_EMPLOYEE_EMAIL || '',
    password: import.meta.env.VITE_DEMO_EMPLOYEE_PASSWORD || '',
  },
];

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [errorMessage, setErrorMessage] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);
  const [activeDemoKey, setActiveDemoKey] = useState('');

  if (isAuthenticated) {
    const target = location.state?.from?.pathname || '/';
    return <Navigate to={target} replace />;
  }

  const isSessionExpired = searchParams.get('sessionExpired') === '1';
  const showDemoCard = searchParams.get('demo') === '1';
  const hasAnyDemoConfigured = DEMO_ROLES.some((r) => r.email && r.password);

  const handleLogin = async (values) => {
    setErrorMessage('');
    try {
      const data = await login(values);
      const explicitTarget = location.state?.from?.pathname;
      const needsSetup =
        !explicitTarget &&
        data?.isSetupCompleted === false &&
        Array.isArray(data?.permissions) &&
        data.permissions.includes(PERMISSIONS.TENANT_MANAGE);
      navigate(needsSetup ? '/setup' : explicitTarget || '/', { replace: true });
    } catch (err) {
      setErrorMessage(err.message || 'Invalid email or password.');
    }
  };

  const handleDemoLogin = async (role) => {
    if (!role.email || !role.password) {
      setErrorMessage(`${role.label} demo login is not configured yet.`);
      return;
    }
    setActiveDemoKey(role.key);
    try {
      await handleLogin({ email: role.email, password: role.password });
    } finally {
      setActiveDemoKey('');
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-md space-y-4">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-aqua-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to JustFlow Overview
        </Link>

        <div className="rounded-2xl border border-hairline bg-surface p-6 shadow-sm sm:p-8">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-aqua-600 text-white shadow-xs">
              <span className="text-base font-bold tracking-tight">JF</span>
            </div>
            <h1 className="text-xl font-semibold text-slate-900">Sign in to JustFlow</h1>
            <p className="mt-1 text-xs text-slate-500">HRMS &amp; People Workspace</p>
          </div>

          {showDemoCard && (
            <div className="mb-5 rounded-xl border border-aqua-100 bg-aqua-50/70 p-3.5 text-xs text-slate-700">
              <div className="mb-2.5 flex items-center gap-1.5 font-semibold text-aqua-700">
                <Sparkles className="h-3.5 w-3.5" />
                One-Click Demo Company Login
              </div>

              {hasAnyDemoConfigured ? (
                <div className="grid grid-cols-2 gap-2">
                  {DEMO_ROLES.map((role) => {
                    const Icon = role.icon;
                    const configured = Boolean(role.email && role.password);
                    const isLoading = activeDemoKey === role.key;
                    const isBusy = Boolean(activeDemoKey);

                    return (
                      <button
                        key={role.key}
                        type="button"
                        disabled={!configured || isBusy}
                        onClick={() => handleDemoLogin(role)}
                        className="flex flex-col items-start gap-1 rounded-lg border border-aqua-100 bg-white px-3 py-2.5 text-left transition-colors hover:border-aqua-500 hover:bg-aqua-50/40 disabled:cursor-not-allowed disabled:opacity-55"
                      >
                        <div className="flex w-full items-center justify-between gap-1">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                            <Icon className="h-3.5 w-3.5 text-aqua-600" />
                            {role.label}
                          </span>
                          {isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-aqua-600" />}
                        </div>
                        <span className="text-[11px] text-slate-500">{role.subtitle}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="rounded-lg border border-aqua-100 bg-white px-3 py-2 text-[11px] text-slate-600">
                  Demo environment variables are not configured yet. Sign in manually below or add
                  <code className="mx-1 font-mono text-[10px] text-aqua-700">VITE_DEMO_*</code>
                  variables in Vercel.
                </p>
              )}
            </div>
          )}

          {isSessionExpired && !errorMessage && (
            <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800">
              Your session expired. Please sign in again to continue.
            </div>
          )}

          <LoginForm
            onSubmit={handleLogin}
            errorMessage={errorMessage}
            onForgotPassword={() => setForgotOpen(true)}
          />

          <div className="mt-6 border-t border-hairline pt-4 text-center text-xs text-slate-500">
            New company?{' '}
            <Link to="/register-company" className="font-semibold text-aqua-700 hover:underline">
              Setup your company →
            </Link>
          </div>
        </div>
      </div>

      <ForgotPasswordModal open={forgotOpen} onOpenChange={setForgotOpen} />
    </main>
  );
}
