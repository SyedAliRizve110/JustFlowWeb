import {
  Building2,
  CalendarDays,
  ClipboardCheck,
  Clock,
  Contact2,
  Home,
  Settings,
  ShieldCheck,
  UserCircle,
  Users,
} from 'lucide-react';
import { PERMISSIONS } from '@/app/permissions';

export const NAV_GROUPS = [
  {
    label: 'Workspace',
    items: [
      { to: '/', label: 'Home', icon: Home, anyOf: null },
      {
        to: '/attendance',
        label: 'Attendance',
        icon: Clock,
        anyOf: [PERMISSIONS.ATTENDANCE_SELF, PERMISSIONS.ATTENDANCE_MANAGE],
      },
      {
        to: '/leaves',
        label: 'Leaves',
        icon: CalendarDays,
        anyOf: [
          PERMISSIONS.LEAVE_SELF,
          PERMISSIONS.LEAVE_MANAGE,
          PERMISSIONS.HOLIDAY_VIEW,
          PERMISSIONS.HOLIDAY_MANAGE,
        ],
      },
      { to: '/my-profile', label: 'My Profile', icon: UserCircle, anyOf: null },
    ],
  },
  {
    label: 'Team & People',
    items: [
      {
        to: '/my-team',
        label: 'My Team',
        icon: Users,
        anyOf: [PERMISSIONS.TEAM_MANAGE, PERMISSIONS.ATTENDANCE_MANAGE, PERMISSIONS.LEAVE_MANAGE],
      },
      {
        to: '/directory',
        label: 'Directory',
        icon: Contact2,
        anyOf: [PERMISSIONS.EMPLOYEE_DIRECTORY, PERMISSIONS.EMPLOYEE_MANAGE],
      },
    ],
  },
  {
    label: 'Administration',
    items: [
      {
        to: '/organization',
        label: 'Organization',
        icon: Building2,
        anyOf: [PERMISSIONS.ORGANIZATION_VIEW, PERMISSIONS.ORGANIZATION_MANAGE],
      },
      {
        to: '/leave-admin',
        label: 'Leave Admin',
        icon: ClipboardCheck,
        anyOf: [PERMISSIONS.LEAVE_MANAGE, PERMISSIONS.HOLIDAY_MANAGE],
      },
      {
        to: '/roles-access',
        label: 'Roles & Access',
        icon: ShieldCheck,
        anyOf: [PERMISSIONS.ROLE_MANAGE, PERMISSIONS.USER_MANAGE],
      },
      {
        to: '/company-settings',
        label: 'Company Settings',
        icon: Settings,
        anyOf: [PERMISSIONS.TENANT_MANAGE],
      },
    ],
  },
];

export function filterNavGroups(hasAnyPermission) {
  return NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(
      (item) => !item.anyOf || hasAnyPermission(item.anyOf)
    ),
  })).filter((group) => group.items.length > 0);
}
