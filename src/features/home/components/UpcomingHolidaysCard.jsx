import dayjs from 'dayjs';
import { CalendarHeart } from 'lucide-react';
import { PERMISSIONS } from '@/app/permissions';
import { useHolidays } from '@/features/leaves/hooks/useHolidays';
import { useAuth } from '@/shared/auth/AuthContext';
import { toISODate } from '@/shared/lib/dateUtils';
import { Card, CardContent, CardHeader, SkeletonCard } from '@/shared/ui';

export function UpcomingHolidaysCard() {
  const { hasPermission } = useAuth();
  const canView = hasPermission(PERMISSIONS.HOLIDAY_LIST);
  const currentYear = new Date().getFullYear();

  const { data, isLoading } = useHolidays({ year: currentYear, pageSize: 50 });

  if (!canView) return null;
  if (isLoading) return <SkeletonCard lines={2} />;

  const today = toISODate();
  const upcoming = (data?.collection || [])
    .filter((h) => String(h.date).slice(0, 10) >= today)
    .slice(0, 4);

  return (
    <Card>
      <CardHeader title="Upcoming Holidays" subtitle={`${currentYear}`} />
      <CardContent>
        {upcoming.length === 0 ? (
          <div className="flex items-center gap-2.5 text-xs text-slate-500">
            <CalendarHeart className="h-4 w-4 text-slate-400" />
            <span>No upcoming holidays remaining this year.</span>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {upcoming.map((holiday) => {
              const d = dayjs(holiday.date);
              return (
                <li
                  key={holiday.id}
                  className="flex items-center gap-3 rounded-lg border border-hairline/80 bg-slate-50/50 px-3 py-2"
                >
                  <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-lg bg-aqua-50 text-aqua-700">
                    <span className="text-[10px] font-semibold uppercase leading-none">
                      {d.format('MMM')}
                    </span>
                    <span className="tabular-nums text-sm font-bold leading-tight">
                      {d.format('DD')}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900">{holiday.name}</p>
                    <p className="text-[11px] text-slate-500">{d.format('dddd')}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
