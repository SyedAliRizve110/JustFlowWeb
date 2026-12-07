import { useQuery } from '@tanstack/react-query';
import { PERMISSIONS } from '@/app/permissions';
import { getHolidayListApi } from '@/features/leaves/api/holidays.api';
import { useAuth } from '@/shared/auth/AuthContext';
import { queryKeys } from '@/shared/lib/queryKeys';

export function useHolidays(params = {}) {
  const { hasPermission } = useAuth();
  const canView = hasPermission(PERMISSIONS.HOLIDAY_LIST);

  return useQuery({
    queryKey: queryKeys.holidays.list(params),
    queryFn: () => getHolidayListApi(params),
    enabled: canView,
  });
}
