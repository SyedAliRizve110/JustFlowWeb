import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { CalendarDays, Clock, Home, Menu, X } from 'lucide-react';
import { filterNavGroups } from '@/app/navigation';
import { PERMISSIONS } from '@/app/permissions';
import { useAuth } from '@/shared/auth/AuthContext';

export function MobileBottomNav() {
  const { hasAnyPermission } = useAuth();
  const [moreOpen, setMoreOpen] = useState(false);

  const primaryTabs = [
    { to: '/', label: 'Home', icon: Home, show: true },
    {
      to: '/attendance',
      label: 'Attendance',
      icon: Clock,
      show: hasAnyPermission([PERMISSIONS.ATTENDANCE_SELF, PERMISSIONS.ATTENDANCE_MANAGE]),
    },
    {
      to: '/leaves',
      label: 'Leaves',
      icon: CalendarDays,
      show: hasAnyPermission([
        PERMISSIONS.LEAVE_SELF,
        PERMISSIONS.LEAVE_MANAGE,
        PERMISSIONS.HOLIDAY_VIEW,
        PERMISSIONS.HOLIDAY_MANAGE,
      ]),
    },
  ].filter((t) => t.show);

  const groups = filterNavGroups(hasAnyPermission);

  return (
    <>
      <nav
        aria-label="Mobile Navigation"
        className="fixed inset-x-3 bottom-[max(0.875rem,env(safe-area-inset-bottom))] z-30 mx-auto flex h-16 max-w-md items-center justify-around rounded-full border border-white/70 bg-white/85 px-2 shadow-[0_10px_30px_rgba(15,23,42,0.14)] ring-1 ring-slate-900/5 backdrop-blur-xl md:hidden"
      >
        {primaryTabs.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex h-12 min-w-[68px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-3 text-[11px] font-medium transition-colors ${
                isActive
                  ? 'bg-aqua-500/15 font-semibold text-aqua-700'
                  : 'text-slate-600 hover:bg-slate-100/70'
              }`
            }
          >
            <Icon className="h-[19px] w-[19px]" aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}

        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="flex h-12 min-w-[68px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-3 text-[11px] font-medium text-slate-600 transition-colors hover:bg-slate-100/70"
        >
          <Menu className="h-[19px] w-[19px]" aria-hidden="true" />
          <span>More</span>
        </button>
      </nav>

      <Dialog.Root open={moreOpen} onOpenChange={setMoreOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-slate-900/40 md:hidden" />
          <Dialog.Content className="fixed inset-x-0 bottom-0 z-50 max-h-[80dvh] overflow-y-auto rounded-t-2xl border-t border-hairline bg-surface p-5 shadow-xl focus:outline-none md:hidden">
            <div className="mb-4 flex items-center justify-between">
              <Dialog.Title className="text-base font-semibold text-slate-900">
                All Modules
              </Dialog.Title>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close navigation menu"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </Dialog.Close>
            </div>

            <div className="space-y-4">
              {groups.map((group) => (
                <div key={group.label}>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {group.label}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {group.items.map(({ to, label, icon: Icon }) => (
                      <NavLink
                        key={to}
                        to={to}
                        end={to === '/'}
                        onClick={() => setMoreOpen(false)}
                        className={({ isActive }) =>
                          `flex min-h-[44px] items-center gap-2.5 rounded-lg border px-3 py-2 text-xs font-medium ${
                            isActive
                              ? 'border-aqua-200 bg-aqua-50 text-aqua-700'
                              : 'border-hairline bg-white text-slate-700'
                          }`
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{label}</span>
                      </NavLink>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
