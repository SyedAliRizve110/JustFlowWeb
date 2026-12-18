import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import { EMPTY_GUID } from '@/shared/lib/enums';

dayjs.extend(utc);

export const DAILY_TARGET_HOURS = 9;

export function isRealAttendanceRow(row) {
  return Boolean(row?.id) && row.id !== EMPTY_GUID;
}

export function getAttendanceRowKey(row, idx = 0) {
  if (isRealAttendanceRow(row)) return row.id;
  return `reg-${row?.regularizationRequestId || idx}`;
}

export function normalizeGuidOrNull(value) {
  if (!value || value === EMPTY_GUID) return null;
  return value;
}

export function hasValidCoordinates(lat, lng) {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function buildGoogleMapsUrl(lat, lng) {
  if (!hasValidCoordinates(lat, lng)) return null;
  return `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}`;
}

export function buildGoogleMapsEmbedUrl(lat, lng) {
  if (!hasValidCoordinates(lat, lng)) return null;
  return `https://maps.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}&z=15&output=embed`;
}

export function captureBrowserLocation(timeoutMs = 5000) {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return Promise.resolve({ latitude: null, longitude: null });
  }

  return new Promise((resolve) => {
    let settled = false;
    const done = (coords) => {
      if (settled) return;
      settled = true;
      resolve(coords);
    };

    const timer = setTimeout(() => done({ latitude: null, longitude: null }), timeoutMs + 500);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        clearTimeout(timer);
        const { latitude, longitude } = pos.coords || {};
        if (hasValidCoordinates(latitude, longitude)) {
          done({ latitude, longitude });
        } else {
          done({ latitude: null, longitude: null });
        }
      },
      () => {
        clearTimeout(timer);
        done({ latitude: null, longitude: null });
      },
      {
        enableHighAccuracy: true,
        timeout: timeoutMs,
        maximumAge: 60_000,
      }
    );
  });
}

/**
 * Converts a local browser HH:mm time on a given YYYY-MM-DD date to UTC TimeOnly string (HH:mm:ss).
 */
export function localTimeToUtcTimeOnly(dateStr, localHHmm) {
  if (!dateStr || !localHHmm) return null;
  const cleanDate = String(dateStr).slice(0, 10);
  const parsed = dayjs(`${cleanDate}T${localHHmm}`);
  if (!parsed.isValid()) return null;
  return parsed.utc().format('HH:mm:ss');
}

/**
 * Returns the Monday of the week containing `input` (fixes Sunday jumping forward to tomorrow).
 */
export function getCurrentWeekMonday(input = dayjs()) {
  const d = dayjs(input);
  return d.day() === 0 ? d.subtract(6, 'day') : d.startOf('week').add(1, 'day');
}
