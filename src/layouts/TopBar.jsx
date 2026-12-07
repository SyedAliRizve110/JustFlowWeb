import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Clock, KeyRound, LogOut, UserCircle } from 'lucide-react';
import { useTodayAttendance } from '@/features/attendance/hooks/useTodayAttendance';
import { useAuth } from '@/shared/auth/AuthContext';
import { useClockTimer } from '@/shared/hooks/useClockTimer';
import { AttendanceSessionStatus } from '@/shared/lib/enums';
import { StatusBadge } from '@/shared/ui';

export function TopBar({ onOpenChangePassword }) {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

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
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-hairline bg-surface/95 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-aqua-600 text-xs font-bold text-white md:hidden">
          JF
        </div>
        <span className="text-sm font-semibold text-slate-900 md:hidden">JustFlow</span>
        <span className="hidden text-xs font-medium text-slate-500 md:inline">
          HRMS & People Workspace
        </span>
      </div>

      <div className="flex items-center gap-3">
        {isClockedIn && (
          <Link
            to="/"
            className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-[#ECFDF5] px-2.5 py-1 text-xs font-medium text-[#047857] sm:inline-flex"
          >
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="tabular-nums">{shiftElapsed}</span>
          </Link>
        )}

        <div className="relative">
          <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="flex min-h-[40px] items-center gap-2.5 rounded-lg px-2 py-1 text-left hover:bg-slate-100"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-aqua-50 text-xs font-semibold text-aqua-700">
            {initials}
          </span>
          <div className="hidden sm:block">
            <p className="max-w-[160px] truncate text-xs font-semibold text-slate-900">
              {user?.fullName}
            </p>
            <p className="max-w-[160px] truncate text-[11px] text-slate-500">{user?.email}</p>
          </div>
          <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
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
    </header>
  );
}
