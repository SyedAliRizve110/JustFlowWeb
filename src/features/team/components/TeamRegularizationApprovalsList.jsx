import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ClipboardCheck, X } from 'lucide-react';
import { PERMISSIONS } from '@/app/permissions';
import {
  approveRegularizationApi,
  getPendingRegularizationsApi,
  rejectRegularizationApi,
} from '@/features/attendance/api/attendance.api';
import { useAuth } from '@/shared/auth/AuthContext';
import { isSelfEmployee } from '@/shared/auth/ownership';
import { formatAttendanceTime } from '@/shared/lib/dateUtils';
import { queryKeys } from '@/shared/lib/queryKeys';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  FormDrawer,
  SkeletonTable,
  StatusBadge,
} from '@/shared/ui';

const MAX_REJECTION_LEN = 500;

export function TeamRegularizationApprovalsList() {
  const { user, hasAnyPermission } = useAuth();
  const queryClient = useQueryClient();
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionError, setActionError] = useState('');

  const canReview = hasAnyPermission([
    PERMISSIONS.TEAM_MANAGE,
    PERMISSIONS.ATTENDANCE_MANAGE,
    PERMISSIONS.LEAVE_MANAGE,
  ]);

  const {
    data: requests = [],
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: queryKeys.attendance.regularizationPending,
    queryFn: getPendingRegularizationsApi,
    enabled: canReview,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.attendance.all });
  };

  const approveMutation = useMutation({
    mutationFn: approveRegularizationApi,
    onMutate: () => setActionError(''),
    onSuccess: invalidate,
    onError: (err) => {
      setActionError(err?.message || 'Unable to approve regularization request.');
    },
  });

  const rejectMutation = useMutation({
    mutationFn: rejectRegularizationApi,
    onMutate: () => setActionError(''),
    onSuccess: () => {
      setRejectTarget(null);
      setRejectionReason('');
      invalidate();
    },
    onError: (err) => {
      setActionError(err?.message || 'Unable to reject regularization request.');
    },
  });

  return (
    <>
      <Card>
        <CardHeader>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Attendance Approvals</h2>
            <p className="text-xs text-slate-500">
              Review pending attendance regularization requests
            </p>
          </div>
        </CardHeader>
        <CardContent>
          {actionError && (
            <div
              role="alert"
              className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
            >
              {actionError}
            </div>
          )}

          {isLoading ? (
            <SkeletonTable rows={4} />
          ) : isError ? (
            <p className="text-xs text-rose-600">
              {error?.message || 'Unable to load pending regularization requests.'}
            </p>
          ) : requests.length === 0 ? (
            <EmptyState
              icon={ClipboardCheck}
              title="No pending regularizations"
              description="All attendance regularization requests have been reviewed."
            />
          ) : (
            <ul className="divide-y divide-hairline">
              {requests.map((req) => {
                const isSelf = isSelfEmployee(req.employeeId, user?.employeeId);
                const dateStr = String(req.date).slice(0, 10);
                const hasOriginal = Boolean(req.attendanceId && req.originalClockInTime);

                return (
                  <li
                    key={req.id}
                    className="flex flex-wrap items-start justify-between gap-3 py-3 text-xs first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-900">
                          {req.employeeName || 'Employee'}
                        </span>
                        <StatusBadge variant="warning">Pending</StatusBadge>
                        {!hasOriginal && <StatusBadge variant="neutral">Missed Day</StatusBadge>}
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {[req.departmentName, req.branchName, dateStr]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                      <p className="tabular-nums text-[11px] text-slate-700">
                        {hasOriginal ? (
                          <>
                            Original:{' '}
                            <span className="text-slate-500">
                              {formatAttendanceTime(dateStr, req.originalClockInTime)} –{' '}
                              {req.originalClockOutTime
                                ? formatAttendanceTime(dateStr, req.originalClockOutTime)
                                : '—'}
                            </span>{' '}
                            →{' '}
                          </>
                        ) : null}
                        Requested:{' '}
                        <span className="font-semibold text-aqua-700">
                          {formatAttendanceTime(dateStr, req.requestedClockInTime)} –{' '}
                          {formatAttendanceTime(dateStr, req.requestedClockOutTime)}
                        </span>{' '}
                        ({Number(req.calculatedWorkedHours || 0).toFixed(1)}h)
                      </p>
                      {req.reason && <p className="text-[11px] text-slate-600">{req.reason}</p>}
                    </div>

                    {canReview && !isSelf ? (
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          isLoading={
                            approveMutation.isPending && approveMutation.variables === req.id
                          }
                          disabled={approveMutation.isPending || rejectMutation.isPending}
                          onClick={() => approveMutation.mutate(req.id)}
                        >
                          <Check className="mr-1 h-3.5 w-3.5" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={approveMutation.isPending || rejectMutation.isPending}
                          onClick={() => {
                            setActionError('');
                            setRejectionReason('');
                            setRejectTarget(req);
                          }}
                        >
                          <X className="mr-1 h-3.5 w-3.5" />
                          Reject
                        </Button>
                      </div>
                    ) : isSelf ? (
                      <span className="text-[11px] text-slate-400">Own request</span>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <FormDrawer
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => !open && setRejectTarget(null)}
        title="Reject Regularization Request"
        description={
          rejectTarget
            ? `${rejectTarget.employeeName} · ${String(rejectTarget.date).slice(0, 10)}`
            : ''
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!rejectTarget) return;
            rejectMutation.mutate({
              requestId: rejectTarget.id,
              rejectionReason: rejectionReason.trim(),
            });
          }}
          className="space-y-4"
        >
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-medium text-slate-700">Reason (optional)</label>
              <span className="tabular-nums text-[11px] text-slate-400">
                {rejectionReason.length}/{MAX_REJECTION_LEN}
              </span>
            </div>
            <textarea
              rows={3}
              maxLength={MAX_REJECTION_LEN}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Provide a reason for rejection..."
              className="w-full rounded-lg border border-hairline bg-white px-3 py-2 text-xs text-slate-900 focus:border-aqua-600 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" isLoading={rejectMutation.isPending}>
              Confirm Reject
            </Button>
          </div>
        </form>
      </FormDrawer>
    </>
  );
}
