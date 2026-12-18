import dayjs from 'dayjs';
import { useState } from 'react';
import { Clock, LogIn, LogOut } from 'lucide-react';
import { PERMISSIONS } from '@/app/permissions';
import { useAttendanceActions } from '@/features/attendance/hooks/useAttendanceActions';
import { useTodayAttendance } from '@/features/attendance/hooks/useTodayAttendance';
import { useAuth } from '@/shared/auth/AuthContext';
import { useClockTimer } from '@/shared/hooks/useClockTimer';
import {
  formatAttendanceTime,
  isWeekend,
  parseUtcAttendanceTimestamp,
  toISODate,
} from '@/shared/lib/dateUtils';
import { AttendanceSessionStatus } from '@/shared/lib/enums';
import { Button, Card, CardContent, CardHeader, SkeletonCard, StatusBadge } from '@/shared/ui';

function getSegmentPos(session) {
  const start = parseUtcAttendanceTimestamp(session.date, session.clockInTime);
  if (!start) return { leftPct: 0, widthPct: 0 };
  const startMin = start.hour() * 60 + start.minute();
  const end =
    session.status === AttendanceSessionStatus.Active
      ? dayjs()
      : parseUtcAttendanceTimestamp(session.date, session.clockOutTime);
  const endMin = end ? Math.max(startMin + 5, end.hour() * 60 + end.minute()) : startMin + 10;
  const minW = 360;
  const maxW = 1320;
  const span = maxW - minW;
  const clampedStart = Math.min(maxW, Math.max(minW, startMin));
  const clampedEnd = Math.min(maxW, Math.max(clampedStart + 10, endMin));
  return {
    leftPct: ((clampedStart - minW) / span) * 100,
    widthPct: Math.max(1.8, ((clampedEnd - clampedStart) / span) * 100),
  };
}

export function TodayAttendanceWidget() {
  const { user, hasPermission } = useAuth();
  const employeeId = user?.employeeId;
  const [hoveredIdx, setHoveredIdx] = useState(null);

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

  const canClockAction = hasPermission(PERMISSIONS.ATTENDANCE_SELF);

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
          <div className="space-y-2 rounded-xl border border-hairline bg-slate-50/60 p-3">
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
              <span>Today&apos;s Timeline</span>
              {completedHours > 0 && (
                <span className="tabular-nums font-semibold text-aqua-700">
                  {completedHours.toFixed(1)} hrs logged
                </span>
              )}
            </div>

            <div className="relative h-3 w-full overflow-visible rounded-full bg-slate-200/75">
              {sessions.map((s, idx) => {
                const active = s.status === AttendanceSessionStatus.Active;
                const { leftPct, widthPct } = getSegmentPos(s);
                const isHovered = hoveredIdx === idx;
                return (
                  <div
                    key={s.id || idx}
                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className={`absolute top-0 h-3 cursor-pointer rounded-full transition-colors ${
                      active ? 'bg-emerald-500' : 'bg-aqua-600'
                    }`}
                  >
                    {isHovered && (
                      <div className="absolute -top-8 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[10px] font-medium text-white shadow-md">
                        {formatAttendanceTime(s.date, s.clockInTime)} –{' '}
                        {active ? 'Now' : formatAttendanceTime(s.date, s.clockOutTime)}
                        {!active ? ` (${s.workedHours}h)` : ''}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span className="tabular-nums">
                In: {formatAttendanceTime(sessions[0].date, sessions[0].clockInTime)}
              </span>
              <span>
                {sessions.length} {sessions.length === 1 ? 'session' : 'sessions'}
              </span>
              <span className="tabular-nums">
                Out:{' '}
                {isShiftActive
                  ? 'Active'
                  : formatAttendanceTime(
                      sessions[sessions.length - 1].date,
                      sessions[sessions.length - 1].clockOutTime
                    )}
              </span>
            </div>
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

        <div className="space-y-1.5 pt-0.5">
          {isShiftActive
            ? canClockAction && (
                <>
                  <Button
                    variant="danger"
                    isLoading={isPending}
                    disabled={weekendToday}
                    onClick={() => clockOut()}
                    className="w-full"
                  >
                    <LogOut className="h-4 w-4" />
                    {weekendToday ? 'Clock Out (Weekday Only)' : 'Clock Out'}
                  </Button>
                  {weekendToday && (
                    <p className="text-center text-[11px] text-slate-500">
                      Submit a regularization request from My Attendance if this shift needs closing.
                    </p>
                  )}
                </>
              )
            : canClockAction && (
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
