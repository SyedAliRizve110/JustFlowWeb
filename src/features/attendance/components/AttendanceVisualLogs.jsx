import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { ExternalLink, MapPin, Monitor, Wifi } from 'lucide-react';
import {
  buildGoogleMapsEmbedUrl,
  buildGoogleMapsUrl,
  getAttendanceRowKey,
  hasValidCoordinates,
  isRealAttendanceRow,
} from '@/features/attendance/lib/attendanceUtils';
import {
  formatAttendanceTime,
  isWeekend,
  parseUtcAttendanceTimestamp,
  toISODate,
} from '@/shared/lib/dateUtils';
import {
  AttendanceSessionStatus,
  LeaveRequestStatus,
  REGULARIZATION_STATUS_META,
  RegularizationRequestStatus,
} from '@/shared/lib/enums';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  DatePicker,
  EmptyState,
  SkeletonTable,
  StatusBadge,
} from '@/shared/ui';

function getTimelineWindow(sessions) {
  let minWindow = 360; // 6:00 AM
  let maxWindow = 1320; // 10:00 PM

  sessions.forEach((s) => {
    const start = parseUtcAttendanceTimestamp(s.date, s.clockInTime);
    if (start) {
      const startMin = start.hour() * 60 + start.minute();
      if (startMin < minWindow) minWindow = Math.max(0, Math.floor(startMin / 60) * 60);
    }
    const end =
      s.status === AttendanceSessionStatus.Active
        ? dayjs()
        : parseUtcAttendanceTimestamp(s.date, s.clockOutTime);
    if (end) {
      const endMin = end.hour() * 60 + end.minute();
      if (endMin > maxWindow) maxWindow = Math.min(1440, Math.ceil(endMin / 60) * 60);
    }
  });

  return { minWindow, maxWindow };
}

function getTimelinePosition(session, minWindow, maxWindow) {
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

  const span = Math.max(60, maxWindow - minWindow);
  const clampedStart = Math.min(maxWindow, Math.max(minWindow, startMinutes));
  const clampedEnd = Math.min(maxWindow, Math.max(clampedStart + 10, endMinutes));

  return {
    leftPct: ((clampedStart - minWindow) / span) * 100,
    widthPct: Math.max(1.4, ((clampedEnd - clampedStart) / span) * 100),
  };
}

function buildLeaveByDateMap(leaves = []) {
  const map = new Map();
  leaves
    .filter((l) => l.status === LeaveRequestStatus.Approved && l.startDate)
    .forEach((leave) => {
      const start = dayjs(String(leave.startDate).slice(0, 10));
      const end = dayjs(String(leave.endDate || leave.startDate).slice(0, 10));
      if (!start.isValid() || !end.isValid()) return;

      let cursor = start;
      let guard = 0;
      while ((cursor.isBefore(end, 'day') || cursor.isSame(end, 'day')) && guard < 366) {
        map.set(cursor.format('YYYY-MM-DD'), leave);
        cursor = cursor.add(1, 'day');
        guard += 1;
      }
    });
  return map;
}

function buildHolidayByDateMap(holidays = []) {
  const map = new Map();
  holidays.forEach((h) => {
    if (!h?.date) return;
    map.set(String(h.date).slice(0, 10), h);
  });
  return map;
}

function renderPrimaryBadge(day, today) {
  if (day.type === 'holiday') {
    return <StatusBadge variant="neutral">Holiday</StatusBadge>;
  }
  if (day.type === 'leave') {
    return (
      <StatusBadge variant="info">
        {day.isHalfDayLeave ? 'Half-Day Leave' : 'On Leave'}
      </StatusBadge>
    );
  }
  if (day.type === 'weekend') {
    return <StatusBadge variant="neutral">Weekend</StatusBadge>;
  }
  if (day.type === 'absent') {
    return (
      <StatusBadge variant={day.dateKey === today ? 'neutral' : 'warning'}>
        {day.dateKey === today ? 'Not Clocked In' : 'No Record'}
      </StatusBadge>
    );
  }

  if (day.hasActiveToday) return <StatusBadge variant="success">Active</StatusBadge>;
  if (day.hasPendingReg) return <StatusBadge variant="warning">Reg. Pending</StatusBadge>;
  if (day.hasAutoClosedUnregularized) return <StatusBadge variant="warning">Auto Closed</StatusBadge>;
  if (day.hasMissedClockOut) return <StatusBadge variant="warning">Missed Clock-Out</StatusBadge>;
  if (day.hasRejectedReg && day.realSessions.length === 0) {
    return <StatusBadge variant="danger">Reg. Rejected</StatusBadge>;
  }
  if (day.hasRegularized) return <StatusBadge variant="info">Regularized</StatusBadge>;
  return <StatusBadge variant="info">Completed</StatusBadge>;
}

