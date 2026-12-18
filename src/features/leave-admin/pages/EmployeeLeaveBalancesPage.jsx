import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Plus, SlidersHorizontal } from 'lucide-react';
import { PERMISSIONS } from '@/app/permissions';
import { getEmployeeDetailsApi } from '@/features/employees/api/employees.api';
import { AdjustBalanceDrawer } from '@/features/leave-admin/components/AdjustBalanceDrawer';
import {
  addLeaveBalanceApi,
  getActiveLeaveTypesApi,
  getEmployeeLeaveBalancesApi,
} from '@/features/leaves/api/leaves.api';
import { getLeaveTypeColor } from '@/features/leaves/utils/leaveColors';
import { useAuth } from '@/shared/auth/AuthContext';
import { normalizeApiError } from '@/shared/api/errorNormalizer';
import { queryKeys } from '@/shared/lib/queryKeys';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  EmployeeAvatar,
  EmptyState,
  SkeletonCard,
  StatusBadge,
} from '@/shared/ui';

export function EmployeeLeaveBalancesPage() {
  const { employeeId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { hasPermission } = useAuth();
  const queryClient = useQueryClient();

  const currentYear = new Date().getFullYear();
  const initialYear = Number(searchParams.get('year')) || currentYear;
  const [year, setYear] = useState(initialYear);
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [newAllocations, setNewAllocations] = useState({});
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const canAdjust = hasPermission(PERMISSIONS.LEAVE_BALANCE_ADJUST);
  const canAdd =
    hasPermission(PERMISSIONS.LEAVE_BALANCE_ADD) ||
    hasPermission(PERMISSIONS.LEAVE_BALANCE_INITIALIZE);

  const { data: employee, isLoading: loadingEmp } = useQuery({
    queryKey: queryKeys.employees.detail(employeeId),
    queryFn: () => getEmployeeDetailsApi(employeeId),
    enabled: Boolean(employeeId),
  });

  const { data: balances = [], isLoading: loadingBalances } = useQuery({
    queryKey: queryKeys.leaves.employeeBalances(employeeId, year),
    queryFn: () => getEmployeeLeaveBalancesApi(employeeId, year),
    enabled: Boolean(employeeId),
  });

  const { data: activeTypes = [] } = useQuery({
    queryKey: queryKeys.leaves.activeTypes,
    queryFn: getActiveLeaveTypesApi,
  });

  const addMutation = useMutation({
    mutationFn: addLeaveBalanceApi,
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Leave balance added successfully.' });
      setNewAllocations({});
      queryClient.invalidateQueries({ queryKey: queryKeys.leaves.balancesRoot });
    },
    onError: (err) => setFeedback({ type: 'error', text: normalizeApiError(err).message }),
  });

  const allocatedTypeIds = new Set(balances.map((b) => b.leaveTypeId));
  const missingTypes = activeTypes.filter((lt) => !allocatedTypeIds.has(lt.id));

  const employeeName =
    [employee?.firstName, employee?.lastName].filter(Boolean).join(' ') ||
    balances[0]?.employeeName ||
    'Employee';

  const handleYearChange = (nextYear) => {
    setYear(nextYear);
    setSearchParams({ year: String(nextYear) });
  };

  const handleAddSingleType = (leaveType) => {
    const days = Number(newAllocations[leaveType.id] ?? leaveType.defaultDaysPerYear ?? 0);
    addMutation.mutate({
      employeeId,
      year,
      leaveBalances: [{ leaveTypeId: leaveType.id, totalAllocated: days }],
    });
  };

  const handleAddAllMissing = () => {
    if (missingTypes.length === 0) return;
    addMutation.mutate({
      employeeId,
      year,
      leaveBalances: missingTypes.map((lt) => ({
        leaveTypeId: lt.id,
        totalAllocated: Number(newAllocations[lt.id] ?? lt.defaultDaysPerYear ?? 0),
      })),
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/leave-admin?tab=balances"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-aqua-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Leave Balances
        </Link>

        <select
          value={year}
          onChange={(e) => handleYearChange(Number(e.target.value))}
          className="rounded-xl border border-hairline bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-aqua-600 focus:outline-none"
        >
          {[currentYear - 1, currentYear, currentYear + 1].map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      {loadingEmp ? (
        <SkeletonCard lines={2} />
      ) : (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-4 bg-aqua-50/40 p-5">
            <div className="flex items-center gap-3.5">
              <Link to={`/employees/${employeeId}`} className="shrink-0">
                <EmployeeAvatar employeeId={employeeId} name={employeeName} size="lg" variant="solid" />
              </Link>
              <div>
                <Link
                  to={`/employees/${employeeId}`}
                  className="text-base font-bold text-slate-900 hover:text-aqua-700 hover:underline"
                >
                  {employeeName}
                </Link>
                <p className="text-xs text-slate-500">{employee?.email || '—'}</p>
                <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-slate-500">
                  {employee?.departmentName && <span>{employee.departmentName}</span>}
                  {employee?.branchName && <span>· {employee.branchName}</span>}
                  {employee?.designationName && <span>· {employee.designationName}</span>}
                </div>
              </div>
            </div>
            <StatusBadge variant="info">Year {year}</StatusBadge>
          </CardContent>
        </Card>
      )}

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

      <Card>
        <CardHeader
          title={`Leave Balances (${year})`}
          subtitle="Edit or adjust allocated days for each leave type."
        />
        <CardContent>
          {loadingBalances ? (
            <SkeletonCard lines={3} />
          ) : balances.length === 0 ? (
            <EmptyState
              title={`No leave balances for ${year}`}
              description="Use the section below to allocate leave types for this employee."
            />
          ) : (
            <div className="divide-y divide-hairline">
              {balances.map((bal, idx) => {
                const color = getLeaveTypeColor(bal.leaveTypeName, idx);
                return (
                  <div
                    key={bal.id}
                    className="flex flex-wrap items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: color }}
                      />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{bal.leaveTypeName}</p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          Allocated: <strong className="text-slate-700">{bal.totalAllocated}d</strong>
                          {' · '}Used: <strong className="text-slate-700">{bal.used}d</strong>
                          {Number(bal.carriedForward || 0) > 0 && (
                            <> · Carried Forward: <strong className="text-slate-700">{bal.carriedForward}d</strong></>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <StatusBadge variant={Number(bal.available) > 0 ? 'success' : 'neutral'}>
                        {bal.available} avail
                      </StatusBadge>
                      {canAdjust && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setAdjustTarget({ ...bal, employeeName })}
                        >
                          <SlidersHorizontal className="mr-1 h-3.5 w-3.5" /> Edit / Adjust
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {canAdd && missingTypes.length > 0 && (
        <Card>
          <CardHeader
            title="Unallocated Leave Types"
            subtitle={`Add missing ${year} leave allocations for ${employeeName}.`}
            action={
              missingTypes.length > 1 ? (
                <Button size="sm" isLoading={addMutation.isPending} onClick={handleAddAllMissing}>
                  <Plus className="mr-1 h-3.5 w-3.5" /> Add All Missing
                </Button>
              ) : null
            }
          />
          <CardContent className="divide-y divide-hairline">
            {missingTypes.map((lt) => (
              <div
                key={lt.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{lt.name}</p>
                  <p className="text-xs text-slate-500">
                    Default: {lt.defaultDaysPerYear}d · {lt.isPaid ? 'Paid' : 'Unpaid'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={newAllocations[lt.id] ?? lt.defaultDaysPerYear ?? 0}
                    onChange={(e) =>
                      setNewAllocations((prev) => ({ ...prev, [lt.id]: e.target.value }))
                    }
                    className="w-24 rounded-lg border border-hairline bg-white px-2.5 py-1.5 text-right text-xs text-slate-900 focus:border-aqua-600 focus:outline-none"
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    isLoading={addMutation.isPending}
                    onClick={() => handleAddSingleType(lt)}
                  >
                    <Plus className="mr-1 h-3.5 w-3.5" /> Add
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <AdjustBalanceDrawer
        balance={adjustTarget}
        open={Boolean(adjustTarget)}
        onClose={() => setAdjustTarget(null)}
      />
    </div>
  );
}
