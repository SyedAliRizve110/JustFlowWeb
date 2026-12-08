import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { getActiveEmployeesApi } from '@/features/attendance/api/attendance.api';
import { listBranchesApi, listDepartmentsApi } from '@/features/employees/api/employees.api';
import { formatAttendanceTime, toISODate } from '@/shared/lib/dateUtils';
import { queryKeys } from '@/shared/lib/queryKeys';
import { FormDrawer, SkeletonTable, StatusBadge } from '@/shared/ui';

export function ActiveEmployeesDrawer({ open, onOpenChange }) {
  const today = toISODate(new Date());
  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [branchId, setBranchId] = useState('');

  const { data: departments = [] } = useQuery({
    queryKey: queryKeys.organization.departmentsList({ pageSize: 100 }),
    queryFn: () => listDepartmentsApi({ pageNumber: 1, pageSize: 100 }),
    enabled: open,
  });

  const { data: branches = [] } = useQuery({
    queryKey: queryKeys.organization.branchesList({ pageSize: 100 }),
    queryFn: () => listBranchesApi({ pageNumber: 1, pageSize: 100 }),
    enabled: open,
  });

  const params = {
    search,
    date: today,
    departmentId: departmentId || null,
    branchId: branchId || null,
    includeUnclosedPriorDays: false,
    pageNumber: 1,
    pageSize: 50,
  };

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.attendance.active(params),
    queryFn: () => getActiveEmployeesApi(params),
    enabled: open,
    staleTime: 20_000,
  });

  const items = data?.collection || [];

  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      title="Currently Clocked In"
      description={`Active sessions for ${today}`}
    >
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email..."
            className="w-full rounded-lg border border-hairline bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-aqua-600 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <select
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            className="rounded-lg border border-hairline bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-aqua-600 focus:outline-none"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>

          <select
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            className="rounded-lg border border-hairline bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-aqua-600 focus:outline-none"
          >
            <option value="">All Branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </div>

        {isLoading ? (
          <SkeletonTable rows={4} />
        ) : items.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">No active sessions found for today.</p>
        ) : (
          <ul className="divide-y divide-hairline">
            {items.map((item) => (
              <li key={item.employeeId} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900">{item.name}</p>
                  <p className="truncate text-[11px] text-slate-500">
                    {[item.departmentName, item.branchName].filter(Boolean).join(' · ') || 'Active'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="tabular-nums text-[11px] text-slate-500">
                    {formatAttendanceTime(item.date, item.clockInTime)}
                  </span>
                  <StatusBadge variant="success">Active</StatusBadge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </FormDrawer>
  );
}
