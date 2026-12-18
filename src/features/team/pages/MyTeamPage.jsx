import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Radio, Users } from 'lucide-react';
import { PERMISSIONS } from '@/app/permissions';
import { getEmployeesByManagerApi } from '@/features/employees/api/employees.api';
import { ActiveEmployeesDrawer } from '@/features/team/components/ActiveEmployeesDrawer';
import { TeamApprovalsList } from '@/features/team/components/TeamApprovalsList';
import { TeamTodayBoard } from '@/features/team/components/TeamTodayBoard';
import { useAuth } from '@/shared/auth/AuthContext';
import { canAccessEmployeeResource } from '@/shared/auth/ownership';
import { queryKeys } from '@/shared/lib/queryKeys';
import { Button, Card, CardContent, EmptyState, PageHeader, SkeletonTable, StatusBadge } from '@/shared/ui';

export function MyTeamPage() {
  const { user, hasPermission } = useAuth();
  const managerId = user?.employeeId;

  const canManager = hasPermission(PERMISSIONS.TEAM_MANAGE) || hasPermission(PERMISSIONS.LEAVE_MANAGE);
  const canRoster = hasPermission(PERMISSIONS.EMPLOYEE_DIRECTORY) || hasPermission(PERMISSIONS.EMPLOYEE_MANAGE);
  const canActive = hasPermission(PERMISSIONS.ATTENDANCE_MANAGE);

  const [tab, setTab] = useState('today');
  const [activeOpen, setActiveOpen] = useState(false);

  const { data: roster = [], isLoading: rosterLoading } = useQuery({
    queryKey: queryKeys.employees.managerRoster(managerId),
    queryFn: () => getEmployeesByManagerApi(managerId),
    enabled: Boolean(managerId) && canRoster && tab === 'roster',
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
    <div className="space-y-6">
      <PageHeader
        title="My Team"
        subtitle="Live team attendance, direct reportee roster, and leave approvals."
        actions={
          canActive && (
            <Button variant="secondary" onClick={() => setActiveOpen(true)}>
              <Radio className="mr-1.5 h-4 w-4 text-emerald-600" />
              Active Today
            </Button>
          )
        }
      />

      <div className="flex flex-wrap gap-2 border-b border-hairline pb-3">
        <Button size="sm" variant={tab === 'today' ? 'primary' : 'secondary'} onClick={() => setTab('today')}>
          Today&apos;s Status
        </Button>
        {canManager && (
          <Button size="sm" variant={tab === 'approvals' ? 'primary' : 'secondary'} onClick={() => setTab('approvals')}>
            Leave Approvals
          </Button>
        )}
        {canRoster && (
          <Button size="sm" variant={tab === 'roster' ? 'primary' : 'secondary'} onClick={() => setTab('roster')}>
            Team Roster
          </Button>
        )}
      </div>

      {tab === 'today' && <TeamTodayBoard managerId={managerId} />}
      {tab === 'approvals' && canManager && <TeamApprovalsList managerId={managerId} />}
      {tab === 'roster' && canRoster && (
        <Card>
          <CardContent className="p-4 sm:p-5">
            {rosterLoading ? (
              <SkeletonTable rows={4} />
            ) : roster.length === 0 ? (
              <EmptyState icon={Users} title="No reportees" description="No employees report to you via department or branch." />
            ) : (
              <ul className="divide-y divide-hairline">
                {roster.map((emp) => {
                  const name = [emp.firstName, emp.lastName].filter(Boolean).join(' ');
                  return (
                    <li key={emp.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs first:pt-0 last:pb-0">
                      <div>
                        {canViewProfile(emp.id) ? (
                          <Link to={`/employees/${emp.id}`} className="font-semibold text-slate-900 hover:text-aqua-700">
                            {name}
                          </Link>
                        ) : (
                          <p className="font-semibold text-slate-900">{name}</p>
                        )}
                        <p className="text-[11px] text-slate-500">
                          {[emp.designationName, emp.departmentName, emp.branchName].filter(Boolean).join(' · ') || emp.email}
                        </p>
                      </div>
                      <StatusBadge variant={emp.isActive ? 'success' : 'neutral'}>
                        {emp.isActive ? 'Active' : 'Inactive'}
                      </StatusBadge>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {canActive && <ActiveEmployeesDrawer open={activeOpen} onOpenChange={setActiveOpen} />}
    </div>
  );
}
