import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PERMISSIONS } from '@/app/permissions';
import {
  applyLeaveRequestApi,
  calculateLeaveDaysApi,
  cancelLeaveRequestApi,
  getActiveLeaveTypesApi,
  getLeaveRequestHistoryApi,
  getUpcomingLeaveRequestsApi,
} from '@/features/leaves/api/leaves.api';
import { useAuth } from '@/shared/auth/AuthContext';
import { canAccessEmployeeResource } from '@/shared/auth/ownership';
import { queryKeys } from '@/shared/lib/queryKeys';

export function useActiveLeaveTypes() {
  const { hasPermission } = useAuth();
  return useQuery({
    queryKey: queryKeys.leaves.activeTypes,
    queryFn: getActiveLeaveTypesApi,
    enabled: hasPermission(PERMISSIONS.LEAVE_TYPE_GET),
  });
}

export function useCalculateLeaveDays({ employeeId, startDate, endDate, isHalfDay }) {
  const { hasPermission } = useAuth();
  const isSameYear = Boolean(startDate && endDate && startDate.slice(0, 4) === endDate.slice(0, 4));
  const isValidRange = Boolean(employeeId && startDate && endDate && startDate <= endDate && isSameYear);

  return useQuery({
    queryKey: queryKeys.leaves.calculateDays({ employeeId, startDate, endDate, isHalfDay }),
    queryFn: () => calculateLeaveDaysApi({ employeeId, startDate, endDate, isHalfDay }),
    enabled: isValidRange && hasPermission(PERMISSIONS.LEAVE_REQUEST_APPLY),
  });
}

export function useUpcomingLeaves(employeeId) {
  const { user, hasPermission } = useAuth();
  const canRead = canAccessEmployeeResource({
    targetEmployeeId: employeeId,
    currentEmployeeId: user?.employeeId,
    actionPermission: PERMISSIONS.LEAVE_REQUEST_GET,
    manageAnyPermission: PERMISSIONS.LEAVE_REQUEST_MANAGE_ANY,
    hasPermission,
  });

  return useQuery({
    queryKey: queryKeys.leaves.upcoming(employeeId),
    queryFn: () => getUpcomingLeaveRequestsApi(employeeId),
    enabled: Boolean(employeeId) && canRead,
  });
}

export function useLeaveHistory(employeeId, year = new Date().getFullYear()) {
  const { user, hasPermission } = useAuth();
  const canRead = canAccessEmployeeResource({
    targetEmployeeId: employeeId,
    currentEmployeeId: user?.employeeId,
    actionPermission: PERMISSIONS.LEAVE_REQUEST_HISTORY,
    manageAnyPermission: PERMISSIONS.LEAVE_REQUEST_MANAGE_ANY,
    hasPermission,
  });

  return useQuery({
    queryKey: queryKeys.leaves.history(employeeId, year),
    queryFn: () => getLeaveRequestHistoryApi(employeeId, year),
    enabled: Boolean(employeeId) && canRead,
  });
}

export function useLeaveActions() {
  const queryClient = useQueryClient();

  const applyMutation = useMutation({
    mutationFn: applyLeaveRequestApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.leaves.requestsRoot });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: cancelLeaveRequestApi,
    onSuccess: () => {
      // Cancel of Approved leave refunds balance.Used — invalidate both requests & balances
      queryClient.invalidateQueries({ queryKey: queryKeys.leaves.requestsRoot });
      queryClient.invalidateQueries({ queryKey: queryKeys.leaves.balancesRoot });
    },
  });

  return {
    applyLeave: applyMutation.mutateAsync,
    isApplying: applyMutation.isPending,
    cancelLeave: cancelMutation.mutateAsync,
    isCancelling: cancelMutation.isPending,
  };
}
