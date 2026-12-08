import { useMemo } from 'react';
import { BarChart3 } from 'lucide-react';
import { LeaveBalanceDonutCard } from '@/features/leaves/components/LeaveBalanceDonutCard';
import { useLeaveHistory } from '@/features/leaves/hooks/useLeaveRequests';
import { LeaveRequestStatus } from '@/shared/lib/enums';
import { Card, CardContent, CardHeader, SkeletonLine } from '@/shared/ui';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function MyLeaveStatsRow({ employeeId, year }) {
  const { data: history = [], isLoading } = useLeaveHistory(employeeId, year);

  const { weeklyCounts, monthlyCounts } = useMemo(() => {
    const weekly = [0, 0, 0, 0, 0, 0, 0]; // Mon..Sun
    const monthly = Array(12).fill(0);

    history
      .filter((r) => r.status === LeaveRequestStatus.Approved)
      .forEach((req) => {
        if (!req.startDate) return;
        const start = new Date(req.startDate);
        const end = req.endDate ? new Date(req.endDate) : new Date(req.startDate);
        if (Number.isNaN(start.getTime())) return;

        const mIdx = start.getMonth();
        if (mIdx >= 0 && mIdx < 12) {
          monthly[mIdx] += Number(req.numberOfDays || 0);
        }

        const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
        const endDate = new Date(end.getFullYear(), end.getMonth(), end.getDate());
        let safety = 0;
        while (cursor <= endDate && safety < 366) {
          const jsDay = cursor.getDay(); // 0=Sun..6=Sat
          const monIdx = jsDay === 0 ? 6 : jsDay - 1;
          // Count weekdays (or all days if explicitly requested on weekend)
          if (monIdx < 5) {
            weekly[monIdx] += req.numberOfDays < 1 ? Number(req.numberOfDays) : 1;
          }
          cursor.setDate(cursor.getDate() + 1);
          safety += 1;
        }
      });

    return { weeklyCounts: weekly, monthlyCounts: monthly };
  }, [history]);

  const maxWeekly = Math.max(1, ...weeklyCounts);
  const maxMonthly = Math.max(1, ...monthlyCounts);

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold text-slate-900">My Leave Stats</h2>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Weekly Pattern */}
        <Card className="lg:col-span-4">
          <CardHeader className="pb-2">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <BarChart3 className="h-3.5 w-3.5 text-indigo-500" />
              Weekly Pattern
            </h3>
          </CardHeader>
          <CardContent className="pt-2">
            {isLoading ? (
              <SkeletonLine className="h-32 w-full rounded-xl" />
            ) : (
              <div className="flex h-36 items-end justify-between gap-2 pt-4">
                {WEEKDAYS.map((day, idx) => {
                  const val = weeklyCounts[idx];
                  const pct = val > 0 ? Math.max(12, Math.round((val / maxWeekly) * 100)) : 4;
                  return (
                    <div
                      key={day}
                      title={`${day}: ${val} day(s)`}
                      className="flex flex-1 flex-col items-center gap-1.5"
                    >
                      <span className="text-[10px] font-medium tabular-nums text-slate-500">
                        {val > 0 ? val : ''}
                      </span>
                      <div className="flex h-20 w-full items-end justify-center">
                        <div
                          className={`w-5 rounded-t-md transition-all ${
                            val > 0 ? 'bg-indigo-500' : 'bg-slate-200/80'
                          }`}
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-medium text-slate-500">{day}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Donut Breakdown */}
        <div className="lg:col-span-4">
          <LeaveBalanceDonutCard employeeId={employeeId} year={year} />
        </div>

        {/* Monthly Stats */}
        <Card className="lg:col-span-4">
          <CardHeader className="pb-2">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <BarChart3 className="h-3.5 w-3.5 text-emerald-500" />
              Monthly Stats ({year})
            </h3>
          </CardHeader>
          <CardContent className="pt-2">
            {isLoading ? (
              <SkeletonLine className="h-32 w-full rounded-xl" />
            ) : (
              <div className="flex h-36 items-end justify-between gap-1 pt-4">
                {MONTHS.map((m, idx) => {
                  const val = monthlyCounts[idx];
                  const pct = val > 0 ? Math.max(12, Math.round((val / maxMonthly) * 100)) : 4;
                  return (
                    <div
                      key={m}
                      title={`${m} ${year}: ${val} day(s)`}
                      className="flex flex-1 flex-col items-center gap-1.5"
                    >
                      <span className="text-[9px] font-medium tabular-nums text-slate-500">
                        {val > 0 ? val : ''}
                      </span>
                      <div className="flex h-20 w-full items-end justify-center">
                        <div
                          className={`w-3 rounded-t-md transition-all ${
                            val > 0 ? 'bg-indigo-500' : 'bg-slate-200/80'
                          }`}
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[9px] font-medium text-slate-500">{m}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
