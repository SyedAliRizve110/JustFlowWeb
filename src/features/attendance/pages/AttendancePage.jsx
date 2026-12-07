import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PERMISSIONS } from '@/app/permissions';
import { getAttendanceListApi } from '@/features/attendance/api/attendance.api';
import { AttendanceStatsCard } from '@/features/attendance/components/AttendanceStatsCard';
import { AttendanceTimingsCard } from '@/features/attendance/components/AttendanceTimingsCard';
import { AttendanceVisualLogs } from '@/features/attendance/components/AttendanceVisualLogs';
import { useTodayAttendance } from '@/features/attendance/hooks/useTodayAttendance';
import { TodayAttendanceWidget } from '@/features/home/components/TodayAttendanceWidget';
import { useAuth } from '@/shared/auth/AuthContext';
import { queryKeys } from '@/shared/lib/queryKeys';
import { PageHeader } from '@/shared/ui';

export function AttendancePage() {
  const { user, hasPermission } = useAuth();
  const employeeId = user?.employeeId;

  const [rangeKey, setRangeKey] = useState('30d');
  const [dateFilter, setDateFilter] = useState('');

  const { data: todaySessions = [] } = useTodayAttendance(employeeId);
  const canList = hasPermission(PERMISSIONS.ATTENDENCE_LIST);
  const queryParams = { employeeId, date: dateFilter || null };

  const { data, isLoading, isError, error } = useQuery({
    queryKey: queryKeys.attendance.list(queryParams),
    queryFn: () => getAttendanceListApi(queryParams),
    enabled: Boolean(employeeId) && canList,
  });

  const filteredRows = useMemo(() => {
    const all = data?.collection || [];
    if (dateFilter || rangeKey === 'all') return all;
    const cutoff =
      rangeKey === 'month'
        ? dayjs().startOf('month').format('YYYY-MM-DD')
        : dayjs().subtract(30, 'day').format('YYYY-MM-DD');
    return all.filter((r) => String(r.date).slice(0, 10) >= cutoff);
  }, [data?.collection, dateFilter, rangeKey]);

  const rangeLabel = dateFilter
    ? dateFilter
    : rangeKey === 'month'
      ? 'This Month'
      : rangeKey === 'all'
        ? 'All Time'
        : 'Last 30 Days';

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Attendance"
        subtitle="Daily shift timings, attendance stats, and visual clock logs."
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <AttendanceStatsCard rows={filteredRows} rangeLabel={rangeLabel} />
        <AttendanceTimingsCard todaySessions={todaySessions} />
        <TodayAttendanceWidget />
      </div>

      {canList && (
        <AttendanceVisualLogs
          rows={filteredRows}
          isLoading={isLoading}
          isError={isError}
          error={error}
          rangeKey={rangeKey}
          onRangeChange={(key) => {
            setDateFilter('');
            setRangeKey(key);
          }}
          dateFilter={dateFilter}
          onDateFilterChange={setDateFilter}
        />
      )}
    </div>
  );
}
