import { useEffect, useMemo, useState } from 'react';
import { useLeaveBalances } from '@/features/leaves/hooks/useLeaveBalances';
import {
  useActiveLeaveTypes,
  useCalculateLeaveDays,
  useLeaveActions,
} from '@/features/leaves/hooks/useLeaveRequests';
import { toISODate } from '@/shared/lib/dateUtils';
import { Button, DatePicker, FormDrawer } from '@/shared/ui';

export function ApplyLeaveDrawer({ open, onOpenChange, employeeId }) {
  const today = toISODate();
  const endOfYear = `${today.slice(0, 4)}-12-31`;
  const [leaveTypeId, setLeaveTypeId] = useState('');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [isHalfDay, setIsHalfDay] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const { data: leaveTypes = [] } = useActiveLeaveTypes();
  const selectedYear = Number((startDate || today).slice(0, 4));
  const { data: balances = [] } = useLeaveBalances(employeeId, selectedYear);
  const { applyLeave, isApplying } = useLeaveActions();

  useEffect(() => {
    if (!leaveTypeId && leaveTypes.length > 0) {
      setLeaveTypeId(leaveTypes[0].id);
    }
  }, [leaveTypeId, leaveTypes]);

  const handleToggleHalfDay = (checked) => {
    setIsHalfDay(checked);
    if (checked) setEndDate(startDate);
  };

  const handleStartDateChange = (val) => {
    setStartDate(val);
    if (isHalfDay || val > endDate) {
      setEndDate(val);
    }
  };

  const isCrossYear = Boolean(startDate && endDate && startDate.slice(0, 4) !== endDate.slice(0, 4));

  const { data: calc, isFetching: isCalculating } = useCalculateLeaveDays({
    employeeId,
    startDate,
    endDate,
    isHalfDay,
  });

  const selectedType = useMemo(
    () => leaveTypes.find((t) => t.id === leaveTypeId),
    [leaveTypes, leaveTypeId]
  );

  const selectedBalance = useMemo(
    () => balances.find((b) => b.leaveTypeId === leaveTypeId),
    [balances, leaveTypeId]
  );

  const workingDays = calc?.workingDays ?? 0;
  const isInsufficientPaid =
    Boolean(selectedType?.isPaid) &&
    workingDays > 0 &&
    (selectedBalance ? selectedBalance.available < workingDays : true);

  const isPastStart = Boolean(startDate && startDate < today);
  const isBeyondYear = Boolean(
    (startDate && startDate > endOfYear) || (endDate && endDate > endOfYear)
  );

  const canSubmit =
    Boolean(leaveTypeId && startDate && endDate) &&
    !isPastStart &&
    !isBeyondYear &&
    !isCrossYear &&
    !isCalculating &&
    workingDays > 0 &&
    !isInsufficientPaid &&
    !isApplying;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (startDate < today) {
      setError('Leave start date must be today or a future date.');
      return;
    }
    if (startDate > endOfYear || endDate > endOfYear) {
      setError(`Leave requests must be within ${today.slice(0, 4)}.`);
      return;
    }
    try {
      await applyLeave({
        employeeId,
        leaveTypeId,
        startDate,
        endDate,
        isHalfDay,
        reason,
      });
      setReason('');
      setIsHalfDay(false);
      onOpenChange(false);
    } catch (err) {
      // Preserve all form fields on 409 overlap / 400 validation errors
      setError(err?.message || 'Unable to submit leave request.');
    }
  };

  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      title="Apply for Leave"
      description="Weekends and public holidays are automatically excluded."
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" disabled={isApplying} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="apply-leave-form" isLoading={isApplying} disabled={!canSubmit}>
            Submit Request
          </Button>
        </div>
      }
    >
      <form id="apply-leave-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
          >
            {error}
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Leave Type</label>
          <select
            value={leaveTypeId}
            onChange={(e) => setLeaveTypeId(e.target.value)}
            className="w-full rounded-lg border border-hairline bg-white px-3 py-2.5 text-sm focus:border-aqua-600 focus:outline-none"
          >
            {leaveTypes.map((lt) => (
              <option key={lt.id} value={lt.id}>
                {lt.name} {lt.isPaid ? '(Paid)' : '(Unpaid)'}
              </option>
            ))}
          </select>
          {selectedBalance && (
            <p className="tabular-nums mt-1 text-xs text-slate-500">
              Available balance ({selectedYear}):{' '}
              <span className="font-semibold text-aqua-700">{selectedBalance.available} days</span>
            </p>
          )}
        </div>

        <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={isHalfDay}
            onChange={(e) => handleToggleHalfDay(e.target.checked)}
            className="h-4 w-4 rounded border-hairline text-aqua-600 focus:ring-aqua-500"
          />
          Half-Day Leave (0.5 day)
        </label>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Start Date</label>
            <DatePicker
              value={startDate}
              min={today}
              max={endOfYear}
              onChange={handleStartDateChange}
              placeholder="Select start date"
              ariaLabel="Start Date"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">End Date</label>
            <DatePicker
              align="right"
              value={endDate}
              min={startDate || today}
              max={endOfYear}
              disabled={isHalfDay}
              onChange={setEndDate}
              placeholder="Select end date"
              ariaLabel="End Date"
            />
          </div>
        </div>

        {isCrossYear && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            Leave requests cannot span across calendar years. Please submit separate requests per year.
          </div>
        )}

        {calc && !isCrossYear && (
          <div className="rounded-xl border border-aqua-100 bg-aqua-50/60 p-3 text-xs text-slate-700">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="tabular-nums">
                Calendar: <strong>{calc.calendarDays}</strong> · Weekends:{' '}
                <strong>{calc.weekendDays}</strong> · Holidays: <strong>{calc.holidayDays}</strong>
              </span>
              <span className="tabular-nums font-semibold text-aqua-700">
                Chargeable: {calc.workingDays} day(s)
              </span>
            </div>
            {workingDays === 0 && (
              <p className="mt-1.5 text-rose-600">
                Selected dates contain zero working days (weekends/holidays only).
              </p>
            )}
            {isInsufficientPaid && (
              <p className="mt-1.5 text-rose-600">
                Insufficient paid leave balance for {workingDays} working day(s).
              </p>
            )}
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Reason <span className="text-slate-400">(optional)</span>
          </label>
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Brief note for your manager..."
            className="w-full resize-none rounded-lg border border-hairline px-3 py-2 text-sm focus:border-aqua-600 focus:outline-none"
          />
        </div>
      </form>
    </FormDrawer>
  );
}
