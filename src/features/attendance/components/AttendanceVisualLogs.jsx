import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { Monitor } from 'lucide-react';
import {
  formatAttendanceTime,
  parseUtcAttendanceTimestamp,
  toISODate,
} from '@/shared/lib/dateUtils';
import { AttendanceSessionStatus } from '@/shared/lib/enums';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  SkeletonTable,
  StatusBadge,
} from '@/shared/ui';

function getTimelinePosition(session) {
  const start = parseUtcAttendanceTimestamp(session.date, session.clockInTime);
  if (!start) return { leftPct: 0, widthPct: 0 };

  const startMinutes = start.hour() * 60 + start.minute();
  const end =
    session.status === AttendanceSessionStatus.Active
      ? dayjs()
      : parseUtcAttendanceTimestamp(session.date, session.clockOutTime);

  const endMinutes = end
    ? Math.max(startMinutes + 5, end.hour() * 60 + end.minute())
    : startMinutes + 10;
  const minWindow = 360; // 6:00 AM
  const maxWindow = 1320; // 10:00 PM
  const span = maxWindow - minWindow;
  const clampedStart = Math.min(maxWindow, Math.max(minWindow, startMinutes));
  const clampedEnd = Math.min(maxWindow, Math.max(clampedStart + 10, endMinutes));

  const leftPct = ((clampedStart - minWindow) / span) * 100;
  const widthPct = Math.max(1.2, ((clampedEnd - clampedStart) / span) * 100);
  return { leftPct, widthPct };
}

function getDayBadge(day, today) {
  if (day.hasActiveToday) return <StatusBadge variant="success">Active</StatusBadge>;
  if (day.hasMissedClockOut && day.dateKey < today) {
    return <StatusBadge variant="warning">Missed Clock-Out</StatusBadge>;
  }
  return <StatusBadge variant="info">Completed</StatusBadge>;
}

