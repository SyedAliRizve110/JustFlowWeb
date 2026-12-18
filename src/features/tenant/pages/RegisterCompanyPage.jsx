import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Building2, CheckCircle2, MailCheck } from 'lucide-react';
import {
  registerTenantApi,
  requestTenantRegistrationOtpApi,
} from '@/features/tenant/api/tenant.api';
import {
  detectBrowserTimeZone,
  getSupportedTimeZones,
  toWorkspaceSlug,
} from '@/features/tenant/utils/tenantUtils';
import { useAuth } from '@/shared/auth/AuthContext';
import { Button } from '@/shared/ui';

const inputClass =
  'w-full rounded-lg border border-hairline bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-aqua-600 focus:outline-none focus:ring-2 focus:ring-aqua-500/20';

export function RegisterCompanyPage() {
  const { isAuthenticated, establishSession } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [slugEdited, setSlugEdited] = useState(false);
  const [form, setForm] = useState(() => ({
    companyName: '',
    slug: '',
    adminFirstName: '',
    adminLastName: '',
    email: '',
    phone: '',
    industry: '',
    timeZoneId: detectBrowserTimeZone(),
    otp: '',
    password: '',
    confirmPassword: '',
  }));

  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const timeZones = useMemo(
    () => getSupportedTimeZones(form.timeZoneId),
    [form.timeZoneId]
  );

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const updateField = (key, value) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'companyName' && !slugEdited) {
        next.slug = toWorkspaceSlug(value);
      }
      return next;
    });
  };

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    if (!form.companyName.trim()) return setError('Company name is required.');
    if (!form.adminFirstName.trim()) return setError('Admin first name is required.');
    if (!form.email.trim()) return setError('Work email is required.');

    setSubmitting(true);
    try {
      const res = await requestTenantRegistrationOtpApi({
        companyName: form.companyName,
        slug: form.slug,
        adminFirstName: form.adminFirstName,
        email: form.email,
      });
      setInfoMessage(res?.message || `Verification OTP sent to ${form.email.trim()}.`);
      setStep(2);
    } catch (err) {
      setError(err?.message || 'Unable to send verification OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    setError('');
    setInfoMessage('');
    setResending(true);
    try {
      const res = await requestTenantRegistrationOtpApi({
        companyName: form.companyName,
        slug: form.slug,
        adminFirstName: form.adminFirstName,
        email: form.email,
      });
      setInfoMessage(res?.message || 'A fresh verification OTP was sent to your email.');
    } catch (err) {
      setError(err?.message || 'Unable to resend OTP right now.');
    } finally {
      setResending(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.otp.trim()) return setError('Please enter the verification OTP from your email.');
    if (form.password.length < 6) return setError('Password must be at least 6 characters.');
    if (form.password !== form.confirmPassword) return setError('Passwords do not match.');

    setSubmitting(true);
    try {
      const loginResponse = await registerTenantApi({
        companyName: form.companyName,
        slug: form.slug,
        adminFirstName: form.adminFirstName,
        adminLastName: form.adminLastName,
        email: form.email,
        password: form.password,
        otp: form.otp,
        phone: form.phone,
        industry: form.industry,
        timeZoneId: form.timeZoneId,
      });
      establishSession(loginResponse);
      navigate('/setup', { replace: true });
    } catch (err) {
      setError(err?.message || 'Unable to create workspace.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl border border-hairline bg-surface p-6 shadow-sm sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-aqua-600 text-white shadow-xs">
            <Building2 className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-semibold text-slate-900">Create your company workspace</h1>
          <p className="mt-1 text-xs text-slate-500">
            Step {step} of 2 · {step === 1 ? 'Workspace & Admin Details' : 'Verify Email & Set Password'}
          </p>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-2">
          <div
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
              step === 1
                ? 'border-aqua-600 bg-aqua-50 text-aqua-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
          >
            {step > 1 ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <span className="font-bold">1.</span>}
            Company Info
          </div>
          <div
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
              step === 2
                ? 'border-aqua-600 bg-aqua-50 text-aqua-800'
                : 'border-hairline bg-slate-50 text-slate-500'
            }`}
          >
            <span className="font-bold">2.</span>
            Verify Email & Password
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
          >
            {error}
          </div>
        )}

        {infoMessage && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-aqua-200 bg-aqua-50 px-3.5 py-2.5 text-xs font-medium text-aqua-900">
            <MailCheck className="h-4 w-4 shrink-0 text-aqua-700" />
            <span>{infoMessage}</span>
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Company Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.companyName}
                  onChange={(e) => updateField('companyName', e.target.value)}
                  placeholder="Acme Technologies Pvt Ltd"
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Workspace Slug
                </label>
                <input
                  type="text"
                  value={form.slug}
                  onChange={(e) => {
                    setSlugEdited(true);
                    updateField('slug', toWorkspaceSlug(e.target.value));
                  }}
                  placeholder="acme-technologies"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Admin First Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.adminFirstName}
                  onChange={(e) => updateField('adminFirstName', e.target.value)}
                  placeholder="Alex"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Admin Last Name
                </label>
                <input
                  type="text"
                  value={form.adminLastName}
                  onChange={(e) => updateField('adminLastName', e.target.value)}
                  placeholder="Morgan"
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Work Email <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  placeholder="alex@company.com"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Industry
                </label>
                <input
                  type="text"
                  value={form.industry}
                  onChange={(e) => updateField('industry', e.target.value)}
                  placeholder="Software / Services"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Phone
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  placeholder="+91 9876543210"
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Company Timezone
                </label>
                <select
                  value={form.timeZoneId}
                  onChange={(e) => updateField('timeZoneId', e.target.value)}
                  className={inputClass}
                >
                  {timeZones.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <Button type="submit" className="w-full" isLoading={submitting}>
              Send Verification OTP
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="rounded-lg border border-hairline bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
              Registering <strong className="text-slate-900">{form.companyName}</strong> for{' '}
              <strong className="text-slate-900">{form.email}</strong>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">
                  Email OTP <span className="text-rose-500">*</span>
                </label>
                <button
                  type="button"
                  disabled={resending}
                  onClick={handleResendOtp}
                  className="text-xs font-semibold text-aqua-700 hover:underline disabled:opacity-50"
                >
                  {resending ? 'Sending...' : 'Resend OTP'}
                </button>
              </div>
              <input
                type="text"
                required
                value={form.otp}
                onChange={(e) => updateField('otp', e.target.value)}
                placeholder="Enter 6-digit code"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Password <span className="text-rose-500">*</span>
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => updateField('password', e.target.value)}
                placeholder="At least 6 characters"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Confirm Password <span className="text-rose-500">*</span>
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={form.confirmPassword}
                onChange={(e) => updateField('confirmPassword', e.target.value)}
                placeholder="Re-enter password"
                className={inputClass}
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <Button
                type="button"
                variant="secondary"
                disabled={submitting}
                onClick={() => {
                  setError('');
                  setStep(1);
                }}
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <Button type="submit" className="flex-1" isLoading={submitting}>
                Create Workspace
              </Button>
            </div>
          </form>
        )}

        <div className="mt-6 border-t border-hairline pt-4 text-center text-xs text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-aqua-700 hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </main>
  );
}
