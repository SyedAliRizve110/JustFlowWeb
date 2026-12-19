import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { submitRegularizationApi } from '@/features/attendance/api/attendance.api';
import {
  isRealAttendanceRow,
  localTimeToUtcTimeOnly,
} from '@/features/attendance/lib/attendanceUtils';
import {
  isWeekend,
  parseUtcAttendanceTimestamp,
  toISODate,
} from '@/shared/lib/dateUtils';
import { queryKeys } from '@/shared/lib/queryKeys';
import { Button, DatePicker, FormDrawer } from '@/shared/ui';

const MAX_REASON_LEN = 500;

function toLocalInputTime(dateStr, utcTimeStr, fallback) {
  const parsed = parseUtcAttendanceTimestamp(dateStr, utcTimeStr);
  return parsed ? parsed.format('HH:mm') : fallback;
}

export function RegularizeAttendanceModal({
  open,
  onOpenChange,
  employeeId,
  employeeStartDate = null,
  initialDate = '',
  targetSession = null,
}) {
  const queryClient = useQueryClient();
  const today = toISODate();

  const isExistingSession = isRealAttendanceRow(targetSession);
  const lockedDate = Boolean(targetSession?.date);

  const [date, setDate] = useState('');
  const [clockInTime, setClockInTime] = useState('09:00');
  const [clockOutTime, setClockOutTime] = useState('18:00');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const baseDate = targetSession?.date
      ? String(targetSession.date).slice(0, 10)
      : initialDate
        ? String(initialDate).slice(0, 10)
        : today;

    setDate(baseDate);
    setClockInTime(
      targetSession?.requestedClockInTime
        ? toLocalInputTime(baseDate, targetSession.requestedClockInTime, '09:00')
        : isExistingSession
          ? toLocalInputTime(baseDate, targetSession.clockInTime, '09:00')
          : '09:00'
    );
    setClockOutTime(
      targetSession?.requestedClockOutTime
        ? toLocalInputTime(baseDate, targetSession.requestedClockOutTime, '18:00')
        : isExistingSession && !targetSession?.isAutoClockedOut
          ? toLocalInputTime(baseDate, targetSession.clockOutTime, '18:00')
          : '18:00'
    );
    setReason('');
    setError('');
  }, [open, targetSession, initialDate, today, isExistingSession]);

  const mutation = useMutation({
    mutationFn: submitRegularizationApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.attendance.all });
      onOpenChange(false);
    },
    onError: (err) => {
      setError(err?.message || 'Unable to submit regularization request.');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!date) {
      setError('Please select a date.');
      return;
    }
    if (date > today) {
      setError('Cannot regularize attendance for a future date.');
      return;
    }
    if (employeeStartDate && date < employeeStartDate) {
      setError('Cannot regularize attendance before your joining date.');
      return;
    }
    if (isWeekend(date)) {
      setError('Regularization is only allowed on weekdays (Monday to Friday).');
      return;
    }
    if (!clockInTime || !clockOutTime) {
      setError('Please provide both clock-in and clock-out times.');
      return;
    }
    if (clockOutTime <= clockInTime) {
      setError('Clock-out time must be later than clock-in time.');
      return;
    }

    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      setError('Please provide a reason for regularization.');
      return;
    }

    const clockInUtc = localTimeToUtcTimeOnly(date, clockInTime);
    const clockOutUtc = localTimeToUtcTimeOnly(date, clockOutTime);
    if (!clockInUtc || !clockOutUtc) {
      setError('Invalid time selected.');
      return;
    }
    if (clockOutUtc <= clockInUtc) {
      setError(
        'Selected shift crosses midnight in UTC, which is not supported yet. Please adjust your times.'
      );
      return;
    }

    mutation.mutate({
      employeeId,
      attendanceId: isExistingSession ? targetSession.id : null,
      date,
      clockInTime: clockInUtc,
      clockOutTime: clockOutUtc,
      reason: trimmedReason,
    });
  };

  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      title={isExistingSession ? 'Regularize Attendance Session' : 'Request Attendance Regularization'}
      description="Times are entered in your local timezone and reviewed by your manager or HR."
      footer={
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={mutation.isPending}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" form="regularize-attendance-form" isLoading={mutation.isPending}>
            Submit Request
          </Button>
        </div>
      }
    >
      <form id="regularize-attendance-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
          >
            {error}
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Date</label>
          <DatePicker
            value={date}
            min={employeeStartDate || undefined}
            max={today}
            disabled={lockedDate}
            onChange={setDate}
            placeholder="Select date"
            ariaLabel="Regularization date"
          />
          {isExistingSession && targetSession?.isAutoClockedOut && (
            <p className="mt-1 text-[11px] text-amber-700">
              This session was automatically closed at day end. Enter your actual departure time.
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Clock In (Local)
            </label>
            <input
              type="time"
              value={clockInTime}
              onChange={(e) => setClockInTime(e.target.value)}
              required
              className="tabular-nums w-full rounded-lg border border-hairline bg-white px-3 py-2 text-xs text-slate-900 focus:border-aqua-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Clock Out (Local)
            </label>
            <input
              type="time"
              value={clockOutTime}
              onChange={(e) => setClockOutTime(e.target.value)}
              required
              className="tabular-nums w-full rounded-lg border border-hairline bg-white px-3 py-2 text-xs text-slate-900 focus:border-aqua-600 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-xs font-medium text-slate-700">Reason</label>
            <span className="tabular-nums text-[11px] text-slate-400">
              {reason.length}/{MAX_REASON_LEN}
            </span>
          </div>
          <textarea
            rows={4}
            maxLength={MAX_REASON_LEN}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g., Forgot to clock out after client call / worked from client site..."
            required
            className="w-full rounded-lg border border-hairline bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-aqua-600 focus:outline-none"
          />
        </div>
      </form>
    </FormDrawer>
  );
}
