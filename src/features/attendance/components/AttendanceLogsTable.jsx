import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PERMISSIONS } from '@/app/permissions';
import { getAttendanceListApi } from '@/features/attendance/api/attendance.api';
import { isRealAttendanceRow } from '@/features/attendance/lib/attendanceUtils';
import { useAuth } from '@/shared/auth/AuthContext';
import { formatAttendanceTime, toISODate } from '@/shared/lib/dateUtils';
import {
  AttendanceSessionStatus,
  RegularizationRequestStatus,
} from '@/shared/lib/enums';
import { queryKeys } from '@/shared/lib/queryKeys';
import { Button, Card, CardContent, CardHeader, DataTable, StatusBadge } from '@/shared/ui';

function renderAttendanceStatus(row, today) {
  if (row.regularizationStatus === RegularizationRequestStatus.Pending) {
    return <StatusBadge variant="warning">Reg. Pending</StatusBadge>;
  }
  if (!isRealAttendanceRow(row) && row.regularizationStatus === RegularizationRequestStatus.Rejected) {
    return <StatusBadge variant="danger">Reg. Rejected</StatusBadge>;
  }
  if (row.isRegularized) {
    return <StatusBadge variant="info">Regularized</StatusBadge>;
  }
  if (row.isAutoClockedOut) {
    return <StatusBadge variant="warning">Auto Closed</StatusBadge>;
  }
  if (row.status === AttendanceSessionStatus.InActive) {
    return <StatusBadge variant="info">Completed</StatusBadge>;
  }
  if (String(row.date).slice(0, 10) < today) {
    return <StatusBadge variant="warning">Missed Clock-Out</StatusBadge>;
  }
  return <StatusBadge variant="success">Active</StatusBadge>;
}

function renderClockOutText(row) {
  const isReal = isRealAttendanceRow(row);
  if (isReal && (row.status === AttendanceSessionStatus.Active || (row.isAutoClockedOut && !row.isRegularized))) {
    return '—';
  }
  return formatAttendanceTime(row.date, row.clockOutTime);
}

export function AttendanceLogsTable({ employeeId }) {
  const { hasAnyPermission } = useAuth();
  const [dateFilter, setDateFilter] = useState('');
  const [pageNumber, setPageNumber] = useState(1);
  const pageSize = 15;
  const today = toISODate();

  const canList = hasAnyPermission([PERMISSIONS.ATTENDANCE_SELF, PERMISSIONS.ATTENDANCE_MANAGE]);
  const queryParams = { employeeId, date: dateFilter || null };

  const { data, isLoading, isError, error } = useQuery({
    queryKey: queryKeys.attendance.list(queryParams),
    queryFn: () => getAttendanceListApi(queryParams),
    enabled: Boolean(employeeId) && canList,
  });

  const columns = useMemo(
    () => [
      {
        accessorKey: 'date',
        header: 'Date',
        cell: ({ row }) => (
          <span className="tabular-nums font-medium text-slate-900">
            {String(row.original.date).slice(0, 10)}
          </span>
        ),
      },
      {
        accessorKey: 'clockInTime',
        header: 'Clock In',
        cell: ({ row }) => (
          <span className="tabular-nums">
            {formatAttendanceTime(row.original.date, row.original.clockInTime)}
            {!isRealAttendanceRow(row.original) ? ' (Req)' : ''}
          </span>
        ),
      },
      {
        accessorKey: 'clockOutTime',
        header: 'Clock Out',
        cell: ({ row }) => {
          const text = renderClockOutText(row.original);
          return text === '—' ? (
            <span className="text-slate-400">—</span>
          ) : (
            <span className="tabular-nums">{text}</span>
          );
        },
      },
      {
        accessorKey: 'workedHours',
        header: 'Hours',
        cell: ({ row }) => (
          <span className="tabular-nums font-medium text-slate-800">
            {isRealAttendanceRow(row.original) &&
            row.original.status === AttendanceSessionStatus.InActive
              ? `${row.original.workedHours} hrs`
              : '—'}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => renderAttendanceStatus(row.original, today),
      },
    ],
    [today]
  );

  if (!canList) return null;

  return (
    <Card>
      <CardHeader
        title="Attendance History"
        subtitle="Times shown in your local timezone"
        action={
          <div className="flex items-center gap-2">
            <input
              type="date"
              aria-label="Filter by date"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPageNumber(1);
              }}
              className="rounded-lg border border-hairline bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-aqua-600 focus:outline-none"
            />
            {dateFilter && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setDateFilter('');
                  setPageNumber(1);
                }}
              >
                Clear
              </Button>
            )}
          </div>
        }
      />
      <CardContent className="p-0">
        {isError ? (
          <div className="p-4 text-xs text-rose-700">
            {error?.message || 'Unable to load attendance logs.'}
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={data?.collection || []}
            mode="client"
            isLoading={isLoading}
            pageNumber={pageNumber}
            pageSize={pageSize}
            onPageChange={setPageNumber}
            emptyTitle="No attendance records"
            emptyDescription="Your clock-in and clock-out sessions will appear here."
            renderMobileCard={(row) => (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="tabular-nums text-sm font-semibold text-slate-900">
                    {String(row.date).slice(0, 10)}
                  </span>
                  {renderAttendanceStatus(row, today)}
                </div>
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span className="tabular-nums">
                    In: {formatAttendanceTime(row.date, row.clockInTime)}
                  </span>
                  <span className="tabular-nums">Out: {renderClockOutText(row)}</span>
                  <span className="tabular-nums font-semibold text-slate-900">
                    {isRealAttendanceRow(row) && row.status === AttendanceSessionStatus.InActive
                      ? `${row.workedHours}h`
                      : '—'}
                  </span>
                </div>
              </div>
            )}
          />
        )}
      </CardContent>
    </Card>
  );
}
