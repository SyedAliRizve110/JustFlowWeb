import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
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
  const showSetupBanner =
    user?.isSetupCompleted === false &&
    hasPermission(PERMISSIONS.TENANT_MANAGE) &&
    location.pathname !== '/setup';

  return (
    <div className="flex min-h-screen bg-canvas text-slate-900">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onOpenChangePassword={() => setChangePasswordOpen(true)} />

        {showSetupBanner && (
          <div className="border-b border-aqua-200 bg-aqua-50/90 px-4 py-2 text-xs text-aqua-950 sm:px-6">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-medium">
                <Sparkles className="h-3.5 w-3.5 text-aqua-700" />
                Finish setting up your company branches, leave policy, and initial team.
              </span>
              <Link
                to="/setup"
                className="font-semibold text-aqua-800 hover:text-aqua-950 hover:underline"
              >
                Complete Workspace Setup →
              </Link>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 pb-20 sm:px-6 md:pb-8">
          <Outlet />
        </main>
      </div>

      <MobileBottomNav />
      <ChangePasswordModal open={changePasswordOpen} onOpenChange={setChangePasswordOpen} />
    </div>
  );
}
