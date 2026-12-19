import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarPlus } from 'lucide-react';
import { PERMISSIONS } from '@/app/permissions';
import { getAttendanceListApi } from '@/features/attendance/api/attendance.api';
import { AttendanceStatsCard } from '@/features/attendance/components/AttendanceStatsCard';
import { AttendanceSummaryBar } from '@/features/attendance/components/AttendanceSummaryBar';
import { AttendanceTimingsCard } from '@/features/attendance/components/AttendanceTimingsCard';
import { AttendanceVisualLogs } from '@/features/attendance/components/AttendanceVisualLogs';
import { DailyWorkTargetCard } from '@/features/attendance/components/DailyWorkTargetCard';
import { RegularizeAttendanceModal } from '@/features/attendance/components/RegularizeAttendanceModal';
import { useTodayAttendance } from '@/features/attendance/hooks/useTodayAttendance';
import { isRealAttendanceRow } from '@/features/attendance/lib/attendanceUtils';
import { getEmployeeDetailsApi } from '@/features/employees/api/employees.api';
import { TodayAttendanceWidget } from '@/features/home/components/TodayAttendanceWidget';
import { getHolidayListApi } from '@/features/leaves/api/holidays.api';
import { getLeaveRequestHistoryApi } from '@/features/leaves/api/leaves.api';
import { useAuth } from '@/shared/auth/AuthContext';
import { queryKeys } from '@/shared/lib/queryKeys';
import { Button, PageHeader } from '@/shared/ui';

const RANGE_PAGE_SIZE = 150;
const ALL_PAGE_SIZE = 60;

