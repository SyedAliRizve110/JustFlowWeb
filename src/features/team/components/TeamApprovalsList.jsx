import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ClipboardCheck, X } from 'lucide-react';
import { PERMISSIONS } from '@/app/permissions';
import {
  approveLeaveRequestApi,
  getManagerLeaveRequestsApi,
  rejectLeaveRequestApi,
} from '@/features/leaves/api/leaves.api';
import { useAuth } from '@/shared/auth/AuthContext';
import { canActOnLeaveRequest } from '@/shared/auth/ownership';
import { formatUtcIsoDate } from '@/shared/lib/dateUtils';
import { LEAVE_STATUS_META, LeaveRequestStatus } from '@/shared/lib/enums';
import { queryKeys } from '@/shared/lib/queryKeys';
import { Button, Card, CardContent, CardHeader, EmptyState, FormDrawer, SkeletonTable, StatusBadge } from '@/shared/ui';

export function TeamApprovalsList({ managerId }) {
  const { user, hasPermission } = useAuth();
  const queryClient = useQueryClient();
  const [filterPending, setFilterPending] = useState(true);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const { data: requests = [], isLoading, isError, error } = useQuery({
    queryKey: queryKeys.leaves.managerQueue(managerId),
    queryFn: () => getManagerLeaveRequestsApi(managerId),
    enabled: Boolean(managerId),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.leaves.requestsRoot });
    queryClient.invalidateQueries({ queryKey: queryKeys.leaves.balancesRoot });
    queryClient.invalidateQueries({ queryKey: queryKeys.attendance.all });
  };

  const approveMutation = useMutation({
    mutationFn: approveLeaveRequestApi,
    onSuccess: invalidate,
  });

  const rejectMutation = useMutation({
    mutationFn: rejectLeaveRequestApi,
    onSuccess: () => {
      setRejectTarget(null);
      setRejectionReason('');
      invalidate();
    },
  });

  const visible = filterPending
    ? requests.filter((r) => r.status === LeaveRequestStatus.Pending)
    : requests;

  const canReview =
    hasPermission(PERMISSIONS.TEAM_MANAGE) || hasPermission(PERMISSIONS.LEAVE_MANAGE);
  const canApprove = canReview;
  const canReject = canReview;

  return (
    <>
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Leave Approvals</h2>
            <p className="text-xs text-slate-500">Review direct reportees&apos; leave requests</p>
          </div>
          <div className="flex gap-1.5">
            <Button size="sm" variant={filterPending ? 'primary' : 'secondary'} onClick={() => setFilterPending(true)}>
              Pending
            </Button>
            <Button size="sm" variant={!filterPending ? 'primary' : 'secondary'} onClick={() => setFilterPending(false)}>
              All
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <SkeletonTable rows={4} />
          ) : isError ? (
            <p className="text-xs text-rose-600">{error?.message || 'Unable to load leave requests.'}</p>
          ) : visible.length === 0 ? (
            <EmptyState
              icon={ClipboardCheck}
              title="No leave requests"
              description={filterPending ? 'No pending requests waiting for approval.' : 'No team leave requests found.'}
            />
          ) : (
            <ul className="divide-y divide-hairline">
              {visible.map((leave) => {
                const statusMeta = LEAVE_STATUS_META[leave.status] || { label: leave.statusName || 'Unknown', variant: 'neutral' };
                const canAct = canActOnLeaveRequest({ leave, currentEmployeeId: user?.employeeId, hasPermission });

                return (
                  <li key={leave.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs first:pt-0 last:pb-0">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900">{leave.employeeName}</span>
                        <StatusBadge variant={statusMeta.variant}>{statusMeta.label}</StatusBadge>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {leave.leaveTypeName} · {formatUtcIsoDate(leave.startDate)} – {formatUtcIsoDate(leave.endDate)} ({leave.numberOfDays}d)
                      </p>
                      {leave.reason && <p className="text-[11px] text-slate-600">{leave.reason}</p>}
                    </div>

                    {canAct && (
                      <div className="flex items-center gap-2">
                        {canApprove && (
                          <Button
                            size="sm"
                            isLoading={approveMutation.isPending}
                            onClick={() => approveMutation.mutate(leave.id)}
                          >
                            <Check className="mr-1 h-3.5 w-3.5" />
                            Approve
                          </Button>
                        )}
                        {canReject && (
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => {
                              setRejectionReason('');
                              setRejectTarget(leave);
                            }}
                          >
                            <X className="mr-1 h-3.5 w-3.5" />
                            Reject
                          </Button>
                        )}
                      </div>
                    )}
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
        title="Reject Leave Request"
        description={rejectTarget ? `${rejectTarget.employeeName} · ${rejectTarget.leaveTypeName}` : ''}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!rejectTarget) return;
            rejectMutation.mutate({ leaveId: rejectTarget.id, rejectionReason: rejectionReason.trim() });
          }}
          className="space-y-4"
        >
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Reason (optional)</label>
            <textarea
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Provide a reason for rejection..."
              className="w-full rounded-lg border border-hairline bg-white px-3 py-2 text-xs text-slate-900 focus:border-aqua-600 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setRejectTarget(null)}>Cancel</Button>
            <Button type="submit" variant="danger" isLoading={rejectMutation.isPending}>Confirm Reject</Button>
          </div>
        </form>
      </FormDrawer>
    </>
  );
}
