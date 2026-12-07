import { useQuery } from '@tanstack/react-query';
import { Award, Cake } from 'lucide-react';
import { getCelebrationsApi } from '@/features/employees/api/employees.api';
import { formatUtcIsoDate } from '@/shared/lib/dateUtils';
import { queryKeys } from '@/shared/lib/queryKeys';
import { Card, CardContent, CardHeader, SkeletonLine, StatusBadge } from '@/shared/ui';

export function CelebrationsCard({ days = 30 }) {
  const { data = [], isLoading } = useQuery({
    queryKey: queryKeys.employees.celebrations(days),
    queryFn: () => getCelebrationsApi(days),
    staleTime: 5 * 60_000,
  });

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Cake className="h-4 w-4 text-aqua-600" />
          Celebrations
        </h2>
        <span className="text-[11px] text-slate-400">Next {days}d</span>
      </CardHeader>
      <CardContent className="pt-1">
        {isLoading ? (
          <div className="space-y-2">
            <SkeletonLine className="h-3.5 w-3/4" />
            <SkeletonLine className="h-3.5 w-1/2" />
          </div>
        ) : data.length === 0 ? (
          <p className="text-xs text-slate-400">No upcoming birthdays or anniversaries.</p>
        ) : (
          <ul className="divide-y divide-hairline">
            {data.slice(0, 5).map((item, idx) => {
              const isAnniversary = item.eventType === 'WorkAnniversary';
              return (
                <li
                  key={`${item.employeeId}-${item.eventType}-${idx}`}
                  className="flex items-center justify-between gap-2 py-2 text-xs first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-aqua-50 text-aqua-700">
                      {isAnniversary ? (
                        <Award className="h-3.5 w-3.5" />
                      ) : (
                        <Cake className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900">{item.fullName}</p>
                      <p className="truncate text-[11px] text-slate-400">
                        {isAnniversary
                          ? `${item.yearsOfService} yr${item.yearsOfService === 1 ? '' : 's'} anniversary`
                          : 'Birthday'}
                      </p>
                    </div>
                  </div>
                  <StatusBadge variant={isAnniversary ? 'success' : 'info'}>
                    {formatUtcIsoDate(item.eventDate)}
                  </StatusBadge>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
