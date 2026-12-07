import { useQuery } from '@tanstack/react-query';
import { CalendarOff } from 'lucide-react';
import { getOnLeaveTodayApi } from '@/features/leaves/api/leaves.api';
import { queryKeys } from '@/shared/lib/queryKeys';
import { Card, CardContent, CardHeader, SkeletonLine, StatusBadge } from '@/shared/ui';

export function WhoIsOutTodayCard() {
  const { data = [], isLoading } = useQuery({
    queryKey: queryKeys.leaves.onLeaveToday,
    queryFn: getOnLeaveTodayApi,
    staleTime: 60_000,
  });

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <CalendarOff className="h-4 w-4 text-aqua-600" />
          Who&apos;s Out Today
        </h2>
        <StatusBadge variant={data.length > 0 ? 'warning' : 'neutral'}>
          {data.length}
        </StatusBadge>
      </CardHeader>
      <CardContent className="pt-1">
        {isLoading ? (
          <div className="space-y-2">
            <SkeletonLine className="h-3.5 w-3/4" />
            <SkeletonLine className="h-3.5 w-1/2" />
          </div>
        ) : data.length === 0 ? (
          <p className="text-xs text-slate-400">Everyone is in today.</p>
        ) : (
          <ul className="divide-y divide-hairline">
            {data.slice(0, 5).map((item) => (
              <li
                key={item.employeeId}
                className="flex items-center justify-between gap-2 py-2 text-xs first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900">{item.employeeName}</p>
                  {item.departmentName && (
                    <p className="truncate text-[11px] text-slate-400">{item.departmentName}</p>
                  )}
                </div>
                <StatusBadge variant={item.isHalfDay ? 'info' : 'warning'}>
                  {item.isHalfDay ? 'Half Day' : 'On Leave'}
                </StatusBadge>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
