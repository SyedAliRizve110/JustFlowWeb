import { useInfiniteQuery } from '@tanstack/react-query';
import { PERMISSIONS } from '@/app/permissions';
import { getFeedApi } from '@/features/media-feed/api/media.api';
import { useAuth } from '@/shared/auth/AuthContext';
import { queryKeys } from '@/shared/lib/queryKeys';

export function useMediaFeed(pageSize = 10) {
  const { hasPermission } = useAuth();
  const canView = hasPermission(PERMISSIONS.POST_VIEW);

  return useInfiniteQuery({
    queryKey: queryKeys.media.feed(pageSize),
    queryFn: ({ pageParam = 1 }) => getFeedApi({ pageNumber: pageParam, pageSize }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) =>
      lastPage?.hasMore ? allPages.length + 1 : undefined,
    enabled: canView,
  });
}
