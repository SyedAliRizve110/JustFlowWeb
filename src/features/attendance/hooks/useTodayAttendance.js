import { useQuery } from '@tanstack/react-query';
import { PERMISSIONS } from '@/app/permissions';
import { getTodayAttendanceApi } from '@/features/attendance/api/attendance.api';
import { useAuth } from '@/shared/auth/AuthContext';
import { queryKeys } from '@/shared/lib/queryKeys';

export function useTodayAttendance(employeeId) {
  const { hasAnyPermission } = useAuth();
  const canRead = hasAnyPermission([
    PERMISSIONS.ATTENDENCE_CLOCK_IN,
    PERMISSIONS.ATTENDENCE_LIST,
  ]);

  return useQuery({
    queryKey: queryKeys.attendance.today(employeeId),
    queryFn: () => getTodayAttendanceApi(employeeId),
    enabled: Boolean(employeeId) && canRead,
    staleTime: 30 * 1000,
  });
}
