import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Users } from 'lucide-react';
import { PERMISSIONS } from '@/app/permissions';
import { getTeamAttendanceApi } from '@/features/attendance/api/attendance.api';
import { useAuth } from '@/shared/auth/AuthContext';
import { canAccessEmployeeResource } from '@/shared/auth/ownership';
import { formatAttendanceTime, toISODate } from '@/shared/lib/dateUtils';
import { queryKeys } from '@/shared/lib/queryKeys';
import { Card, CardContent, CardHeader, EmptyState, InteractiveDonutChart, SkeletonTable, StatusBadge } from '@/shared/ui';

const STATUS_BADGE = {
  ClockedIn: { label: 'Clocked In', variant: 'success' },
  Completed: { label: 'Completed', variant: 'info' },
  OnLeave: { label: 'On Leave', variant: 'warning' },
  Holiday: { label: 'Holiday', variant: 'neutral' },
  Weekend: { label: 'Weekend', variant: 'neutral' },
  NotClockedIn: { label: 'Not Clocked In', variant: 'danger' },
};

export function TeamTodayBoard({ managerId }) {
  const { user, hasPermission } = useAuth();
  const [selectedDate, setSelectedDate] = useState(() => toISODate(new Date()));

  const { data: members = [], isLoading, isError, error } = useQuery({
    queryKey: queryKeys.attendance.team(managerId, selectedDate),
    queryFn: () => getTeamAttendanceApi(managerId, selectedDate),
    enabled: Boolean(managerId),
    staleTime: 30_000,
  });

  const canViewProfile = (empId) =>
    canAccessEmployeeResource({
      targetEmployeeId: empId,
      currentEmployeeId: user?.employeeId,
      actionPermission: PERMISSIONS.EMPLOYEE_SELF,
      manageAnyPermission: PERMISSIONS.EMPLOYEE_MANAGE,
      hasPermission,
    });

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Team Live Status</h2>
          <p className="text-xs text-slate-500">Attendance &amp; leave status across direct reportees</p>
        </div>
        <input
          type="date"
          aria-label="Filter team date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value || toISODate(new Date()))}
          className="rounded-lg border border-hairline bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-aqua-600 focus:outline-none"
        />
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <SkeletonTable rows={4} />
        ) : isError ? (
          <p className="text-xs text-rose-600">{error?.message || 'Unable to load team status.'}</p>
        ) : members.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No direct reportees found"
            description="Employees in departments or branches you manage will appear here."
          />
        ) : (
          <div className="space-y-5">
            <div className="rounded-xl border border-hairline bg-slate-50/60 p-4">
              <InteractiveDonutChart
                size={112}
                strokeWidth={14}
                centerValue={members.length}
                centerLabel="Team"
                segments={[
                  { key: 'ClockedIn', label: 'Clocked In', value: members.filter((x) => x.status === 'ClockedIn').length, color: '#10B981' },
                  { key: 'Completed', label: 'Completed', value: members.filter((x) => x.status === 'Completed').length, color: '#0891B2' },
                  { key: 'OnLeave', label: 'On Leave', value: members.filter((x) => x.status === 'OnLeave').length, color: '#F59E0B' },
                  { key: 'Holiday', label: 'Holiday', value: members.filter((x) => x.status === 'Holiday').length, color: '#6366F1' },
                  { key: 'Weekend', label: 'Weekend', value: members.filter((x) => x.status === 'Weekend').length, color: '#94A3B8' },
                  { key: 'NotClockedIn', label: 'Not Clocked In', value: members.filter((x) => x.status === 'NotClockedIn').length, color: '#F43F5E' },
                ].filter((s) => s.value > 0)}
              />
            </div>

            <ul className="divide-y divide-hairline">
            {members.map((m) => {
              const badge = STATUS_BADGE[m.status] || STATUS_BADGE.NotClockedIn;
              return (
                <li key={m.employeeId} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    {canViewProfile(m.employeeId) ? (
                      <Link to={`/employees/${m.employeeId}`} className="font-semibold text-slate-900 hover:text-aqua-700">
                        {m.fullName}
                      </Link>
                    ) : (
                      <p className="font-semibold text-slate-900">{m.fullName}</p>
                    )}
                    <p className="truncate text-[11px] text-slate-500">
                      {[m.designationName, m.departmentName].filter(Boolean).join(' · ') || 'Team Member'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {m.clockInTime && (
                      <span className="tabular-nums text-[11px] text-slate-500">
                        In {formatAttendanceTime(selectedDate, m.clockInTime)}
                        {m.clockOutTime ? ` · Out ${formatAttendanceTime(selectedDate, m.clockOutTime)}` : ''}
                        {m.workedHours != null ? ` (${Number(m.workedHours).toFixed(1)}h)` : ''}
                      </span>
                    )}
                    <StatusBadge variant={badge.variant}>{badge.label}</StatusBadge>
                  </div>
                </li>
              );
            })}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
