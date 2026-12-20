import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, ChevronDown, Clock, KeyRound, LogOut, Search, UserCircle } from 'lucide-react';
import { PERMISSIONS } from '@/app/permissions';
import { useTodayAttendance } from '@/features/attendance/hooks/useTodayAttendance';
import { EmployeeSearchBox } from '@/layouts/EmployeeSearchBox';
import { useAuth } from '@/shared/auth/AuthContext';
import { useClockTimer } from '@/shared/hooks/useClockTimer';
import { AttendanceSessionStatus } from '@/shared/lib/enums';
import { EmployeeAvatar, StatusBadge } from '@/shared/ui';

export function TopBar({ onOpenChangePassword }) {
  const { user, hasPermission, hasAnyPermission, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const canSearchEmployees = hasAnyPermission([
    PERMISSIONS.EMPLOYEE_DIRECTORY,
    PERMISSIONS.EMPLOYEE_MANAGE,
  ]);

  const { data: todaySessions = [] } = useTodayAttendance(user?.employeeId);
  const activeSession = todaySessions.find(
    (s) => s.status === AttendanceSessionStatus.Active
  );
  const isClockedIn = Boolean(activeSession);
  const { formatted: shiftElapsed } = useClockTimer(
    activeSession?.date,
    activeSession?.clockInTime,
    isClockedIn
  );

  const initials = (user?.fullName || 'JF')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-aqua-700/40 bg-gradient-to-r from-aqua-700 via-aqua-600 to-tealAccent-600 px-4 text-white shadow-xs backdrop-blur sm:px-6">
      {mobileSearchOpen && canSearchEmployees ? (
        <div className="flex w-full items-center sm:hidden">
          <EmployeeSearchBox mobileExpanded onClose={() => setMobileSearchOpen(false)} />
        </div>
      ) : (
        <>
          <div className="flex min-w-0 items-center gap-3 sm:gap-6">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/20 text-xs font-bold text-white md:hidden">
              JF
            </div>
            <span className="truncate text-sm font-semibold text-white md:hidden">
              {user?.companyName || 'JustFlow'}
            </span>
            <span className="hidden max-w-[280px] truncate whitespace-nowrap text-xs font-medium text-white/90 md:inline">
              {user?.companyName
                ? `${user.companyName} · HRMS & People Workspace`
                : 'HRMS & People Workspace'}
            </span>
            {canSearchEmployees && <EmployeeSearchBox />}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3">
            {canSearchEmployees && (
              <button
                type="button"
                aria-label="Search employees"
                onClick={() => {
                  setMenuOpen(false);
                  setMobileSearchOpen(true);
                }}
                className="flex h-9 w-9 items-center justify-center rounded-full text-white hover:bg-white/15 sm:hidden"
              >
                <Search className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
            )}
        {isClockedIn && (
          <Link
            to="/"
            className="hidden items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-2.5 py-1 text-xs font-medium text-white sm:inline-flex"
          >
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="tabular-nums">{shiftElapsed}</span>
          </Link>
        )}

        <div className="relative">
          <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="flex min-h-[40px] items-center gap-2.5 rounded-lg px-2 py-1 text-left hover:bg-white/15"
        >
          <EmployeeAvatar
            employeeId={user?.employeeId}
            name={user?.fullName}
            size="sm"
            variant="topbar"
          />
          <div className="hidden sm:block">
            <p className="max-w-[160px] truncate text-xs font-semibold text-white">
              {user?.fullName}
            </p>
            <p className="max-w-[160px] truncate text-[11px] text-white/80">{user?.email}</p>
          </div>
          <ChevronDown className="h-3.5 w-3.5 text-white/80" />
        </button>

        {menuOpen && (
          <>
            <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
            <div className="absolute right-0 z-40 mt-1.5 w-60 rounded-xl border border-hairline bg-surface p-1.5 shadow-lg">
              <div className="border-b border-hairline px-3 py-2">
                <p className="truncate text-xs font-semibold text-slate-900">{user?.fullName}</p>
                <p className="truncate text-[11px] text-slate-500">{user?.email}</p>
                {user?.role && (
                  <StatusBadge variant="info" className="mt-1.5">
                    {user.role}
                  </StatusBadge>
                )}
              </div>

              <div className="py-1">
                <Link
                  to="/my-profile"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <UserCircle className="h-4 w-4 text-slate-400" />
                  My Profile
                </Link>
                {hasPermission(PERMISSIONS.TENANT_MANAGE) && (
                  <Link
                    to="/company-settings"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <Building2 className="h-4 w-4 text-slate-400" />
                    Company Settings
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenChangePassword();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <KeyRound className="h-4 w-4 text-slate-400" />
                  Change Password
                </button>
              </div>

              <div className="border-t border-hairline pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate('/login', { replace: true, state: null });
                    logout();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </div>
            </div>
          </>
        )}
        </div>
      </div>
        </>
      )}
    </header>
  );
}
