import dayjs from 'dayjs';
import { DAILY_TARGET_HOURS } from '@/features/attendance/lib/attendanceUtils';
import { useClockTimer } from '@/shared/hooks/useClockTimer';
import { AttendanceSessionStatus } from '@/shared/lib/enums';
import { Card, CardContent } from '@/shared/ui';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const TARGET_SHIFT_SECONDS = DAILY_TARGET_HOURS * 3600;

export function AttendanceTimingsCard({ todaySessions = [] }) {
  const todayIdx = dayjs().day();
  const activeSession = todaySessions.find(
    (s) => s.status === AttendanceSessionStatus.Active
  );
  const isActive = Boolean(activeSession);
  const completedHours = todaySessions
    .filter((s) => s.status === AttendanceSessionStatus.InActive)
    .reduce((sum, s) => sum + Number(s.workedHours || 0), 0);

  const { elapsedSeconds } = useClockTimer(
    activeSession?.date,
    activeSession?.clockInTime,
    isActive
  );

  const workedSeconds = Math.round(completedHours * 3600) + (isActive ? elapsedSeconds : 0);
  const progressPct = Math.min(100, Math.max(0, (workedSeconds / TARGET_SHIFT_SECONDS) * 100));

  return (
    <Card className="h-full">
      <CardContent className="flex h-full flex-col justify-between p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">Timings</h2>
          <span className="text-[11px] text-slate-500">Mon – Fri Shift</span>
        </div>

        <div className="mt-3 flex items-center justify-between gap-1.5">
          {WEEKDAYS.map((label, idx) => {
            const isToday = idx === todayIdx;
            const isWeekendDay = idx === 0 || idx === 6;
            return (
              <span
                key={`${label}-${idx}`}
                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
                  isToday
                    ? 'bg-aqua-600 text-white shadow-xs'
                    : isWeekendDay
                      ? 'bg-slate-100 text-slate-400'
                      : 'border border-hairline bg-white text-slate-700'
                }`}
              >
                {label}
              </span>
            );
          })}
        </div>

        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700">Today ({DAILY_TARGET_HOURS}h Target)</span>
            <span className="tabular-nums text-slate-500">
              {isActive
                ? 'In progress'
                : completedHours > 0
                  ? `${completedHours.toFixed(1)}h logged`
                  : 'Not started'}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-aqua-100">
            <div
              className="h-full rounded-full bg-aqua-600 transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
            <span className="tabular-nums">Target: {DAILY_TARGET_HOURS}:00 hrs</span>
            <span className="tabular-nums">{Math.round(progressPct)}% complete</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
