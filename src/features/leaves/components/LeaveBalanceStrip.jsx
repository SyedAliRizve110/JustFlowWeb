import { CalendarDays } from 'lucide-react';
import { PERMISSIONS } from '@/app/permissions';
import { useLeaveBalances } from '@/features/leaves/hooks/useLeaveBalances';
import { getLeaveTypeColor } from '@/features/leaves/utils/leaveColors';
import { useAuth } from '@/shared/auth/AuthContext';
import { Card, CardContent, EmptyState, SkeletonCard } from '@/shared/ui';

const RING_RADIUS = 44;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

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
    <section className="space-y-3">
      <h2 className="text-sm font-semibold text-slate-900">Leave Balances</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {balances.map((item, idx) => {
          const total = Number(item.totalAllocated || 0);
          const used = Number(item.used || 0);
          const available = Number(item.available || 0);
          const ratio = total > 0 ? Math.min(1, Math.max(0, available / total)) : 0;
          const dashOffset = RING_CIRCUMFERENCE * (1 - ratio);
          const color = getLeaveTypeColor(item.leaveTypeName, idx);

          return (
            <Card key={item.id}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {item.leaveTypeName}
                  </p>
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                </div>

                <div className="my-4 flex justify-center">
                  <div className="relative h-28 w-28">
                    <svg className="h-full w-full -rotate-90" viewBox="0 0 108 108">
                      <circle
                        cx="54"
                        cy="54"
                        r={RING_RADIUS}
                        fill="none"
                        stroke="#E2E8F0"
                        strokeWidth="9"
                      />
                      <circle
                        cx="54"
                        cy="54"
                        r={RING_RADIUS}
                        fill="none"
                        stroke={color}
                        strokeWidth="9"
                        strokeLinecap="round"
                        strokeDasharray={RING_CIRCUMFERENCE}
                        strokeDashoffset={dashOffset}
                        className="transition-all duration-500"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center leading-tight">
                      <span className="tabular-nums text-sm font-bold text-slate-900">
                        {available} {available === 1 ? 'Day' : 'Days'}
                      </span>
                      <span className="mt-0.5 text-[10px] font-medium text-slate-500">Available</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-hairline pt-2.5 text-[11px] text-slate-500 tabular-nums">
                  <span>Allocated: {total}d</span>
                  <span>Used: {used}d</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
