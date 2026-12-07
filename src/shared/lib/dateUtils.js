import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';

dayjs.extend(utc);

export function toISODate(input = new Date()) {
  return dayjs(input).format('YYYY-MM-DD');
}

export function isWeekend(input = new Date()) {
  const day = dayjs(input).day();
  return day === 0 || day === 6;
}

export function isPastDate(dateStr) {
  if (!dateStr) return false;
  return String(dateStr).slice(0, 10) < toISODate();
}

/**
 * Attendance ClockInTime / ClockOutTime are persisted as UTC TimeOnly values paired with DateOnly.
 * Strips fractional ticks cleanly and interprets as UTC before converting to local dayjs.
 */
export function parseUtcAttendanceTimestamp(dateStr, timeOnlyStr) {
  if (!dateStr || !timeOnlyStr) return null;
  const cleanDate = String(dateStr).slice(0, 10);
  const cleanTime = String(timeOnlyStr).split('.')[0];
  const parsed = dayjs.utc(`${cleanDate}T${cleanTime}Z`);
  return parsed.isValid() ? parsed.local() : null;
}

export function getElapsedSecondsFromUtc(dateStr, timeOnlyStr) {
  const start = parseUtcAttendanceTimestamp(dateStr, timeOnlyStr);
  if (!start) return 0;
  return Math.max(0, dayjs().diff(start, 'second'));
}

export function formatDurationHMS(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds || 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

export function formatAttendanceTime(dateStr, timeOnlyStr, format = 'hh:mm A') {
  const local = parseUtcAttendanceTimestamp(dateStr, timeOnlyStr);
  return local ? local.format(format) : '—';
}

export function formatUtcIsoDate(isoStr, format = 'DD MMM YYYY') {
  if (!isoStr) return '—';
  const parsed = dayjs(isoStr);
  return parsed.isValid() ? parsed.format(format) : '—';
}

export function formatUtcIsoDateTime(isoStr, format = 'DD MMM YYYY, hh:mm A') {
  if (!isoStr) return '—';
  const parsed = dayjs(isoStr);
  return parsed.isValid() ? parsed.format(format) : '—';
}
