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
        anyOf: [PERMISSIONS.ATTENDENCE_CLOCK_IN, PERMISSIONS.ATTENDENCE_LIST],
      },
      {
        to: '/leaves',
        label: 'Leaves',
        icon: CalendarDays,
        anyOf: [
          PERMISSIONS.LEAVE_REQUEST_GET,
          PERMISSIONS.LEAVE_REQUEST_APPLY,
          PERMISSIONS.LEAVE_BALANCE_GET,
          PERMISSIONS.HOLIDAY_LIST,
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
        anyOf: [PERMISSIONS.LEAVE_REQUEST_MANAGER, PERMISSIONS.ATTENDENCE_ACTIVE],
      },
      {
        to: '/directory',
        label: 'Directory',
        icon: Contact2,
        anyOf: [PERMISSIONS.EMPLOYEE_LIST],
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
        anyOf: [
          PERMISSIONS.BRANCH_LIST,
          PERMISSIONS.DEPARTMENT_LIST,
          PERMISSIONS.DEPARTMENT_GET,
          PERMISSIONS.DESIGNATION_LIST,
        ],
      },
      {
        to: '/leave-admin',
        label: 'Leave Admin',
        icon: ClipboardCheck,
        anyOf: [
          PERMISSIONS.LEAVE_TYPE_MANAGE,
          PERMISSIONS.LEAVE_BALANCE_INITIALIZE,
          PERMISSIONS.LEAVE_REQUEST_LIST,
          PERMISSIONS.HOLIDAY_CREATE,
        ],
      },
      {
        to: '/roles-access',
        label: 'Roles & Access',
        icon: ShieldCheck,
        anyOf: [PERMISSIONS.ROLE_LIST, PERMISSIONS.PERMISSION_LIST, PERMISSIONS.USER_LIST],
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
