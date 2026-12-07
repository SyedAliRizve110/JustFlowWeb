import { useQuery } from '@tanstack/react-query';
import { PERMISSIONS } from '@/app/permissions';
import { getEmployeeLeaveBalancesApi } from '@/features/leaves/api/leaves.api';
import { useAuth } from '@/shared/auth/AuthContext';
import { canAccessEmployeeResource } from '@/shared/auth/ownership';
import { queryKeys } from '@/shared/lib/queryKeys';

export function useLeaveBalances(employeeId, year = new Date().getFullYear()) {
  const { user, hasPermission } = useAuth();
  const canRead = canAccessEmployeeResource({
    targetEmployeeId: employeeId,
    currentEmployeeId: user?.employeeId,
    actionPermission: PERMISSIONS.LEAVE_BALANCE_GET,
    manageAnyPermission: PERMISSIONS.LEAVE_BALANCE_MANAGE_ANY,
    hasPermission,
  });

  return useQuery({
    queryKey: queryKeys.leaves.employeeBalances(employeeId, year),
    queryFn: () => getEmployeeLeaveBalancesApi(employeeId, year),
    enabled: Boolean(employeeId) && canRead,
  });
}
