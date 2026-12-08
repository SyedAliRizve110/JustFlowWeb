import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarDays,
  Check,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { PERMISSIONS } from '@/app/permissions';
import { AdjustBalanceDrawer } from '@/features/leave-admin/components/AdjustBalanceDrawer';
import { HolidaysAdminPanel } from '@/features/leave-admin/components/HolidaysAdminPanel';
import { InitializeBalancesModal } from '@/features/leave-admin/components/InitializeBalancesModal';
import { LeaveTypesAdminPanel } from '@/features/leave-admin/components/LeaveTypesAdminPanel';
import {
  approveLeaveRequestApi,
  getLeaveBalanceListApi,
  getLeaveRequestListApi,
  rejectLeaveRequestApi,
} from '@/features/leaves/api/leaves.api';
import { useAuth } from '@/shared/auth/AuthContext';
import { normalizeApiError } from '@/shared/api/errorNormalizer';
import { LEAVE_STATUS_META, LeaveRequestStatus } from '@/shared/lib/enums';
import { queryKeys } from '@/shared/lib/queryKeys';
import {
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  DataTable,
  EmployeeAvatar,
  FormDrawer,
  PageHeader,
  StatusBadge,
} from '@/shared/ui';

export function LeaveAdminPage() {
  const { user, hasPermission } = useAuth();
  const queryClient = useQueryClient();
  const currentYear = new Date().getFullYear();
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const canRequests = hasPermission(PERMISSIONS.LEAVE_REQUEST_LIST);
  const canApprove = hasPermission(PERMISSIONS.LEAVE_REQUEST_APPROVE);
  const canReject = hasPermission(PERMISSIONS.LEAVE_REQUEST_REJECT);
  const canBalances =
    hasPermission(PERMISSIONS.LEAVE_BALANCE_LIST) ||
    hasPermission(PERMISSIONS.LEAVE_BALANCE_INITIALIZE) ||
    hasPermission(PERMISSIONS.LEAVE_BALANCE_ADJUST);
  const canInitBalances = hasPermission(PERMISSIONS.LEAVE_BALANCE_INITIALIZE);
  const canAdjustBalances = hasPermission(PERMISSIONS.LEAVE_BALANCE_ADJUST);
  const canLeaveTypes =
    hasPermission(PERMISSIONS.LEAVE_TYPE_MANAGE) || hasPermission(PERMISSIONS.LEAVE_TYPE_GET);
  const canManageLeaveTypes = hasPermission(PERMISSIONS.LEAVE_TYPE_MANAGE);
  const canHolidays =
    hasPermission(PERMISSIONS.HOLIDAY_LIST) ||
    hasPermission(PERMISSIONS.HOLIDAY_CREATE) ||
    hasPermission(PERMISSIONS.HOLIDAY_UPDATE) ||
    hasPermission(PERMISSIONS.HOLIDAY_DELETE);

  const tabs = [
    ...(canRequests ? [{ key: 'requests', label: 'Leave Requests' }] : []),
    ...(canBalances ? [{ key: 'balances', label: 'Leave Balances' }] : []),
    ...(canLeaveTypes ? [{ key: 'types', label: 'Leave Types' }] : []),
    ...(canHolidays ? [{ key: 'holidays', label: 'Holiday Calendar' }] : []),
  ];

  const [activeTab, setActiveTab] = useState(() => tabs[0]?.key || 'requests');

  // ── Leave Requests state ──
  const [reqSearch, setReqSearch] = useState('');
  const [reqStatus, setReqStatus] = useState('');
  const [reqYear, setReqYear] = useState(currentYear);
  const [reqPage, setReqPage] = useState(1);
  const reqPageSize = 15;
  const [approveTarget, setApproveTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const { data: reqData, isLoading: reqLoading } = useQuery({
    queryKey: queryKeys.leaves.requestsList({
      search: reqSearch,
      status: reqStatus ? Number(reqStatus) : null,
      year: reqYear || null,
      pageNumber: reqPage,
      pageSize: reqPageSize,
    }),
    queryFn: () =>
      getLeaveRequestListApi({
        search: reqSearch,
        status: reqStatus ? Number(reqStatus) : null,
        year: reqYear || null,
        pageNumber: reqPage,
        pageSize: reqPageSize,
      }),
    enabled: activeTab === 'requests' && canRequests,
  });

  const approveMutation = useMutation({
    mutationFn: approveLeaveRequestApi,
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Leave request approved.' });
      setApproveTarget(null);
      queryClient.invalidateQueries({ queryKey: queryKeys.leaves.requestsRoot });
      queryClient.invalidateQueries({ queryKey: queryKeys.leaves.balancesRoot });
    },
    onError: (err) => {
      setApproveTarget(null);
      setFeedback({ type: 'error', text: normalizeApiError(err).message });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: rejectLeaveRequestApi,
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Leave request rejected.' });
      setRejectTarget(null);
      setRejectionReason('');
      queryClient.invalidateQueries({ queryKey: queryKeys.leaves.requestsRoot });
    },
    onError: (err) => {
      setRejectTarget(null);
      setFeedback({ type: 'error', text: normalizeApiError(err).message });
    },
  });

  // ── Leave Balances state ──
  const [balSearch, setBalSearch] = useState('');
  const [balYear, setBalYear] = useState(currentYear);
  const [balPage, setBalPage] = useState(1);
  const balPageSize = 15;
  const [initModalOpen, setInitModalOpen] = useState(false);
  const [adjustTarget, setAdjustTarget] = useState(null);

  const { data: balData, isLoading: balLoading } = useQuery({
    queryKey: queryKeys.leaves.balancesList({
      search: balSearch,
      year: balYear || null,
      pageNumber: balPage,
      pageSize: balPageSize,
    }),
    queryFn: () =>
      getLeaveBalanceListApi({
        search: balSearch,
        year: balYear || null,
        pageNumber: balPage,
        pageSize: balPageSize,
      }),
    enabled: activeTab === 'balances' && canBalances,
  });

  const requestColumns = [
    {
      header: 'Employee',
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <EmployeeAvatar employeeId={row.original.employeeId} name={row.original.employeeName} size="sm" />
          <div className="min-w-0">
            <p className="truncate font-semibold text-slate-900">{row.original.employeeName}</p>
            <p className="truncate text-[11px] text-slate-400">
              {row.original.departmentName || row.original.employeeEmail || '—'}
            </p>
          </div>
        </div>
      ),
    },
    {
      header: 'Leave Type',
      cell: ({ row }) => <span className="font-medium text-slate-800">{row.original.leaveTypeName}</span>,
    },
    {
      header: 'Dates',
      cell: ({ row }) => (
        <div className="text-xs text-slate-700">
          <p>
            {row.original.startDate?.slice(0, 10)} → {row.original.endDate?.slice(0, 10)}
          </p>
          <p className="text-[11px] text-slate-400">{row.original.numberOfDays} day(s)</p>
        </div>
      ),
    },
    {
      header: 'Status',
      cell: ({ row }) => {
        const meta = LEAVE_STATUS_META[row.original.status] || { label: 'Unknown', variant: 'neutral' };
        return <StatusBadge variant={meta.variant}>{meta.label}</StatusBadge>;
      },
    },
    {
      header: 'Actions',
      cell: ({ row }) => {
        const isPending = row.original.status === LeaveRequestStatus.Pending;
        const isSelf = user?.employeeId && row.original.employeeId === user.employeeId;
        if (!isPending || (!canApprove && !canReject)) return <span className="text-xs text-slate-400">—</span>;
        if (isSelf) {
          return <span className="text-[11px] text-slate-400">Self-request locked</span>;
        }
        return (
          <div className="flex flex-wrap gap-1.5">
            {canApprove && (
              <Button size="sm" variant="secondary" onClick={() => setApproveTarget(row.original)}>
                <Check className="mr-1 h-3.5 w-3.5 text-emerald-600" /> Approve
              </Button>
            )}
            {canReject && (
              <Button size="sm" variant="danger" onClick={() => setRejectTarget(row.original)}>
                <X className="mr-1 h-3.5 w-3.5" /> Reject
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  const balanceColumns = [
    {
      header: 'Employee',
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <EmployeeAvatar employeeId={row.original.employeeId} name={row.original.employeeName} size="sm" />
          <span className="font-semibold text-slate-900">{row.original.employeeName}</span>
        </div>
      ),
    },
    {
      header: 'Leave Type',
      cell: ({ row }) => <span className="text-slate-700">{row.original.leaveTypeName}</span>,
    },
    {
      header: 'Year',
      cell: ({ row }) => <span className="text-slate-600">{row.original.year}</span>,
    },
    {
      header: 'Allocated / Used / Available',
      cell: ({ row }) => (
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-600">{row.original.totalAllocated} alloc</span>
          <span className="text-slate-400">·</span>
          <span className="text-slate-600">{row.original.used} used</span>
          <span className="text-slate-400">·</span>
          <span className="font-semibold text-aqua-700">{row.original.available} avail</span>
        </div>
      ),
    },
    ...(canAdjustBalances
      ? [
          {
            header: 'Actions',
            cell: ({ row }) => (
              <Button size="sm" variant="secondary" onClick={() => setAdjustTarget(row.original)}>
                <SlidersHorizontal className="mr-1 h-3.5 w-3.5" /> Adjust
              </Button>
            ),
          },
        ]
      : []),
  ];

  const selectCls =
    'rounded-xl border border-hairline bg-white px-3 py-2 text-xs text-slate-700 focus:border-aqua-600 focus:outline-none';

  return (
    <div className="space-y-5">
      <PageHeader
        title="Leave Administration"
        subtitle="Manage leave types, annual balance initialization, adjustments, approvals, and company holidays."
        icon={CalendarDays}
      />

      <div className="flex flex-wrap gap-2 border-b border-hairline pb-3">
        {tabs.map((tab) => (
          <Button
            key={tab.key}
            size="sm"
            variant={activeTab === tab.key ? 'primary' : 'secondary'}
            onClick={() => {
              setFeedback({ type: '', text: '' });
              setActiveTab(tab.key);
            }}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {feedback.text && (
        <div
          className={`rounded-xl border px-3 py-2 text-xs ${
            feedback.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {activeTab === 'requests' && canRequests && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <Card className="w-full sm:w-64">
              <CardContent className="p-0">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={reqSearch}
                    onChange={(e) => {
                      setReqPage(1);
                      setReqSearch(e.target.value);
                    }}
                    placeholder="Search employee or reason..."
                    className="w-full rounded-xl bg-white py-2 pl-9 pr-3 text-xs text-slate-900 focus:outline-none"
                  />
                </div>
              </CardContent>
            </Card>

            <select
              value={reqStatus}
              onChange={(e) => {
                setReqPage(1);
                setReqStatus(e.target.value);
              }}
              className={selectCls}
            >
              <option value="">All Statuses</option>
              <option value={LeaveRequestStatus.Pending}>Pending</option>
              <option value={LeaveRequestStatus.Approved}>Approved</option>
              <option value={LeaveRequestStatus.Rejected}>Rejected</option>
              <option value={LeaveRequestStatus.Cancelled}>Cancelled</option>
            </select>

            <select
              value={reqYear}
              onChange={(e) => {
                setReqPage(1);
                setReqYear(Number(e.target.value));
              }}
              className={selectCls}
            >
              {[currentYear - 1, currentYear, currentYear + 1].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          <DataTable
            columns={requestColumns}
            data={reqData?.collection || []}
            mode="server"
            pageNumber={reqPage}
            pageSize={reqPageSize}
            totalRecords={reqData?.totalRecords ?? 0}
            onPageChange={setReqPage}
            isLoading={reqLoading}
            emptyTitle="No leave requests found"
          />
        </div>
      )}

      {activeTab === 'balances' && canBalances && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <Card className="w-full sm:w-64">
                <CardContent className="p-0">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={balSearch}
                      onChange={(e) => {
                        setBalPage(1);
                        setBalSearch(e.target.value);
                      }}
                      placeholder="Search employee or type..."
                      className="w-full rounded-xl bg-white py-2 pl-9 pr-3 text-xs text-slate-900 focus:outline-none"
                    />
                  </div>
                </CardContent>
              </Card>

              <select
                value={balYear}
                onChange={(e) => {
                  setBalPage(1);
                  setBalYear(Number(e.target.value));
                }}
                className={selectCls}
              >
                {[currentYear - 1, currentYear, currentYear + 1].map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>

            {canInitBalances && (
              <Button onClick={() => setInitModalOpen(true)}>
                <Sparkles className="mr-1.5 h-4 w-4" /> Initialize Year Balances
              </Button>
            )}
          </div>

          <DataTable
            columns={balanceColumns}
            data={balData?.collection || []}
            mode="server"
            pageNumber={balPage}
            pageSize={balPageSize}
            totalRecords={balData?.totalRecords ?? 0}
            onPageChange={setBalPage}
            isLoading={balLoading}
            emptyTitle="No leave balances found"
          />
        </div>
      )}

      {activeTab === 'types' && canLeaveTypes && (
        <LeaveTypesAdminPanel canManage={canManageLeaveTypes} />
      )}

      {activeTab === 'holidays' && canHolidays && (
        <HolidaysAdminPanel
          canCreate={hasPermission(PERMISSIONS.HOLIDAY_CREATE)}
          canUpdate={hasPermission(PERMISSIONS.HOLIDAY_UPDATE)}
          canDelete={hasPermission(PERMISSIONS.HOLIDAY_DELETE)}
        />
      )}

      <InitializeBalancesModal open={initModalOpen} onClose={() => setInitModalOpen(false)} />

      <AdjustBalanceDrawer
        balance={adjustTarget}
        open={Boolean(adjustTarget)}
        onClose={() => setAdjustTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(approveTarget)}
        onOpenChange={(v) => !v && setApproveTarget(null)}
        onConfirm={() => approveMutation.mutate(approveTarget.id)}
        isPending={approveMutation.isPending}
        confirmVariant="primary"
        title="Approve Leave Request"
        description={`Approve ${approveTarget?.employeeName}'s ${approveTarget?.leaveTypeName} (${approveTarget?.numberOfDays} day(s))?`}
        confirmLabel="Approve"
      />

      <FormDrawer
        open={Boolean(rejectTarget)}
        onOpenChange={(v) => {
          if (!v) {
            setRejectTarget(null);
            setRejectionReason('');
          }
        }}
        title="Reject Leave Request"
        description={`${rejectTarget?.employeeName} — ${rejectTarget?.leaveTypeName}`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            rejectMutation.mutate({ leaveId: rejectTarget.id, rejectionReason });
          }}
          className="space-y-4"
        >
          <div>
            <label className="text-xs font-medium text-slate-700">Rejection Reason (optional)</label>
            <textarea
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Provide a reason for the employee..."
              className="mt-1 w-full rounded-lg border border-hairline bg-white px-3 py-2 text-xs text-slate-900 focus:border-aqua-600 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setRejectTarget(null);
                setRejectionReason('');
              }}
            >
              Cancel
            </Button>
            <Button type="submit" variant="danger" isLoading={rejectMutation.isPending}>
              Confirm Reject
            </Button>
          </div>
        </form>
      </FormDrawer>
    </div>
  );
}
