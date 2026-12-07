import { useState } from 'react';
import { Plus } from 'lucide-react';
import { PERMISSIONS } from '@/app/permissions';
import { ApplyLeaveDrawer } from '@/features/leaves/components/ApplyLeaveDrawer';
import { HolidaysPanel } from '@/features/leaves/components/HolidaysPanel';
import { LeaveBalanceStrip } from '@/features/leaves/components/LeaveBalanceStrip';
import { LeaveRequestsTable } from '@/features/leaves/components/LeaveRequestsTable';
import { useAuth } from '@/shared/auth/AuthContext';
import { Button, PageHeader } from '@/shared/ui';

export function LeavesPage() {
  const { user, hasPermission } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const currentYear = new Date().getFullYear();
  const canApply = hasPermission(PERMISSIONS.LEAVE_REQUEST_APPLY);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Leaves & Holidays"
        subtitle="Check your leave balances, apply for time off, and view upcoming holidays."
        actions={
          canApply && (
            <Button onClick={() => setDrawerOpen(true)}>
              <Plus className="h-4 w-4" />
              Apply Leave
            </Button>
          )
        }
      />

      <LeaveBalanceStrip employeeId={user?.employeeId} year={currentYear} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <LeaveRequestsTable employeeId={user?.employeeId} />
        </div>
        <div className="lg:col-span-4">
          <HolidaysPanel year={currentYear} />
        </div>
      </div>

      <ApplyLeaveDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        employeeId={user?.employeeId}
      />
    </div>
  );
}
