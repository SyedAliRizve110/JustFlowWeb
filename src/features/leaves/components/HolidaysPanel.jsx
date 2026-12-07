import dayjs from 'dayjs';
import { PERMISSIONS } from '@/app/permissions';
import { useHolidays } from '@/features/leaves/hooks/useHolidays';
import { useAuth } from '@/shared/auth/AuthContext';
import { Card, CardContent, CardHeader, EmptyState, SkeletonCard } from '@/shared/ui';

export function HolidaysPanel({ year }) {
  const { hasPermission } = useAuth();
  const canView = hasPermission(PERMISSIONS.HOLIDAY_LIST);
  const { data, isLoading } = useHolidays({ year, pageSize: 100 });

  if (!canView) return null;
  if (isLoading) return <SkeletonCard lines={3} />;

  const holidays = data?.collection || [];

  return (
    <Card>
      <CardHeader title="Company Holidays" subtitle={`${year}`} />
      <CardContent>
        {holidays.length === 0 ? (
          <EmptyState title="No holidays listed" description={`No holidays configured for ${year}.`} />
        ) : (
          <ul className="divide-y divide-hairline">
            {holidays.map((h) => {
              const d = dayjs(h.date);
              return (
                <li key={h.id} className="flex items-center justify-between py-2.5 text-xs">
                  <span className="font-medium text-slate-900">{h.name}</span>
                  <span className="tabular-nums text-slate-500">{d.format('DD MMM, ddd')}</span>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
