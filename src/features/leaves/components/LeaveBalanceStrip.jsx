import { CalendarDays } from 'lucide-react';
import { PERMISSIONS } from '@/app/permissions';
import { useLeaveBalances } from '@/features/leaves/hooks/useLeaveBalances';
import { useAuth } from '@/shared/auth/AuthContext';
import { Card, CardContent, EmptyState, SkeletonCard } from '@/shared/ui';

export function LeaveBalanceStrip({ employeeId, year }) {
  const { hasPermission } = useAuth();
  const canView = hasPermission(PERMISSIONS.LEAVE_BALANCE_GET);
  const { data: balances = [], isLoading } = useLeaveBalances(employeeId, year);

  if (!canView) return null;
  if (isLoading) return <SkeletonCard lines={2} />;

  if (balances.length === 0) {
    return (
      <EmptyState
        icon={CalendarDays}
        title="No leave balances found"
        description={`No leave allocations found for ${year}.`}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {balances.map((item) => {
        const total = Number(item.totalAllocated || 0);
        const used = Number(item.used || 0);
        const available = Number(item.available || 0);
        const ratio = total > 0 ? Math.min(100, Math.max(0, (available / total) * 100)) : 0;

        return (
          <Card key={item.id}>
            <CardContent className="p-4">
              <p className="truncate text-xs font-semibold uppercase tracking-wide text-slate-500">
                {item.leaveTypeName}
              </p>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="tabular-nums text-2xl font-bold text-slate-900">
                  {available}
                </span>
                <span className="tabular-nums text-xs text-slate-500">
                  of {total} days left
                </span>
              </div>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-tealAccent-500 transition-all"
                  style={{ width: `${ratio}%` }}
                />
              </div>
              <p className="tabular-nums mt-2 text-[11px] text-slate-500">Used: {used} days</p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
