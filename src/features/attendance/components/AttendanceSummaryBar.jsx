import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, CalendarCheck2, Clock, Plane, Sparkles } from 'lucide-react';
import { getAttendanceSummaryApi } from '@/features/attendance/api/attendance.api';
import { queryKeys } from '@/shared/lib/queryKeys';
import { Card, CardContent, SkeletonLine, StatusBadge } from '@/shared/ui';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function AttendanceSummaryBar({ employeeId, year, month, onMonthChange }) {
  const currentYear = new Date().getFullYear();
  const yearOptions = [currentYear, currentYear - 1, currentYear - 2];

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.attendance.summary(employeeId, year, month),
    queryFn: () => getAttendanceSummaryApi(employeeId, year, month),
    enabled: Boolean(employeeId),
    staleTime: 60_000,
  });

  return (
    <Card>
      <CardContent className="p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarCheck2 className="h-4 w-4 text-aqua-600" />
            <h2 className="text-sm font-semibold text-slate-900">Monthly Summary</h2>
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Summary month"
              value={month}
              onChange={(e) => onMonthChange?.(year, Number(e.target.value))}
              className="rounded-lg border border-hairline bg-white px-2.5 py-1 text-xs text-slate-700 focus:border-aqua-600 focus:outline-none"
            >
              {MONTHS.map((label, idx) => (
                <option key={label} value={idx + 1}>
                  {label}
                </option>
              ))}
            </select>
            <select
              aria-label="Summary year"
              value={year}
              onChange={(e) => onMonthChange?.(Number(e.target.value), month)}
              className="tabular-nums rounded-lg border border-hairline bg-white px-2.5 py-1 text-xs text-slate-700 focus:border-aqua-600 focus:outline-none"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonLine key={i} className="h-12 w-full rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-xl border border-hairline bg-slate-50/70 p-2.5">
              <p className="text-[11px] font-medium text-slate-500">PRESENT / WORKING</p>
              <p className="tabular-nums mt-1 text-base font-bold text-slate-900">
                {data?.presentDays ?? 0} / {data?.workingDaysInMonth ?? 0}d
              </p>
            </div>

            <div className="rounded-xl border border-hairline bg-slate-50/70 p-2.5">
              <p className="text-[11px] font-medium text-slate-500">TOTAL WORKED</p>
              <p className="tabular-nums mt-1 text-base font-bold text-aqua-700">
                {Number(data?.totalWorkedHours ?? 0).toFixed(1)}h
              </p>
            </div>

            <div className="rounded-xl border border-hairline bg-slate-50/70 p-2.5">
              <p className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
                <Clock className="h-3 w-3 text-aqua-600" />
                AVG / DAY
              </p>
              <p className="tabular-nums mt-1 text-base font-bold text-slate-900">
                {Number(data?.avgHoursPerDay ?? 0).toFixed(1)}h
              </p>
            </div>

            <div className="rounded-xl border border-hairline bg-slate-50/70 p-2.5">
              <p className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
                <Plane className="h-3 w-3 text-amber-500" />
                APPROVED LEAVES
              </p>
              <p className="tabular-nums mt-1 text-base font-bold text-slate-900">
                {data?.approvedLeaveDays ?? 0}d
              </p>
            </div>

            <div className="rounded-xl border border-hairline bg-slate-50/70 p-2.5">
              <p className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
                <Sparkles className="h-3 w-3 text-tealAccent-600" />
                HOLIDAYS
              </p>
              <p className="tabular-nums mt-1 text-base font-bold text-slate-900">
                {data?.holidayCount ?? 0}
              </p>
            </div>

            <div className="rounded-xl border border-hairline bg-slate-50/70 p-2.5">
              <p className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
                <AlertTriangle className="h-3 w-3 text-rose-500" />
                MISSED OUT
              </p>
              <div className="mt-1">
                <StatusBadge variant={(data?.missedClockOuts ?? 0) > 0 ? 'warning' : 'success'}>
                  {data?.missedClockOuts ?? 0}
                </StatusBadge>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