function LocationChip({ label, ip, lat, lng, mapKey, activeMapKey, onToggleMap }) {
  const hasCoords = hasValidCoordinates(lat, lng);
  const mapsUrl = buildGoogleMapsUrl(lat, lng);
  const embedUrl = buildGoogleMapsEmbedUrl(lat, lng);
  const isMapOpen = activeMapKey === mapKey;

  if (!ip && !hasCoords) return null;

  return (
    <div className="space-y-1.5 rounded-md border border-hairline bg-white px-2.5 py-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="font-medium text-slate-700">{label}</span>
        <div className="flex flex-wrap items-center gap-3 text-slate-500">
          {ip && (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Wifi className="h-3 w-3 text-slate-400" />
              {ip}
            </span>
          )}
          {hasCoords && mapsUrl && (
            <>
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-aqua-600 hover:text-aqua-700"
              >
                <MapPin className="h-3 w-3" />
                View on Google Maps
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
              <button
                type="button"
                onClick={() => onToggleMap(isMapOpen ? null : mapKey)}
                className="font-medium text-slate-600 underline decoration-slate-300 hover:text-slate-900"
              >
                {isMapOpen ? 'Hide Map' : 'Show Map'}
              </button>
            </>
          )}
        </div>
      </div>

      {isMapOpen && embedUrl && (
        <div className="overflow-hidden rounded-md border border-hairline">
          <iframe
            title={`${label} location map`}
            src={embedUrl}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-44 w-full border-0"
          />
        </div>
      )}
    </div>
  );
}

