import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { adjustLeaveBalanceApi } from '@/features/leaves/api/leaves.api';
import { normalizeApiError } from '@/shared/api/errorNormalizer';
import { queryKeys } from '@/shared/lib/queryKeys';
import { Button, FormDrawer } from '@/shared/ui';

export function AdjustBalanceDrawer({ balance, open, onClose }) {
  const queryClient = useQueryClient();

  const [mode, setMode] = useState('delta'); // 'delta' | 'override'
  const [adjustmentDays, setAdjustmentDays] = useState('0');
  const [totalAllocated, setTotalAllocated] = useState('');
  const [reason, setReason] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (balance) {
      setErrorMsg('');
      setMode('delta');
      setAdjustmentDays('0');
      setTotalAllocated(String(balance.totalAllocated ?? 0));
      setReason('');
    }
  }, [balance]);

  const mutation = useMutation({
    mutationFn: adjustLeaveBalanceApi,
    onSuccess: () => {
      setErrorMsg('');
      queryClient.invalidateQueries({ queryKey: queryKeys.leaves.balancesRoot });
      onClose();
    },
    onError: (err) => setErrorMsg(normalizeApiError(err).message),
  });

  if (!balance) return null;

  const currentTotal = Number(balance.totalAllocated ?? 0);
  const currentUsed = Number(balance.used ?? 0);
  const projectedTotal =
    mode === 'delta' ? currentTotal + Number(adjustmentDays || 0) : Number(totalAllocated || 0);
  const projectedAvailable = projectedTotal - currentUsed + Number(balance.carriedForward ?? 0);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (projectedTotal < 0 || projectedAvailable < 0) {
      setErrorMsg('Adjustment cannot result in a negative leave balance.');
      return;
    }

    mutation.mutate({
      id: balance.id,
      employeeId: balance.employeeId,
      leaveTypeId: balance.leaveTypeId,
      year: balance.year,
      adjustmentDays: mode === 'delta' ? Number(adjustmentDays) : null,
      totalAllocated: mode === 'override' ? Number(totalAllocated) : null,
      reason,
    });
  };

  const inputCls =
    'mt-1 w-full rounded-lg border border-hairline bg-white px-3 py-2 text-xs text-slate-900 focus:border-aqua-600 focus:outline-none';

  return (
    <FormDrawer
      open={open}
      onOpenChange={(v) => !v && onClose()}
      title="Adjust Leave Balance"
      description={`${balance.employeeName} — ${balance.leaveTypeName} (${balance.year})`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {errorMsg}
          </div>
        )}
        <div className="grid grid-cols-3 gap-2 rounded-xl border border-hairline bg-slate-50 p-3 text-center text-xs">
          <div>
            <p className="text-[11px] text-slate-500">Allocated</p>
            <p className="font-semibold text-slate-900">{balance.totalAllocated}</p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500">Used</p>
            <p className="font-semibold text-slate-900">{balance.used}</p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500">Available</p>
            <p className="font-semibold text-aqua-700">{balance.available}</p>
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            variant={mode === 'delta' ? 'primary' : 'secondary'}
            onClick={() => setMode('delta')}
          >
            Add / Subtract (+/-)
          </Button>
          <Button
            type="button"
            size="sm"
            variant={mode === 'override' ? 'primary' : 'secondary'}
            onClick={() => setMode('override')}
          >
            Set Total Allocated
          </Button>
        </div>

        {mode === 'delta' ? (
          <div>
            <label className="text-xs font-medium text-slate-700">
              Adjustment Days (use negative to deduct)
            </label>
            <input
              type="number"
              step="0.5"
              value={adjustmentDays}
              onChange={(e) => setAdjustmentDays(e.target.value)}
              className={inputCls}
              required
            />
          </div>
        ) : (
          <div>
            <label className="text-xs font-medium text-slate-700">New Total Allocated</label>
            <input
              type="number"
              min="0"
              step="0.5"
              value={totalAllocated}
              onChange={(e) => setTotalAllocated(e.target.value)}
              className={inputCls}
              required
            />
          </div>
        )}

        <div className="rounded-lg border border-hairline bg-aqua-50/40 px-3 py-2 text-xs text-slate-700">
          Projected Available Balance:{' '}
          <span className={`font-semibold ${projectedAvailable < 0 ? 'text-red-600' : 'text-aqua-700'}`}>
            {projectedAvailable} days
          </span>
        </div>

        <div>
          <label className="text-xs font-medium text-slate-700">Reason</label>
          <textarea
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g., Compensatory off credit or policy adjustment"
            className={inputCls}
          />
        </div>

        <div className="flex justify-end gap-2 pt-3">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={mutation.isPending}>
            Save Adjustment
          </Button>
        </div>
      </form>
    </FormDrawer>
  );
}
