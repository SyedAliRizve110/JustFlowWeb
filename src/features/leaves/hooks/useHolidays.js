import { useQuery } from '@tanstack/react-query';
import { PERMISSIONS } from '@/app/permissions';
import { getHolidayListApi } from '@/features/leaves/api/holidays.api';
import { useAuth } from '@/shared/auth/AuthContext';
import { queryKeys } from '@/shared/lib/queryKeys';

export function useHolidays(params = {}) {
  const { hasAnyPermission } = useAuth();
  const canView = hasAnyPermission([
    PERMISSIONS.HOLIDAY_VIEW,
    PERMISSIONS.HOLIDAY_MANAGE,
  ]);

  return useQuery({
    queryKey: queryKeys.holidays.list(params),
    queryFn: () => getHolidayListApi(params),
    enabled: canView,
  });
}