export function AttendanceVisualLogs({
  rows = [],
  isLoading,
  isError,
  error,
  rangeKey,
  onRangeChange,
  dateFilter,
  onDateFilterChange,
}) {
  const [expandedDate, setExpandedDate] = useState(null);
  const today = toISODate();

  const groupedDays = useMemo(() => {
    const map = new Map();
    rows.forEach((row) => {
      const dateKey = String(row.date).slice(0, 10);
      if (!map.has(dateKey)) map.set(dateKey, []);
      map.get(dateKey).push(row);
    });

    return Array.from(map.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([dateKey, list]) => {
        const sessions = [...list].sort((a, b) =>
          String(a.clockInTime).localeCompare(String(b.clockInTime))
        );
        const hasActive = sessions.some((s) => s.status === AttendanceSessionStatus.Active);
        const totalHours = sessions
          .filter((s) => s.status === AttendanceSessionStatus.InActive)
          .reduce((sum, s) => sum + Number(s.workedHours || 0), 0);

        return {
          dateKey,
          date: sessions[0].date,
          sessions,
          first: sessions[0],
          last: sessions[sessions.length - 1],
          hasActiveToday: hasActive && dateKey === today,
          hasMissedClockOut: hasActive && dateKey < today,
          totalHours,
        };
      });
  }, [rows, today]);

  return (
    <Card>
      <CardHeader
        title="Attendance Logs"
        subtitle="Daily timeline across 6 AM – 10 PM local time (filled = active, empty = break)"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-hairline bg-slate-50 p-0.5 text-xs">
              {[
                { key: '30d', label: '30 Days' },
                { key: 'month', label: 'This Month' },
                { key: 'all', label: 'All' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => onRangeChange(opt.key)}
                  className={`rounded-md px-2.5 py-1 font-medium ${
                    rangeKey === opt.key && !dateFilter
                      ? 'bg-white text-aqua-700 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <input
              type="date"
              aria-label="Filter by date"
              value={dateFilter}
              onChange={(e) => onDateFilterChange(e.target.value)}
              className="rounded-lg border border-hairline bg-white px-2.5 py-1 text-xs text-slate-800 focus:border-aqua-600 focus:outline-none"
            />
            {dateFilter && (
              <Button size="sm" variant="ghost" onClick={() => onDateFilterChange('')}>
                Clear
              </Button>
            )}
          </div>
        }
      />

      <CardContent className="p-0">
        {isLoading ? (
          <SkeletonTable rows={5} />
        ) : isError ? (
          <div className="p-4 text-xs text-rose-700">
            {error?.message || 'Unable to load attendance logs.'}
          </div>
        ) : groupedDays.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="No attendance logs in this range"
              description="Clock in on weekdays to build your attendance timeline."
            />
          </div>
        ) : (
          <ul className="divide-y divide-hairline">
            {groupedDays.map((day) => {
              const d = dayjs(day.date);
              const isExpanded = expandedDate === day.dateKey;
              const lastIsActive = day.last.status === AttendanceSessionStatus.Active;

              return (
                <li
                  key={day.dateKey}
                  className="px-4 py-3.5 transition-colors hover:bg-aqua-50/30 sm:px-5"
                >
                  <div className="grid grid-cols-1 items-center gap-3 md:grid-cols-12">
                    <div className="flex items-center justify-between gap-2 md:col-span-3 md:justify-start">
                      <div>
                        <p className="tabular-nums text-xs font-semibold text-slate-900">
                          {d.format('DD MMM YYYY')}
                        </p>
                        <p className="text-[11px] text-slate-500">{d.format('dddd')}</p>
                      </div>
                      <div className="md:hidden">{getDayBadge(day, today)}</div>
                    </div>

                    <div className="md:col-span-4">
                      <div className="relative h-3 w-full overflow-hidden rounded-full bg-slate-100">
                        {day.sessions.map((session, idx) => {
                          const { leftPct, widthPct } = getTimelinePosition(session);
                          const isSegActive =
                            session.status === AttendanceSessionStatus.Active &&
                            day.dateKey === today;
                          return (
                            <div
                              key={session.id || idx}
                              title={`${formatAttendanceTime(session.date, session.clockInTime)} – ${
                                isSegActive
                                  ? 'Now'
                                  : formatAttendanceTime(session.date, session.clockOutTime)
                              }`}
                              className={`absolute top-0 h-full rounded-full ring-1 ring-white/80 ${
                                isSegActive ? 'bg-emerald-500' : 'bg-aqua-500'
                              }`}
                              style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                            />
                          );
                        })}
                      </div>
                      <div className="tabular-nums mt-1 flex items-center justify-between text-[11px] text-slate-500">
                        <span>In: {formatAttendanceTime(day.first.date, day.first.clockInTime)}</span>
                        {day.sessions.length > 1 && (
                          <span className="font-medium text-slate-400">
                            {day.sessions.length} sessions
                          </span>
                        )}
                        <span>
                          Out:{' '}
                          {lastIsActive
                            ? 'Active'
                            : formatAttendanceTime(day.last.date, day.last.clockOutTime)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 md:col-span-3 md:justify-end">
                      <span className="tabular-nums text-xs font-semibold text-slate-900">
                        {day.hasActiveToday && day.totalHours === 0
                          ? 'In progress'
                          : `${day.totalHours.toFixed(1)} hrs`}
                      </span>
                      <div className="hidden md:block">{getDayBadge(day, today)}</div>
                    </div>

                    <div className="flex justify-end md:col-span-2">
                      <button
                        type="button"
                        onClick={() => setExpandedDate(isExpanded ? null : day.dateKey)}
                        className="text-xs font-medium text-aqua-600 hover:text-aqua-700"
                      >
                        {isExpanded ? 'Hide info' : 'Details'}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-2.5 space-y-1.5 rounded-lg border border-hairline bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                      {day.sessions.map((s, idx) => {
                        const segActive = s.status === AttendanceSessionStatus.Active;
                        return (
                          <div
                            key={s.id || idx}
                            className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline/60 pb-1 last:border-b-0 last:pb-0"
                          >
                            <span className="tabular-nums font-medium text-slate-800">
                              #{idx + 1}: {formatAttendanceTime(s.date, s.clockInTime)} –{' '}
                              {segActive ? 'Now' : formatAttendanceTime(s.date, s.clockOutTime)}
                            </span>
                            <span className="inline-flex items-center gap-1.5 text-slate-500">
                              <Monitor className="h-3 w-3 text-slate-400" />
                              {s.clockInDevice || 'Web Browser'}
                              {s.clockOutDevice ? ` → ${s.clockOutDevice}` : ''}
                            </span>
                            <span className="tabular-nums font-semibold text-aqua-700">
                              {segActive ? 'Active' : `${s.workedHours} hrs`}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
