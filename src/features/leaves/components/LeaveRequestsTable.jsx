import { useMemo, useState } from 'react';
import { PERMISSIONS } from '@/app/permissions';
import {
  useLeaveActions,
  useLeaveHistory,
  useUpcomingLeaves,
} from '@/features/leaves/hooks/useLeaveRequests';
import { useAuth } from '@/shared/auth/AuthContext';
import { canAccessEmployeeResource } from '@/shared/auth/ownership';
import { formatUtcIsoDate, isPastDate } from '@/shared/lib/dateUtils';
import { LEAVE_STATUS_META, LeaveRequestStatus } from '@/shared/lib/enums';
import { Button, Card, CardContent, CardHeader, ConfirmDialog, DataTable, StatusBadge } from '@/shared/ui';

export function LeaveRequestsTable({ employeeId }) {
  const { user, hasPermission } = useAuth();
  const currentYear = new Date().getFullYear();
  const [tab, setTab] = useState('upcoming'); // 'upcoming' | 'history'
  const [year, setYear] = useState(currentYear);
  const [pageNumber, setPageNumber] = useState(1);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelError, setCancelError] = useState('');

  const { data: upcoming = [], isLoading: loadingUpcoming } = useUpcomingLeaves(employeeId);
  const { data: history = [], isLoading: loadingHistory } = useLeaveHistory(employeeId, year);
  const { cancelLeave, isCancelling } = useLeaveActions();

  const hasManageAny = hasPermission(PERMISSIONS.LEAVE_MANAGE);
  const canCancelResource = canAccessEmployeeResource({
    targetEmployeeId: employeeId,
    currentEmployeeId: user?.employeeId,
    actionPermission: PERMISSIONS.LEAVE_SELF,
    manageAnyPermission: PERMISSIONS.LEAVE_MANAGE,
    hasPermission,
  });

  const canCancelRow = (row) => {
    if (!canCancelResource) return false;
    if (row.status === LeaveRequestStatus.Pending) return true;
    if (row.status === LeaveRequestStatus.Approved) {
      return hasManageAny || !isPastDate(row.startDate);
    }
    return false;
  };

  const rows = tab === 'upcoming' ? upcoming : history;
  const isLoading = tab === 'upcoming' ? loadingUpcoming : loadingHistory;

  const columns = useMemo(
    () => [
      {
        accessorKey: 'leaveTypeName',
        header: 'Leave Type',
        cell: ({ row }) => (
          <span className="font-medium text-slate-900">{row.original.leaveTypeName}</span>
        ),
      },
      {
        accessorKey: 'startDate',
        header: 'Dates',
        cell: ({ row }) => (
          <span className="tabular-nums text-xs text-slate-700">
            {formatUtcIsoDate(row.original.startDate)} – {formatUtcIsoDate(row.original.endDate)}
          </span>
        ),
      },
      {
        accessorKey: 'numberOfDays',
        header: 'Days',
        cell: ({ row }) => (
          <span className="tabular-nums font-medium">{row.original.numberOfDays}</span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const meta = LEAVE_STATUS_META[row.original.status] || {
            label: row.original.statusName,
            variant: 'neutral',
          };
          return <StatusBadge variant={meta.variant}>{meta.label}</StatusBadge>;
        },
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) =>
          canCancelRow(row.original) ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setCancelError('');
                setCancelTarget(row.original);
              }}
            >
              Cancel
            </Button>
          ) : null,
      },
    ],
    [canCancelResource, hasManageAny]
  );

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    try {
      await cancelLeave(cancelTarget.id);
      setCancelTarget(null);
    } catch (err) {
      setCancelError(err?.message || 'Unable to cancel leave request.');
    }
  };

  return (
    <Card>
      <CardHeader
        title="My Leave Requests"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-hairline bg-slate-50 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  setTab('upcoming');
                  setPageNumber(1);
                }}
                className={`rounded-md px-3 py-1 font-medium ${
                  tab === 'upcoming' ? 'bg-white text-aqua-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                Upcoming
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('history');
                  setPageNumber(1);
                }}
                className={`rounded-md px-3 py-1 font-medium ${
                  tab === 'history' ? 'bg-white text-aqua-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                History
              </button>
            </div>

            {tab === 'history' && (
              <select
                value={year}
                onChange={(e) => {
                  setYear(Number(e.target.value));
                  setPageNumber(1);
                }}
                className="tabular-nums rounded-lg border border-hairline bg-white px-2.5 py-1 text-xs"
              >
                {[currentYear + 1, currentYear, currentYear - 1, currentYear - 2].map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            )}
          </div>
        }
      />
      <CardContent className="p-0">
        {cancelError && (
          <div className="m-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {cancelError}
          </div>
        )}
        <DataTable
          columns={columns}
          data={rows}
          mode="client"
          isLoading={isLoading}
          pageNumber={pageNumber}
          pageSize={10}
          onPageChange={setPageNumber}
          emptyTitle={tab === 'upcoming' ? 'No upcoming leaves' : `No leaves found in ${year}`}
          renderMobileCard={(row) => {
            const meta = LEAVE_STATUS_META[row.status] || {
              label: row.statusName,
              variant: 'neutral',
            };
            return (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">{row.leaveTypeName}</span>
                  <StatusBadge variant={meta.variant}>{meta.label}</StatusBadge>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span className="tabular-nums">
                    {formatUtcIsoDate(row.startDate)} – {formatUtcIsoDate(row.endDate)}
                  </span>
                  <span className="tabular-nums font-medium">{row.numberOfDays}d</span>
                </div>
                {canCancelRow(row) && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setCancelTarget(row)}
                    className="w-full"
                  >
                    Cancel Request
                  </Button>
                )}
              </div>
            );
          }}
        />
      </CardContent>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => !open && setCancelTarget(null)}
        title="Cancel leave request?"
        description="If this leave was already approved, the used days will be refunded to your balance."
        confirmLabel="Cancel Leave"
        isPending={isCancelling}
        onConfirm={handleConfirmCancel}
      />
    </Card>
  );
}
