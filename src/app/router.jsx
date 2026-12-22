import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PERMISSIONS } from '@/app/permissions';
import { AppShell } from '@/layouts/AppShell';
import { useAuth } from '@/shared/auth/AuthContext';
import { RequireAuth } from '@/shared/auth/RequireAuth';
import { RequirePermission } from '@/shared/auth/RequirePermission';
import { ModulePlaceholderPage } from '@/shared/ui/ModulePlaceholderPage';
import { SkeletonCard } from '@/shared/ui';

const LandingPage = lazy(() =>
  import('@/features/marketing/pages/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const LoginPage = lazy(() =>
  import('@/features/auth/pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const HomePage = lazy(() =>
  import('@/features/home/pages/HomePage').then((m) => ({ default: m.HomePage }))
);
const AttendancePage = lazy(() =>
  import('@/features/attendance/pages/AttendancePage').then((m) => ({ default: m.AttendancePage }))
);
const LeavesPage = lazy(() =>
  import('@/features/leaves/pages/LeavesPage').then((m) => ({ default: m.LeavesPage }))
);
const EmployeeProfilePage = lazy(() =>
  import('@/features/employees/pages/EmployeeProfilePage').then((m) => ({
    default: m.EmployeeProfilePage,
  }))
);
const MyTeamPage = lazy(() =>
  import('@/features/team/pages/MyTeamPage').then((m) => ({ default: m.MyTeamPage }))
);
const DirectoryPage = lazy(() =>
  import('@/features/directory/pages/DirectoryPage').then((m) => ({ default: m.DirectoryPage }))
);
const OrganizationPage = lazy(() =>
  import('@/features/organization/pages/OrganizationPage').then((m) => ({ default: m.OrganizationPage }))
);
const LeaveAdminPage = lazy(() =>
  import('@/features/leave-admin/pages/LeaveAdminPage').then((m) => ({ default: m.LeaveAdminPage }))
);
const EmployeeLeaveBalancesPage = lazy(() =>
  import('@/features/leave-admin/pages/EmployeeLeaveBalancesPage').then((m) => ({
    default: m.EmployeeLeaveBalancesPage,
  }))
);
const RolesPermissionsPage = lazy(() =>
  import('@/features/rbac/pages/RolesPermissionsPage').then((m) => ({ default: m.RolesPermissionsPage }))
);
const RegisterCompanyPage = lazy(() =>
  import('@/features/tenant/pages/RegisterCompanyPage').then((m) => ({
    default: m.RegisterCompanyPage,
  }))
);
const CompanySetupWizardPage = lazy(() =>
  import('@/features/tenant/pages/CompanySetupWizardPage').then((m) => ({
    default: m.CompanySetupWizardPage,
  }))
);
const CompanySettingsPage = lazy(() =>
  import('@/features/tenant/pages/CompanySettingsPage').then((m) => ({
    default: m.CompanySettingsPage,
  }))
);

function RouteFallback() {
  return (
    <div className="mx-auto max-w-4xl py-8">
      <SkeletonCard lines={4} />
    </div>
  );
}

function RootRoute() {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <LandingPage />;
  return (
    <RequireAuth>
      <AppShell />
    </RequireAuth>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register-company" element={<RegisterCompanyPage />} />

          <Route element={<RootRoute />}>
            <Route path="/" element={<HomePage />} />
          </Route>

          <Route
            element={
              <RequireAuth>
                <AppShell />
              </RequireAuth>
            }
          >
            <Route
              path="/attendance"
              element={
                <RequirePermission
                  anyOf={[PERMISSIONS.ATTENDANCE_SELF, PERMISSIONS.ATTENDANCE_MANAGE]}
                >
                  <AttendancePage />
                </RequirePermission>
              }
            />
            <Route
              path="/leaves"
              element={
                <RequirePermission
                  anyOf={[
                    PERMISSIONS.LEAVE_SELF,
                    PERMISSIONS.LEAVE_MANAGE,
                    PERMISSIONS.HOLIDAY_VIEW,
                    PERMISSIONS.HOLIDAY_MANAGE,
                  ]}
                >
                  <LeavesPage />
                </RequirePermission>
              }
            />
            <Route path="/my-profile" element={<EmployeeProfilePage />} />
            <Route path="/employees/:employeeId" element={<EmployeeProfilePage />} />
            <Route
              path="/my-team"
              element={
                <RequirePermission
                  anyOf={[PERMISSIONS.TEAM_MANAGE, PERMISSIONS.ATTENDANCE_MANAGE, PERMISSIONS.LEAVE_MANAGE]}
                >
                  <MyTeamPage />
                </RequirePermission>
              }
            />
            <Route
              path="/directory"
              element={
                <RequirePermission
                  anyOf={[PERMISSIONS.EMPLOYEE_DIRECTORY, PERMISSIONS.EMPLOYEE_MANAGE]}
                >
                  <DirectoryPage />
                </RequirePermission>
              }
            />
            <Route
              path="/organization"
              element={
                <RequirePermission
                  anyOf={[PERMISSIONS.ORGANIZATION_VIEW, PERMISSIONS.ORGANIZATION_MANAGE]}
                >
                  <OrganizationPage />
                </RequirePermission>
              }
            />
            <Route
              path="/leave-admin"
              element={
                <RequirePermission
                  anyOf={[PERMISSIONS.LEAVE_MANAGE, PERMISSIONS.HOLIDAY_MANAGE]}
                >
                  <LeaveAdminPage />
                </RequirePermission>
              }
            />
            <Route
              path="/leave-admin/employee/:employeeId"
              element={
                <RequirePermission permission={PERMISSIONS.LEAVE_MANAGE}>
                  <EmployeeLeaveBalancesPage />
                </RequirePermission>
              }
            />
            <Route
              path="/roles-access"
              element={
                <RequirePermission
                  anyOf={[PERMISSIONS.ROLE_MANAGE, PERMISSIONS.USER_MANAGE]}
                >
                  <RolesPermissionsPage />
                </RequirePermission>
              }
            />
            <Route
              path="/setup"
              element={
                <RequirePermission permission={PERMISSIONS.TENANT_MANAGE}>
                  <CompanySetupWizardPage />
                </RequirePermission>
              }
            />
            <Route
              path="/company-settings"
              element={
                <RequirePermission permission={PERMISSIONS.TENANT_MANAGE}>
                  <CompanySettingsPage />
                </RequirePermission>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
