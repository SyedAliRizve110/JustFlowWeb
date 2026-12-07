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
      show: hasAnyPermission([PERMISSIONS.ATTENDENCE_CLOCK_IN, PERMISSIONS.ATTENDENCE_LIST]),
    },
    {
      to: '/leaves',
      label: 'Leaves',
      icon: CalendarDays,
      show: hasAnyPermission([
        PERMISSIONS.LEAVE_REQUEST_GET,
        PERMISSIONS.LEAVE_REQUEST_APPLY,
        PERMISSIONS.LEAVE_BALANCE_GET,
        PERMISSIONS.HOLIDAY_LIST,
      ]),
    },
  ].filter((t) => t.show);

  const groups = filterNavGroups(hasAnyPermission);

  return (
    <>
      <nav
        aria-label="Mobile Navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-hairline bg-surface/95 px-2 py-1 backdrop-blur md:hidden"
      >
        {primaryTabs.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex min-h-[44px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-lg px-2 text-[11px] font-medium ${
                isActive ? 'text-aqua-600' : 'text-slate-500'
              }`
            }
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}

        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="flex min-h-[44px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-lg px-2 text-[11px] font-medium text-slate-500"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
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
