import { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { CheckCircle2, X } from 'lucide-react';
import {
  requestPasswordResetOtpApi,
  resetPasswordWithOtpApi,
} from '@/features/auth/api/auth.api';
import { Button } from '@/shared/ui';

export function ForgotPasswordModal({ open, onOpenChange }) {
  const [step, setStep] = useState('email'); // 'email' | 'verify' | 'done'
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setInterval(() => setCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [cooldown]);

  const resetModal = () => {
    setStep('email');
    setOtp('');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
    setInfo('');
  };

  const handleOpenChange = (next) => {
    if (!next) resetModal();
    onOpenChange(next);
  };

  const handleSendOtp = async (e) => {
    e?.preventDefault();
    setError('');
    if (!email.trim()) {
      setError('Please enter your work email address.');
      return;
    }
    setIsPending(true);
    try {
      const res = await requestPasswordResetOtpApi({ email: email.trim() });
      setInfo(res?.message || 'If an account exists for this email, a 6-digit OTP has been sent.');
      setCooldown(60);
      setStep('verify');
    } catch (err) {
      setError(err.message || 'Could not send reset OTP.');
    } finally {
      setIsPending(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    if (!otp.trim()) return setError('Please enter the 6-digit OTP.');
    if (newPassword.length < 8) return setError('New password must be at least 8 characters.');
    if (newPassword !== confirmPassword) return setError('Passwords do not match.');

    setIsPending(true);
    try {
      await resetPasswordWithOtpApi({
        email: email.trim(),
        otp: otp.trim(),
        newPassword,
      });
      setStep('done');
    } catch (err) {
      setError(err.message || 'Invalid or expired OTP.');
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-hairline bg-surface p-5 shadow-xl focus:outline-none">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <Dialog.Title className="text-base font-semibold text-slate-900">
                Reset Password
              </Dialog.Title>
              <Dialog.Description className="mt-0.5 text-xs text-slate-500">
                {step === 'email' && 'We will email a 6-digit OTP valid for 10 minutes.'}
                {step === 'verify' && `Enter the OTP sent to ${email}`}
                {step === 'done' && 'Your password has been updated.'}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button type="button" className="rounded p-1 text-slate-400 hover:text-slate-700">
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          {error && (
            <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          {step === 'email' && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full rounded-lg border border-hairline px-3.5 py-2.5 text-sm focus:border-aqua-600 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => handleOpenChange(false)}>
                  Cancel
                </Button>
                <Button type="submit" isLoading={isPending}>
                  Send OTP
                </Button>
              </div>
            </form>
          )}

          {step === 'verify' && (
            <form onSubmit={handleResetPassword} className="space-y-3.5">
              {info && (
                <div className="rounded-lg border border-aqua-100 bg-aqua-50 px-3 py-2 text-xs text-aqua-700">
                  {info}
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">6-Digit OTP</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="123456"
                  className="tabular-nums w-full rounded-lg border border-hairline px-3.5 py-2 text-sm tracking-widest focus:border-aqua-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">New Password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full rounded-lg border border-hairline px-3.5 py-2 text-sm focus:border-aqua-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Confirm Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-lg border border-hairline px-3.5 py-2 text-sm focus:border-aqua-600 focus:outline-none"
                />
              </div>
              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  disabled={cooldown > 0 || isPending}
                  onClick={handleSendOtp}
                  className="text-xs font-medium text-aqua-600 hover:text-aqua-700 disabled:text-slate-400"
                >
                  {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Send New OTP'}
                </button>
                <Button type="submit" isLoading={isPending}>
                  Update Password
                </Button>
              </div>
            </form>
          )}

          {step === 'done' && (
            <div className="space-y-4 py-2 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <p className="text-sm text-slate-700">
                Password updated successfully. You can now sign in with your new password.
              </p>
              <Button className="w-full" onClick={() => handleOpenChange(false)}>
                Back to Sign In
              </Button>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
