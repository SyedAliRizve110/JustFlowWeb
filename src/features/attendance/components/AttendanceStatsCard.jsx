import { Clock, TrendingUp } from 'lucide-react';
import { isRealAttendanceRow } from '@/features/attendance/lib/attendanceUtils';
import { AttendanceSessionStatus } from '@/shared/lib/enums';
import { Card, CardContent } from '@/shared/ui';

export function AttendanceStatsCard({ rows = [], rangeLabel = 'Last 30 Days' }) {
  const daysMap = new Map();
  rows.filter(isRealAttendanceRow).forEach((r) => {
    const key = String(r.date).slice(0, 10);
    const prev = daysMap.get(key) || 0;
    const hrs =
      r.status === AttendanceSessionStatus.InActive ? Number(r.workedHours || 0) : 0;
    daysMap.set(key, prev + hrs);
  });

  const presentDays = daysMap.size;
  const dayTotals = Array.from(daysMap.values());
  const totalHours = dayTotals.reduce((sum, h) => sum + h, 0);
  const daysWithHours = dayTotals.filter((h) => h > 0).length;
  const avgHours = daysWithHours > 0 ? (totalHours / daysWithHours).toFixed(1) : '0.0';

  return (
    <Card className="h-full">
      <CardContent className="flex h-full flex-col justify-between p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">Attendance Stats</h2>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            {rangeLabel}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-hairline bg-slate-50/70 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
              <Clock className="h-3.5 w-3.5 text-aqua-600" />
              <span>AVG / DAY</span>
            </div>
            <p className="tabular-nums mt-1.5 text-lg font-bold text-slate-900">{avgHours}h</p>
          </div>

          <div className="rounded-xl border border-hairline bg-slate-50/70 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
              <TrendingUp className="h-3.5 w-3.5 text-tealAccent-600" />
              <span>PRESENT</span>
            </div>
            <p className="tabular-nums mt-1.5 text-lg font-bold text-slate-900">{presentDays}d</p>
          </div>

          <div className="rounded-xl border border-hairline bg-slate-50/70 p-3">
            <span className="text-[11px] font-medium text-slate-500">TOTAL HRS</span>
            <p className="tabular-nums mt-1.5 text-lg font-bold text-aqua-700">
              {totalHours.toFixed(1)}h
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
