import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { loginApi, logoutApi } from '@/features/auth/api/auth.api';
import {
  AUTH_STORAGE_KEY,
  readStoredSession,
  registerAuthBridge,
  writeStoredSession,
} from '@/shared/auth/authSession';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState(() => readStoredSession());

  const clearClientSession = useCallback(() => {
    writeStoredSession(null);
    queryClient.clear();
    setSession(null);
  }, [queryClient]);

  useEffect(() => {
    registerAuthBridge({
      onSessionUpdated: (nextSession) => setSession(nextSession),
      onUnauthorized: () => {
        queryClient.clear();
        setSession(null);
      },
    });
    return () => registerAuthBridge({});
  }, [queryClient]);

  useEffect(() => {
    const handleStorageChange = (event) => {
      if (event.key !== AUTH_STORAGE_KEY) return;
      queryClient.clear();
      setSession(readStoredSession());
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [queryClient]);

  const establishSession = useCallback(
    (nextSession) => {
      queryClient.clear();
      writeStoredSession(nextSession);
      setSession(nextSession);
      return nextSession;
    },
    [queryClient]
  );

  const updateTenantSession = useCallback(({ companyName, isSetupCompleted } = {}) => {
    setSession((prev) => {
      if (!prev) return prev;
      const updated = {
        ...prev,
        ...(companyName !== undefined ? { companyName } : {}),
        ...(typeof isSetupCompleted === 'boolean' ? { isSetupCompleted } : {}),
      };
      writeStoredSession(updated);
      return updated;
    });
  }, []);

  const login = useCallback(
    async (credentials) => {
      const data = await loginApi(credentials);
      return establishSession(data);
    },
    [establishSession]
  );

  const logout = useCallback(
    async ({ callServer = true } = {}) => {
      const currentRefresh = session?.refreshToken;
      clearClientSession();
      if (callServer && session?.accessToken) {
        try {
          await logoutApi({ refreshToken: currentRefresh });
        } catch {
          // Best-effort server revocation; client session is already cleared
        }
      }
    },
    [clearClientSession, session?.accessToken, session?.refreshToken]
  );

  const value = useMemo(() => {
    const permissions = session?.permissions || [];
    const permissionSet = new Set(permissions);

    return {
      session,
      isAuthenticated: Boolean(session?.accessToken),
      user: session
        ? {
            userId: session.userId,
            tenantId: session.tenantId || null,
            companyName: session.companyName || '',
            isSetupCompleted: session.isSetupCompleted ?? true,
            employeeId: session.employeeId,
            fullName: session.fullName || session.email || 'User',
            email: session.email || '',
            role: session.role || '',
          }
        : null,
      permissions,
      hasPermission: (key) => permissionSet.has(key),
      hasAnyPermission: (keys = []) => keys.some((key) => permissionSet.has(key)),
      login,
      establishSession,
      updateTenantSession,
      logout,
    };
  }, [session, login, establishSession, updateTenantSession, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>.');
  return ctx;
}