export function AttendancePage() {
  const { user, hasAnyPermission } = useAuth();
  const employeeId = user?.employeeId;

  const [rangeKey, setRangeKey] = useState('30d');
  const [dateFilter, setDateFilter] = useState('');
  const [pageNumber, setPageNumber] = useState(1);
  const [summaryPeriod, setSummaryPeriod] = useState(() => ({
    year: dayjs().year(),
    month: dayjs().month() + 1,
  }));
  const [regModal, setRegModal] = useState({ open: false, date: '', session: null });

  const { data: todaySessions = [] } = useTodayAttendance(employeeId);

  const { data: employeeDetails } = useQuery({
    queryKey: queryKeys.employees.detail(employeeId),
    queryFn: () => getEmployeeDetailsApi(employeeId),
    enabled: Boolean(employeeId),
    staleTime: 5 * 60_000,
  });

  const employeeStartDate = useMemo(() => {
    const raw = employeeDetails?.dateOfJoining || employeeDetails?.dateCreated;
    return raw ? String(raw).slice(0, 10) : null;
  }, [employeeDetails]);

  const canList = hasAnyPermission([PERMISSIONS.ATTENDANCE_SELF, PERMISSIONS.ATTENDANCE_MANAGE]);
  const canReadLeaves = hasAnyPermission([PERMISSIONS.LEAVE_SELF, PERMISSIONS.LEAVE_MANAGE]);
  const canReadHolidays = hasAnyPermission([PERMISSIONS.HOLIDAY_VIEW, PERMISSIONS.HOLIDAY_MANAGE]);

  const pageSize = rangeKey === 'all' && !dateFilter ? ALL_PAGE_SIZE : RANGE_PAGE_SIZE;

  const queryParams = useMemo(() => {
    if (dateFilter) {
      return {
        employeeId,
        date: dateFilter,
        fromDate: null,
        toDate: null,
        pageNumber,
        pageSize,
      };
    }

    if (rangeKey === 'all') {
      return {
        employeeId,
        date: null,
        fromDate: null,
        toDate: null,
        pageNumber,
        pageSize,
      };
    }

    const fromDate =
      rangeKey === 'month'
        ? dayjs().startOf('month').format('YYYY-MM-DD')
        : dayjs().subtract(29, 'day').format('YYYY-MM-DD');
    const toDate = dayjs().format('YYYY-MM-DD');

    return {
      employeeId,
      date: null,
      fromDate,
      toDate,
      pageNumber,
      pageSize,
    };
  }, [employeeId, dateFilter, rangeKey, pageNumber, pageSize]);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: queryKeys.attendance.list(queryParams),
    queryFn: () => getAttendanceListApi(queryParams),
    enabled: Boolean(employeeId) && canList,
  });

  const activeYears = useMemo(() => {
    const startYear = dayjs(queryParams.fromDate || queryParams.date || undefined).year();
    const endYear = dayjs(queryParams.toDate || queryParams.date || undefined).year();
    return startYear === endYear ? [endYear] : [startYear, endYear];
  }, [queryParams.fromDate, queryParams.toDate, queryParams.date]);

  const { data: leaves = [] } = useQuery({
    queryKey: [...queryKeys.leaves.requestsRoot, 'calendar-overlay', employeeId, activeYears],
    queryFn: async () => {
      const results = await Promise.all(
        activeYears.map((yr) => getLeaveRequestHistoryApi(employeeId, yr))
      );
      const seen = new Set();
      return results.flat().filter((item) => {
        if (!item?.id || seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
      });
    },
    enabled: Boolean(employeeId) && canList && canReadLeaves,
    staleTime: 60_000,
  });

  const { data: holidays = [] } = useQuery({
    queryKey: [...queryKeys.holidays.all, 'calendar-overlay', activeYears],
    queryFn: async () => {
      const results = await Promise.all(
        activeYears.map((yr) => getHolidayListApi({ year: yr, pageSize: 100 }))
      );
      const seen = new Set();
      return results
        .flatMap((res) => (Array.isArray(res) ? res : res?.collection || []))
        .filter((item) => {
          const key = item?.id || `${item?.date}-${item?.name}`;
          if (!key || seen.has(key)) return false;
          seen.add(key);
          return true;
        });
    },
    enabled: canList && canReadHolidays,
    staleTime: 5 * 60_000,
  });

  const rows = data?.collection || [];
  const realRows = useMemo(() => rows.filter(isRealAttendanceRow), [rows]);
  const totalRecords = data?.totalRecords ?? rows.length;
  const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));

  const rangeLabel = dateFilter
    ? dateFilter
    : rangeKey === 'month'
      ? 'This Month'
      : rangeKey === 'all'
        ? 'All Time'
        : 'Last 30 Days';

  const openRegularizeModal = ({ date = '', session = null } = {}) => {
    setRegModal({ open: true, date, session });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Attendance"
        subtitle="Daily shift timings, attendance stats, location logs, and regularization."
        actions={
          canList && (
            <Button variant="secondary" onClick={() => openRegularizeModal()}>
              <CalendarPlus className="mr-1.5 h-4 w-4" />
              Request Regularization
            </Button>
          )
        }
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
        <AttendanceStatsCard rows={realRows} rangeLabel={rangeLabel} />
        <AttendanceTimingsCard todaySessions={todaySessions} />
        <TodayAttendanceWidget />
      </div>

      {canList && <DailyWorkTargetCard rows={realRows} todaySessions={todaySessions} />}

      {canList && (
        <>
          <AttendanceVisualLogs
            rows={rows}
            leaves={leaves}
            holidays={holidays}
            employeeStartDate={employeeStartDate}
            fromDate={queryParams.fromDate}
            toDate={queryParams.toDate}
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
            onRegularize={openRegularizeModal}
          />

          {totalPages > 1 && (
            <div className="flex items-center justify-between rounded-xl border border-hairline bg-white px-4 py-2.5 text-xs text-slate-600">
              <span>
                Page {pageNumber} of {totalPages} ({totalRecords} entries)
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

      <RegularizeAttendanceModal
        open={regModal.open}
        onOpenChange={(open) => setRegModal((prev) => ({ ...prev, open }))}
        employeeId={employeeId}
        employeeStartDate={employeeStartDate}
        initialDate={regModal.date}
        targetSession={regModal.session}
      />
    </div>
  );
}
