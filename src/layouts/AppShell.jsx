import { useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { PERMISSIONS } from '@/app/permissions';
import { ChangePasswordModal } from '@/features/auth/components/ChangePasswordModal';
import { MobileBottomNav } from '@/layouts/MobileBottomNav';
import { Sidebar } from '@/layouts/Sidebar';
import { TopBar } from '@/layouts/TopBar';
import { useAuth } from '@/shared/auth/AuthContext';

export function AppShell() {
  const { user, hasPermission } = useAuth();
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const requiresSetupRedirect =
    user?.isSetupCompleted === false &&
    hasPermission(PERMISSIONS.TENANT_MANAGE) &&
    location.pathname !== '/setup';

  if (requiresSetupRedirect) {
    return <Navigate to="/setup" replace />;
  }

  return (
    <div className="flex min-h-screen bg-canvas text-slate-900">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onOpenChangePassword={() => setChangePasswordOpen(true)} />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 pb-28 sm:px-6 md:pb-8">
          <Outlet />
        </main>
      </div>

      <MobileBottomNav />
      <ChangePasswordModal open={changePasswordOpen} onOpenChange={setChangePasswordOpen} />
    </div>
  );
}
