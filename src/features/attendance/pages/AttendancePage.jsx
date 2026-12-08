import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PERMISSIONS } from '@/app/permissions';
import { getAttendanceListApi } from '@/features/attendance/api/attendance.api';
import { AttendanceStatsCard } from '@/features/attendance/components/AttendanceStatsCard';
import { AttendanceSummaryBar } from '@/features/attendance/components/AttendanceSummaryBar';
import { AttendanceTimingsCard } from '@/features/attendance/components/AttendanceTimingsCard';
import { AttendanceVisualLogs } from '@/features/attendance/components/AttendanceVisualLogs';
import { DailyWorkTargetCard } from '@/features/attendance/components/DailyWorkTargetCard';
import { useTodayAttendance } from '@/features/attendance/hooks/useTodayAttendance';
import { TodayAttendanceWidget } from '@/features/home/components/TodayAttendanceWidget';
import { useAuth } from '@/shared/auth/AuthContext';
import { queryKeys } from '@/shared/lib/queryKeys';
import { Button, PageHeader } from '@/shared/ui';

const PAGE_SIZE = 60;

export function AttendancePage() {
  const { user, hasPermission } = useAuth();
  const employeeId = user?.employeeId;

  const [rangeKey, setRangeKey] = useState('30d');
  const [dateFilter, setDateFilter] = useState('');
  const [pageNumber, setPageNumber] = useState(1);
  const [summaryPeriod, setSummaryPeriod] = useState(() => ({
    year: dayjs().year(),
    month: dayjs().month() + 1,
  }));

  const { data: todaySessions = [] } = useTodayAttendance(employeeId);
  const canList = hasPermission(PERMISSIONS.ATTENDENCE_LIST);

  const queryParams = useMemo(() => {
    if (dateFilter) {
      return {
        employeeId,
        date: dateFilter,
        fromDate: null,
        toDate: null,
        pageNumber,
        pageSize: PAGE_SIZE,
      };
    }

    if (rangeKey === 'all') {
      return {
        employeeId,
        date: null,
        fromDate: null,
        toDate: null,
        pageNumber,
        pageSize: PAGE_SIZE,
      };
    }

    const fromDate =
      rangeKey === 'month'
        ? dayjs().startOf('month').format('YYYY-MM-DD')
        : dayjs().subtract(30, 'day').format('YYYY-MM-DD');
    const toDate = dayjs().format('YYYY-MM-DD');

    return {
      employeeId,
      date: null,
      fromDate,
      toDate,
      pageNumber,
      pageSize: PAGE_SIZE,
    };
  }, [employeeId, dateFilter, rangeKey, pageNumber]);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: queryKeys.attendance.list(queryParams),
    queryFn: () => getAttendanceListApi(queryParams),
    enabled: Boolean(employeeId) && canList,
  });

  const rows = data?.collection || [];
  const totalRecords = data?.totalRecords ?? rows.length;
  const totalPages = Math.max(1, Math.ceil(totalRecords / PAGE_SIZE));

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

      {canList && (
        <AttendanceSummaryBar
          employeeId={employeeId}
          year={summaryPeriod.year}
          month={summaryPeriod.month}
          onMonthChange={(year, month) => setSummaryPeriod({ year, month })}
        />
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <AttendanceStatsCard rows={rows} rangeLabel={rangeLabel} />
        <AttendanceTimingsCard todaySessions={todaySessions} />
        <TodayAttendanceWidget />
      </div>

      {canList && <DailyWorkTargetCard rows={rows} todaySessions={todaySessions} />}

      {canList && (
        <>
          <AttendanceVisualLogs
            rows={rows}
            isLoading={isLoading}
            isError={isError}
            error={error}
            rangeKey={rangeKey}
            onRangeChange={(key) => {
              setDateFilter('');
              setPageNumber(1);
              setRangeKey(key);
            }}
            dateFilter={dateFilter}
            onDateFilterChange={(val) => {
              setPageNumber(1);
              setDateFilter(val);
            }}
          />

          {totalPages > 1 && (
            <div className="flex items-center justify-between rounded-xl border border-hairline bg-white px-4 py-2.5 text-xs text-slate-600">
              <span>
                Page {pageNumber} of {totalPages} ({totalRecords} sessions)
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={pageNumber <= 1}
                  onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={pageNumber >= totalPages}
                  onClick={() => setPageNumber((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
