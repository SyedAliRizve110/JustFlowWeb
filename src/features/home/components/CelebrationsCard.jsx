import { useQuery } from '@tanstack/react-query';
import { getCelebrationsApi } from '@/features/employees/api/employees.api';
import { formatUtcIsoDate } from '@/shared/lib/dateUtils';
import { queryKeys } from '@/shared/lib/queryKeys';
import { Card, CardContent, CardHeader, SkeletonLine, StatusBadge } from '@/shared/ui';

function ColorfulCakeIcon() {
  return (
    <svg viewBox="0 0 36 36" className="h-7 w-7 shrink-0" aria-hidden="true">
      <circle cx="18" cy="18" r="17" fill="#FFF1F2" />
      <rect x="16.5" y="7" width="3" height="6" rx="1" fill="#38BDF8" />
      <path d="M18 3.5c1.2 1.4 1.5 2.5 0 3.5-1.5-1-1.2-2.1 0-3.5z" fill="#F59E0B" />
      <rect x="9" y="13" width="18" height="5" rx="2.5" fill="#FB7185" />
      <rect x="8" y="18" width="20" height="9" rx="2" fill="#FDBA74" />
      <rect x="8" y="21.5" width="20" height="2" fill="#FFFBEB" />
      <circle cx="12" cy="15.5" r="1" fill="#FEF08A" />
      <circle cx="18" cy="15.5" r="1" fill="#A7F3D0" />
      <circle cx="24" cy="15.5" r="1" fill="#BAE6FD" />
    </svg>
  );
}

function ColorfulTrophyIcon() {
  return (
    <svg viewBox="0 0 36 36" className="h-7 w-7 shrink-0" aria-hidden="true">
      <circle cx="18" cy="18" r="17" fill="#FEF3C7" />
      <path d="M12 10h12v6a6 6 0 0 1-12 0v-6z" fill="#F59E0B" />
      <path d="M12 12H9.5a2.5 2.5 0 0 0 0 5H12M24 12h2.5a2.5 2.5 0 0 1 0 5H24" fill="none" stroke="#D97706" strokeWidth="1.8" />
      <rect x="16.5" y="21.5" width="3" height="4" fill="#D97706" />
      <rect x="13" y="25" width="10" height="2.5" rx="1" fill="#B45309" />
      <circle cx="27" cy="9" r="1.3" fill="#EC4899" />
      <circle cx="9" cy="9" r="1.2" fill="#06B6D4" />
    </svg>
  );
}

export function CelebrationsCard({ days = 30 }) {
  const { data = [], isLoading } = useQuery({
    queryKey: queryKeys.employees.celebrations(days),
    queryFn: () => getCelebrationsApi(days),
    staleTime: 5 * 60_000,
  });

  return (
    <Card>
      <CardHeader
        title="Celebrations"
        action={<span className="text-[11px] font-medium text-slate-400">Next {days}d</span>}
      />
      <CardContent className="pt-3">
        {isLoading ? (
          <div className="space-y-2">
            <SkeletonLine className="h-3.5 w-3/4" />
            <SkeletonLine className="h-3.5 w-1/2" />
          </div>
        ) : data.length === 0 ? (
          <p className="text-xs text-slate-400">No upcoming birthdays or anniversaries.</p>
        ) : (
          <ul className="divide-y divide-hairline">
            {data.slice(0, 5).map((item, idx) => {
              const isAnniversary = item.eventType === 'WorkAnniversary';
              return (
                <li
                  key={`${item.employeeId}-${item.eventType}-${idx}`}
                  className="flex items-center justify-between gap-2 py-2 text-xs first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {isAnniversary ? <ColorfulTrophyIcon /> : <ColorfulCakeIcon />}
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900">{item.fullName}</p>
                      <p className="truncate text-[11px] text-slate-400">
                        {isAnniversary
                          ? `${item.yearsOfService} yr${item.yearsOfService === 1 ? '' : 's'} anniversary`
                          : 'Birthday'}
                      </p>
                    </div>
                  </div>
                  <StatusBadge variant={isAnniversary ? 'success' : 'info'}>
                    {formatUtcIsoDate(item.eventDate)}
                  </StatusBadge>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
