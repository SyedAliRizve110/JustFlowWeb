import { Clock, LogIn, LogOut } from 'lucide-react';
import { PERMISSIONS } from '@/app/permissions';
import { useAttendanceActions } from '@/features/attendance/hooks/useAttendanceActions';
import { useTodayAttendance } from '@/features/attendance/hooks/useTodayAttendance';
import { useAuth } from '@/shared/auth/AuthContext';
import { useClockTimer } from '@/shared/hooks/useClockTimer';
import { formatAttendanceTime, isWeekend, toISODate } from '@/shared/lib/dateUtils';
import { AttendanceSessionStatus } from '@/shared/lib/enums';
import { Button, Card, CardContent, CardHeader, SkeletonCard, StatusBadge } from '@/shared/ui';

export function TodayAttendanceWidget() {
  const { user, hasPermission } = useAuth();
  const employeeId = user?.employeeId;

  const { data: sessions = [], isLoading, isError, error } = useTodayAttendance(employeeId);
  const { clockIn, clockOut, isPending, actionError } = useAttendanceActions(employeeId);

  const activeSession =
    sessions.find((s) => s.status === AttendanceSessionStatus.Active) || null;
  const isShiftActive = Boolean(activeSession);
  const completedHours = sessions
    .filter((s) => s.status === AttendanceSessionStatus.InActive)
    .reduce((sum, s) => sum + Number(s.workedHours || 0), 0);
  const weekendToday = isWeekend();

  const { formatted: elapsedFormatted } = useClockTimer(
    activeSession?.date,
    activeSession?.clockInTime,
    isShiftActive
  );

  const canClockIn = hasPermission(PERMISSIONS.ATTENDENCE_CLOCK_IN);
  const canClockOut = hasPermission(PERMISSIONS.ATTENDENCE_CLOCK_OUT);

  if (isLoading) return <SkeletonCard lines={3} />;

  const statusBadge = isShiftActive ? (
    <StatusBadge variant="success">Clocked In</StatusBadge>
  ) : sessions.length > 0 ? (
    <StatusBadge variant="info">Clocked Out</StatusBadge>
  ) : weekendToday ? (
    <StatusBadge variant="neutral">Weekend</StatusBadge>
  ) : (
    <StatusBadge variant="warning">Not Clocked In</StatusBadge>
  );

  return (
    <Card className="overflow-hidden">
      <CardHeader
        title="Today's Attendance"
        subtitle={toISODate()}
        action={statusBadge}
        className="bg-aqua-50/40"
      />
      <CardContent className="space-y-4">
        {(actionError || isError) && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
          >
            {actionError || error?.message || 'Unable to load attendance.'}
          </div>
        )}

        {isShiftActive && (
          <div className="rounded-xl border border-aqua-100 bg-aqua-50/50 p-4 text-center">
            <p className="text-[11px] font-medium uppercase tracking-wider text-aqua-700">
              Active Session Duration
            </p>
            <p className="tabular-nums mt-1 text-3xl font-bold tracking-tight text-slate-900">
              {elapsedFormatted}
            </p>
            <p className="mt-1.5 text-xs text-slate-500">
              Clocked in at{' '}
              <span className="tabular-nums font-medium text-slate-700">
                {formatAttendanceTime(activeSession.date, activeSession.clockInTime)}
              </span>
            </p>
          </div>
        )}

        {sessions.length > 0 ? (
          <div className="space-y-1.5 rounded-xl border border-hairline bg-slate-50/60 p-3">
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
              <span>Today&apos;s Sessions ({sessions.length})</span>
              {completedHours > 0 && (
                <span className="tabular-nums font-semibold text-aqua-700">
                  {completedHours.toFixed(1)} hrs logged
                </span>
              )}
            </div>
            <ul className="max-h-28 space-y-1 overflow-y-auto pr-0.5 text-xs">
              {sessions.map((s, idx) => {
                const active = s.status === AttendanceSessionStatus.Active;
                return (
                  <li
                    key={s.id || idx}
                    className="flex items-center justify-between rounded-md bg-white px-2.5 py-1.5 ring-1 ring-slate-200/70"
                  >
                    <span className="tabular-nums text-slate-700">
                      <span className="mr-1.5 font-medium text-slate-400">#{idx + 1}</span>
                      {formatAttendanceTime(s.date, s.clockInTime)} –{' '}
                      {active ? 'Now' : formatAttendanceTime(s.date, s.clockOutTime)}
                    </span>
                    <span className="tabular-nums font-semibold text-aqua-700">
                      {active ? 'Active' : `${s.workedHours}h`}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-xl border border-hairline bg-slate-50/60 p-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-aqua-50 text-aqua-600">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900">
                {weekendToday ? 'Weekend — Enjoy your break' : 'Ready to start your shift?'}
              </p>
              <p className="text-xs text-slate-500">
                {weekendToday
                  ? 'Clock-in is enabled Monday to Friday.'
                  : 'Tap Clock In to record your shift start.'}
              </p>
            </div>
          </div>
        )}

        <div className="pt-0.5">
          {isShiftActive
            ? canClockOut && (
                <Button
                  variant="danger"
                  isLoading={isPending}
                  disabled={weekendToday}
                  onClick={() => clockOut()}
                  className="w-full"
                >
                  <LogOut className="h-4 w-4" />
                  Clock Out
                </Button>
              )
            : canClockIn && (
                <Button
                  variant="primary"
                  isLoading={isPending}
                  disabled={weekendToday}
                  onClick={() => clockIn()}
                  className="w-full"
                >
                  <LogIn className="h-4 w-4" />
                  {weekendToday ? 'Weekday Only' : 'Clock In'}
                </Button>
              )}
        </div>
      </CardContent>
    </Card>
  );
}
