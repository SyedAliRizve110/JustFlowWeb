import { Link } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import { PERMISSIONS } from '@/app/permissions';
import { useLeaveBalances } from '@/features/leaves/hooks/useLeaveBalances';
import { useAuth } from '@/shared/auth/AuthContext';
import { Card, CardContent, CardHeader, SkeletonCard } from '@/shared/ui';

export function QuickLeaveSnapshot() {
  const { user, hasPermission } = useAuth();
  const canView = hasPermission(PERMISSIONS.LEAVE_BALANCE_GET);
  const { data: balances = [], isLoading } = useLeaveBalances(user?.employeeId);

  if (!canView) return null;
  if (isLoading) return <SkeletonCard lines={2} />;

  const items = balances.slice(0, 4);

  return (
    <Card>
      <CardHeader
        title="Leave Snapshot"
        subtitle={`${new Date().getFullYear()} Balances`}
        action={
          <Link
            to="/leaves"
            className="text-xs font-medium text-aqua-600 hover:text-aqua-700"
          >
            Manage →
          </Link>
        }
      />
      <CardContent>
        {items.length === 0 ? (
          <div className="flex items-center gap-2.5 text-xs text-slate-500">
            <CalendarDays className="h-4 w-4 text-slate-400" />
            <span>No leave balances allocated for this year yet.</span>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
            {items.map((item) => {
              const total = Number(item.totalAllocated || 0);
              const available = Number(item.available || 0);
              const ratio = total > 0 ? Math.min(100, Math.max(0, (available / total) * 100)) : 0;

              return (
                <div
                  key={item.id}
                  className="rounded-lg border border-hairline/80 bg-slate-50/60 px-3 py-2.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-medium text-slate-800">
                      {item.leaveTypeName}
                    </span>
                    <span className="tabular-nums shrink-0 font-semibold text-aqua-700">
                      {available} / {total}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-tealAccent-500 transition-all"
                      style={{ width: `${ratio}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
