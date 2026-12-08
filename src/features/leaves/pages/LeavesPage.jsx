import { useState } from 'react';
import { Plus } from 'lucide-react';
import { PERMISSIONS } from '@/app/permissions';
import { ApplyLeaveDrawer } from '@/features/leaves/components/ApplyLeaveDrawer';
import { HolidaysPanel } from '@/features/leaves/components/HolidaysPanel';
import { LeaveBalanceStrip } from '@/features/leaves/components/LeaveBalanceStrip';
import { LeaveRequestsTable } from '@/features/leaves/components/LeaveRequestsTable';
import { MyLeaveStatsRow } from '@/features/leaves/components/MyLeaveStatsRow';
import { useAuth } from '@/shared/auth/AuthContext';
import { Button, PageHeader } from '@/shared/ui';

export function LeavesPage() {
  const { user, hasPermission } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const canApply = hasPermission(PERMISSIONS.LEAVE_REQUEST_APPLY);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Leaves & Holidays"
        subtitle="Check your leave balances, apply for time off, and view upcoming holidays."
        actions={
          <div className="flex items-center gap-2.5">
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              aria-label="Select leave year"
              className="rounded-xl border border-hairline bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-aqua-600 focus:outline-none"
            >
              {[currentYear - 1, currentYear, currentYear + 1].map((y) => (
                <option key={y} value={y}>
                  Jan {y} - Dec {y}
                </option>
              ))}
            </select>
            {canApply && (
              <Button onClick={() => setDrawerOpen(true)}>
                <Plus className="h-4 w-4" />
                Apply Leave
              </Button>
            )}
          </div>
        }
      />

      {/* Top row: Requests + Company Holidays */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <LeaveRequestsTable employeeId={user?.employeeId} />
        </div>
        <div className="lg:col-span-4">
          <HolidaysPanel year={year} />
        </div>
      </div>

      {/* Middle row: My Leave Stats (Weekly Pattern | Leave Breakdown Donut | Monthly Stats) */}
      <MyLeaveStatsRow employeeId={user?.employeeId} year={year} />

      {/* Bottom row: Leave Balances with circular progress rings */}
      <LeaveBalanceStrip employeeId={user?.employeeId} year={year} />

      <ApplyLeaveDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        employeeId={user?.employeeId}
      />
    </div>
  );
}