export function AttendanceVisualLogs({
  rows = [],
  leaves = [],
  holidays = [],
  employeeStartDate = null,
  fromDate = null,
  toDate = null,
  isLoading,
  isError,
  error,
  rangeKey,
  onRangeChange,
  dateFilter,
  onDateFilterChange,
  onRegularize,
}) {
  const [expandedDate, setExpandedDate] = useState(null);
  const [activeMapKey, setActiveMapKey] = useState(null);
  const today = toISODate();

  const calendarDays = useMemo(() => {
    const rowMap = new Map();
    rows.forEach((row) => {
      const dateKey = String(row.date).slice(0, 10);
      if (!rowMap.has(dateKey)) rowMap.set(dateKey, []);
      rowMap.get(dateKey).push(row);
    });

    const leaveMap = buildLeaveByDateMap(leaves);
    const holidayMap = buildHolidayByDateMap(holidays);

    let orderedDateKeys = [];
    if (dateFilter) {
      orderedDateKeys = [dateFilter];
    } else if (rangeKey !== 'all' && fromDate && toDate) {
      let cursor = dayjs(toDate);
      const start = dayjs(fromDate);
      let guard = 0;
      while ((cursor.isAfter(start, 'day') || cursor.isSame(start, 'day')) && guard < 120) {
        const key = cursor.format('YYYY-MM-DD');
        if (!employeeStartDate || key >= employeeStartDate || rowMap.has(key)) {
          orderedDateKeys.push(key);
        }
        cursor = cursor.subtract(1, 'day');
        guard += 1;
      }
    } else {
      orderedDateKeys = Array.from(rowMap.keys()).sort((a, b) => b.localeCompare(a));
    }

    return orderedDateKeys.map((dateKey) => {
      const dayRows = rowMap.get(dateKey) || [];
      const leave = leaveMap.get(dateKey) || null;
      const holiday = holidayMap.get(dateKey) || null;
      const weekend = isWeekend(dateKey);
      const isHalfDayLeave = Boolean(leave && (leave.isHalfDay || Number(leave.numberOfDays) < 1));

      if (dayRows.length > 0) {
        const sorted = [...dayRows].sort((a, b) =>
          String(a.clockInTime).localeCompare(String(b.clockInTime))
        );
        const realSessions = sorted.filter(isRealAttendanceRow);
        const missedRegRows = sorted.filter((s) => !isRealAttendanceRow(s));

        const hasActiveToday = realSessions.some(
          (s) => s.status === AttendanceSessionStatus.Active && dateKey === today
        );
        const hasMissedClockOut = realSessions.some(
          (s) => s.status === AttendanceSessionStatus.Active && dateKey < today && !s.isRegularized
        );
        const hasAutoClosedUnregularized = realSessions.some(
          (s) => s.isAutoClockedOut && !s.isRegularized
        );
        const hasRegularized = realSessions.some((s) => s.isRegularized);
        const hasPendingReg = sorted.some(
          (s) => s.regularizationStatus === RegularizationRequestStatus.Pending
        );
        const rejectedRow = sorted.find(
          (s) => s.regularizationStatus === RegularizationRequestStatus.Rejected
        );
        const totalHours = realSessions
          .filter((s) => s.status === AttendanceSessionStatus.InActive)
          .reduce((sum, s) => sum + Number(s.workedHours || 0), 0);

        return {
          type: 'sessions',
          dateKey,
          sessions: sorted,
          realSessions,
          missedRegRows,
          first: realSessions[0] || sorted[0],
          last: realSessions[realSessions.length - 1] || sorted[sorted.length - 1],
          hasActiveToday,
          hasMissedClockOut,
          hasAutoClosedUnregularized,
          hasRegularized,
          hasPendingReg,
          hasRejectedReg: Boolean(rejectedRow),
          rejectionReason: rejectedRow?.regularizationRejectionReason || null,
          totalHours,
          leave,
          holiday,
          weekend,
          isHalfDayLeave,
        };
      }

      if (leave) {
        return { type: 'leave', dateKey, leave, isHalfDayLeave, weekend, holiday };
      }
      if (holiday) {
        return { type: 'holiday', dateKey, holiday, weekend };
      }
      if (weekend) {
        return { type: 'weekend', dateKey, weekend };
      }
      return { type: 'absent', dateKey };
    });
  }, [rows, leaves, holidays, dateFilter, rangeKey, fromDate, toDate, today, employeeStartDate]);

  return (
    <Card>
      <CardHeader
        title="Attendance Logs"
        subtitle="Calendar-aligned daily timeline (local time, expands automatically outside 6 AM – 10 PM)"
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

            <DatePicker
              size="sm"
              align="right"
              className="w-40"
              ariaLabel="Filter by date"
              placeholder="Filter date"
              value={dateFilter}
              onChange={onDateFilterChange}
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
        ) : calendarDays.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="No attendance logs in this range"
              description="Clock in on weekdays to build your attendance timeline."
            />
          </div>
        ) : (
          <ul className="divide-y divide-hairline">
            {calendarDays.map((day) => {
              const d = dayjs(day.dateKey);
              const isExpanded = expandedDate === day.dateKey;

              if (day.type !== 'sessions') {
                const isBeforeJoining = Boolean(employeeStartDate && day.dateKey < employeeStartDate);
                const canRegularizeEmpty =
                  !isBeforeJoining &&
                  day.dateKey <= today &&
                  (day.type === 'absent' || (day.type === 'leave' && day.isHalfDayLeave));

                return (
                  <li
                    key={day.dateKey}
                    className={`px-4 py-3 sm:px-5 ${
                      day.type === 'weekend' ? 'bg-slate-50/70' : 'hover:bg-aqua-50/20'
                    }`}
                  >
                    <div className="grid grid-cols-1 items-center gap-3 md:grid-cols-12">
                      <div className="flex items-center justify-between gap-2 md:col-span-3 md:justify-start">
                        <div>
                          <p
                            className={`tabular-nums text-xs font-semibold ${
                              day.type === 'weekend' ? 'text-slate-500' : 'text-slate-900'
                            }`}
                          >
                            {d.format('DD MMM YYYY')}
                          </p>
                          <p className="text-[11px] text-slate-500">{d.format('dddd')}</p>
                        </div>
                        <div className="md:hidden">{renderPrimaryBadge(day, today)}</div>
                      </div>

                      <div className="md:col-span-4">
                        {day.type === 'leave' ? (
                          <p className="text-xs font-medium text-sky-700">
                            {day.leave.leaveTypeName || 'Approved Leave'}
                            {day.isHalfDayLeave ? ' (Half Day)' : ''}
                          </p>
                        ) : day.type === 'holiday' ? (
                          <p className="text-xs font-medium text-slate-700">
                            {day.holiday.name || 'Company Holiday'}
                          </p>
                        ) : day.type === 'weekend' ? (
                          <p className="text-[11px] text-slate-400">Weekly Off</p>
                        ) : (
                          <div className="h-2.5 w-full rounded-full bg-slate-100" />
                        )}
                      </div>

                      <div className="hidden items-center justify-end gap-2 md:col-span-3 md:flex">
                        {renderPrimaryBadge(day, today)}
                      </div>

                      <div className="flex justify-end md:col-span-2">
                        {canRegularizeEmpty && onRegularize && day.dateKey < today && (
                          <button
                            type="button"
                            onClick={() => onRegularize({ date: day.dateKey, session: null })}
                            className="text-xs font-medium text-aqua-600 hover:text-aqua-700"
                          >
                            Regularize
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                );
              }

              const lastIsReal = isRealAttendanceRow(day.last);
              const lastIsActive =
                lastIsReal && day.last.status === AttendanceSessionStatus.Active;
              const { minWindow, maxWindow } = getTimelineWindow(day.sessions);
              const canRegularizeDay =
                !day.hasPendingReg &&
                !day.hasActiveToday &&
                !day.weekend &&
                day.dateKey <= today &&
                (day.hasAutoClosedUnregularized ||
                  day.hasMissedClockOut ||
                  day.hasRejectedReg ||
                  day.realSessions.length === 0);

              const regularizeTarget =
                day.realSessions.find((s) => (s.isAutoClockedOut && !s.isRegularized) || s.status === AttendanceSessionStatus.Active) ||
                day.realSessions.find((s) => s.regularizationStatus === RegularizationRequestStatus.Rejected) ||
                day.missedRegRows[0] ||
                null;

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
                        <p className="text-[11px] text-slate-500">
                          {d.format('dddd')}
                          {day.isHalfDayLeave ? ' · Half-Day Leave' : ''}
                        </p>
                      </div>
                      <div className="md:hidden">{renderPrimaryBadge(day, today)}</div>
                    </div>

                    <div className="md:col-span-4">
                      <div className="relative h-3 w-full overflow-hidden rounded-full bg-slate-100">
                        {day.sessions.map((session, idx) => {
                          const isReal = isRealAttendanceRow(session);
                          const { leftPct, widthPct } = getTimelinePosition(
                            session,
                            minWindow,
                            maxWindow
                          );
                          const isSegActive =
                            isReal &&
                            session.status === AttendanceSessionStatus.Active &&
                            day.dateKey === today;
                          const isPendingMissed = !isReal && session.regularizationStatus === RegularizationRequestStatus.Pending;
                          const isRejectedMissed = !isReal && session.regularizationStatus === RegularizationRequestStatus.Rejected;
                          const isAutoClosed = isReal && session.isAutoClockedOut && !session.isRegularized;

                          const barClass = isSegActive
                            ? 'bg-emerald-500'
                            : isPendingMissed
                              ? 'border border-dashed border-amber-500 bg-amber-100'
                              : isRejectedMissed
                                ? 'border border-dashed border-rose-400 bg-rose-100'
                                : isAutoClosed
                                  ? 'bg-amber-400'
                                  : session.isRegularized
                                    ? 'bg-sky-500'
                                    : 'bg-aqua-500';

                          return (
                            <div
                              key={getAttendanceRowKey(session, idx)}
                              title={`${formatAttendanceTime(session.date, session.clockInTime)} – ${
                                isSegActive
                                  ? 'Now'
                                  : formatAttendanceTime(session.date, session.clockOutTime)
                              }${!isReal ? ' (Requested)' : ''}`}
                              className={`absolute top-0 h-full rounded-full ring-1 ring-white/80 ${barClass}`}
                              style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                            />
                          );
                        })}
                      </div>

                      <div className="tabular-nums mt-1 flex items-center justify-between text-[11px] text-slate-500">
                        <span>
                          {day.realSessions.length === 0 ? 'Req In: ' : 'In: '}
                          {formatAttendanceTime(day.first.date, day.first.clockInTime)}
                        </span>
                        {day.sessions.length > 1 && (
                          <span className="font-medium text-slate-400">
                            {day.sessions.length} entries
                          </span>
                        )}
                        <span>
                          {day.realSessions.length === 0 ? 'Req Out: ' : 'Out: '}
                          {lastIsActive
                            ? 'Active'
                            : lastIsReal && day.last.isAutoClockedOut && !day.last.isRegularized
                              ? 'Auto'
                              : formatAttendanceTime(day.last.date, day.last.clockOutTime)}
                        </span>
                      </div>
                      {day.hasRejectedReg && day.rejectionReason && (
                        <p className="mt-1 text-[11px] text-rose-600">
                          Rejected: {day.rejectionReason}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 md:col-span-3 md:justify-end">
                      <span className="tabular-nums text-xs font-semibold text-slate-900">
                        {day.realSessions.length === 0
                          ? '—'
                          : day.hasActiveToday && day.totalHours === 0
                            ? 'In progress'
                            : `${day.totalHours.toFixed(1)} hrs`}
                      </span>
                      <div className="hidden md:block">{renderPrimaryBadge(day, today)}</div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-3 md:col-span-2">
                      {canRegularizeDay && onRegularize && (
                        <button
                          type="button"
                          onClick={() =>
                            onRegularize({ date: day.dateKey, session: regularizeTarget })
                          }
                          className="text-xs font-medium text-amber-700 hover:text-amber-800"
                        >
                          {day.hasRejectedReg ? 'Re-apply' : 'Regularize'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setExpandedDate(isExpanded ? null : day.dateKey);
                          if (isExpanded) setActiveMapKey(null);
                        }}
                        className="text-xs font-medium text-aqua-600 hover:text-aqua-700"
                      >
                        {isExpanded ? 'Hide info' : 'Details'}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-2.5 space-y-2.5 rounded-lg border border-hairline bg-slate-50 p-3 text-[11px] text-slate-600">
                      {day.sessions.map((s, idx) => {
                        const rowKey = getAttendanceRowKey(s, idx);
                        const isReal = isRealAttendanceRow(s);
                        const segActive = isReal && s.status === AttendanceSessionStatus.Active;
                        const regMeta =
                          s.regularizationStatus != null
                            ? REGULARIZATION_STATUS_META[s.regularizationStatus]
                            : null;

                        return (
                          <div
                            key={rowKey}
                            className="space-y-2 border-b border-hairline/70 pb-2.5 last:border-b-0 last:pb-0"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="tabular-nums font-medium text-slate-800">
                                  #{idx + 1}: {formatAttendanceTime(s.date, s.clockInTime)} –{' '}
                                  {segActive
                                    ? 'Now'
                                    : isReal && s.isAutoClockedOut && !s.isRegularized
                                      ? 'Auto Closed'
                                      : formatAttendanceTime(s.date, s.clockOutTime)}
                                </span>
                                {!isReal && (
                                  <span className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                                    Requested
                                  </span>
                                )}
                                {s.isAutoClockedOut && !s.isRegularized && (
                                  <StatusBadge variant="warning">Auto Closed</StatusBadge>
                                )}
                                {s.isRegularized && (
                                  <StatusBadge variant="info">Regularized</StatusBadge>
                                )}
                                {regMeta && s.regularizationStatus !== RegularizationRequestStatus.Approved && (
                                  <StatusBadge variant={regMeta.variant}>{regMeta.label}</StatusBadge>
                                )}
                              </div>

                              <div className="flex items-center gap-3">
                                {isReal && (
                                  <span className="inline-flex items-center gap-1.5 text-slate-500">
                                    <Monitor className="h-3 w-3 text-slate-400" />
                                    {s.clockInDevice || 'Web Browser'}
                                    {s.clockOutDevice ? ` → ${s.clockOutDevice}` : ''}
                                  </span>
                                )}
                                <span className="tabular-nums font-semibold text-aqua-700">
                                  {!isReal
                                    ? '—'
                                    : segActive
                                      ? 'Active'
                                      : `${s.workedHours} hrs`}
                                </span>
                              </div>
                            </div>

                            {s.regularizationRejectionReason && (
                              <p className="text-[11px] text-rose-600">
                                Rejection reason: {s.regularizationRejectionReason}
                              </p>
                            )}

                            {isReal && (
                              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                <LocationChip
                                  label="Clock-In"
                                  ip={s.clockInIP}
                                  lat={s.clockInLatitude}
                                  lng={s.clockInLongitude}
                                  mapKey={`${rowKey}-in`}
                                  activeMapKey={activeMapKey}
                                  onToggleMap={setActiveMapKey}
                                />
                                <LocationChip
                                  label="Clock-Out"
                                  ip={s.clockOutIP}
                                  lat={s.clockOutLatitude}
                                  lng={s.clockOutLongitude}
                                  mapKey={`${rowKey}-out`}
                                  activeMapKey={activeMapKey}
                                  onToggleMap={setActiveMapKey}
                                />
                              </div>
                            )}

                            {isReal &&
                              !day.hasPendingReg &&
                              !segActive &&
                              ((s.isAutoClockedOut && !s.isRegularized) ||
                                s.regularizationStatus === RegularizationRequestStatus.Rejected) &&
                              onRegularize && (
                                <div className="flex justify-end">
                                  <button
                                    type="button"
                                    onClick={() => onRegularize({ date: day.dateKey, session: s })}
                                    className="text-[11px] font-medium text-aqua-600 hover:text-aqua-700"
                                  >
                                    {s.regularizationStatus === RegularizationRequestStatus.Rejected
                                      ? 'Re-apply Regularization'
                                      : 'Regularize This Session'}
                                  </button>
                                </div>
                              )}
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
