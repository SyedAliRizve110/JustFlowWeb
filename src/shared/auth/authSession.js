const STORAGE_KEY = 'justflow_auth_session';

let unauthorizedHandler = null;
let sessionUpdatedHandler = null;

export function registerAuthBridge({ onUnauthorized, onSessionUpdated }) {
  unauthorizedHandler = onUnauthorized || null;
  sessionUpdatedHandler = onSessionUpdated || null;
}

export function readStoredSession() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeStoredSession(session) {
  try {
    if (!session) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
}

export function getAccessToken() {
  return readStoredSession()?.accessToken ?? null;
}

export function getRefreshToken() {
  return readStoredSession()?.refreshToken ?? null;
}

export function notifySessionRefreshed(nextSession) {
  writeStoredSession(nextSession);
  sessionUpdatedHandler?.(nextSession);
}

export function notifySessionUnauthorized() {
  writeStoredSession(null);
  unauthorizedHandler?.();
}

export { STORAGE_KEY as AUTH_STORAGE_KEY };
