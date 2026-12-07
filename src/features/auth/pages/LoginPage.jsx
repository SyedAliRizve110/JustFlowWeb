import { useState } from 'react';
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/shared/auth/AuthContext';
import { ForgotPasswordModal } from '@/features/auth/components/ForgotPasswordModal';
import { LoginForm } from '@/features/auth/components/LoginForm';

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [errorMessage, setErrorMessage] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);

  if (isAuthenticated) {
    const target = location.state?.from?.pathname || '/';
    return <Navigate to={target} replace />;
  }

  const isSessionExpired = searchParams.get('sessionExpired') === '1';

  const handleLogin = async (values) => {
    setErrorMessage('');
    try {
      await login(values);
      const target = location.state?.from?.pathname || '/';
      navigate(target, { replace: true });
    } catch (err) {
      setErrorMessage(err.message || 'Invalid email or password.');
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-hairline bg-surface p-6 shadow-sm sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-aqua-600 text-white shadow-xs">
            <span className="text-base font-bold tracking-tight">JF</span>
          </div>
          <h1 className="text-xl font-semibold text-slate-900">Sign in to JustFlow</h1>
          <p className="mt-1 text-xs text-slate-500">HRMS & People Workspace</p>
        </div>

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
      </div>

      <ForgotPasswordModal open={forgotOpen} onOpenChange={setForgotOpen} />
    </main>
  );
}
