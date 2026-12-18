import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import {
  DAILY_TARGET_HOURS,
  getCurrentWeekMonday,
  isRealAttendanceRow,
} from '@/features/attendance/lib/attendanceUtils';
import { AttendanceSessionStatus } from '@/shared/lib/enums';
import { Button, Card, CardContent, CardHeader } from '@/shared/ui';

const TARGET_HOURS = DAILY_TARGET_HOURS;

export function DailyWorkTargetCard({ rows = [], todaySessions = [] }) {
  const [windowMode, setWindowMode] = useState('7d');
  const [activeIdx, setActiveIdx] = useState(null);

  const days = useMemo(() => {
    const hoursMap = new Map();
    const addSession = (r) => {
      if (!isRealAttendanceRow(r)) return;
      const key = String(r.date).slice(0, 10);
      const prev = hoursMap.get(key) || 0;
      const hrs = r.status === AttendanceSessionStatus.InActive ? Number(r.workedHours || 0) : 0;
      hoursMap.set(key, prev + hrs);
    };
    rows.forEach(addSession);
    todaySessions.forEach(addSession);

    const list = [];
    const start =
      windowMode === 'week'
        ? getCurrentWeekMonday()
        : dayjs().subtract(6, 'day');

    for (let i = 0; i < 7; i++) {
      const d = start.add(i, 'day');
      const iso = d.format('YYYY-MM-DD');
      const worked = Math.round((hoursMap.get(iso) || 0) * 10) / 10;
      const remaining = Math.max(0, Math.round((TARGET_HOURS - worked) * 10) / 10);
      list.push({
        iso,
        shortDay: d.format('ddd'),
        dateLabel: d.format('DD MMM'),
        worked,
        remaining,
        totalBar: Math.max(TARGET_HOURS, worked),
      });
    }
    return list;
  }, [rows, todaySessions, windowMode]);

  const totalWorked = days.reduce((sum, d) => sum + d.worked, 0);
  const workingDaysTarget = 5 * TARGET_HOURS;
  const attainmentPct = Math.min(100, Math.round((totalWorked / workingDaysTarget) * 100));
  const avgDaily = (totalWorked / Math.max(1, days.filter((d) => d.worked > 0).length)).toFixed(1);

  const radius = 36;
  const circ = 2 * Math.PI * radius;
  const dash = (attainmentPct / 100) * circ;

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-2 pb-2">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <BarChart3 className="h-4 w-4 text-aqua-600" />
            Daily Hours vs {TARGET_HOURS}h Target
          </h2>
          <p className="text-xs text-slate-500">Interactive comparison of worked hours vs {TARGET_HOURS}h/day benchmark</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-3 text-[11px] text-slate-600 sm:flex">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-tealAccent-600" />Worked</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-slate-200" />Remaining (to 9h)</span>
          </div>
          <div className="flex gap-1">
            <Button size="sm" variant={windowMode === '7d' ? 'primary' : 'secondary'} onClick={() => setWindowMode('7d')}>Last 7d</Button>
            <Button size="sm" variant={windowMode === 'week' ? 'primary' : 'secondary'} onClick={() => setWindowMode('week')}>This Week</Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-2">
        <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
          <div className="flex items-center gap-4 md:col-span-4">
            <div className="relative h-24 w-24 shrink-0">
              <svg width="96" height="96" viewBox="0 0 96 96" className="-rotate-90">
                <circle cx="48" cy="48" r={radius} fill="none" stroke="#E2E8F0" strokeWidth="10" />
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  fill="none"
                  stroke="#0D9488"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={`${dash} ${circ}`}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="tabular-nums text-base font-bold text-slate-900">{attainmentPct}%</span>
              </div>
            </div>
            <div className="space-y-1 text-xs">
              <p className="font-semibold text-slate-900">{totalWorked.toFixed(1)}h / {workingDaysTarget}h</p>
              <p className="text-slate-500">Avg {avgDaily}h on active days</p>
              <p className="text-[11px] text-slate-400">Benchmark: {TARGET_HOURS}h/day</p>
            </div>
          </div>

          <div className="md:col-span-8">
            <div className="relative flex h-40 items-end justify-between gap-2 pt-8">
              {days.map((d, idx) => {
                const maxScale = Math.max(TARGET_HOURS, ...days.map((x) => x.worked));
                const workedPct = Math.min(100, (d.worked / maxScale) * 100);
                const remPct = Math.min(100 - workedPct, (d.remaining / maxScale) * 100);
                const isSelected = activeIdx === idx;

                return (
                  <div
                    key={d.iso}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onMouseLeave={() => setActiveIdx(null)}
                    onClick={() => setActiveIdx((p) => (p === idx ? null : idx))}
                    className="relative flex h-full flex-1 cursor-pointer flex-col items-center justify-end"
                  >
                    {isSelected && (
                      <div className="absolute -top-1 z-10 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[10px] font-medium text-white shadow-md">
                        {d.dateLabel}: {d.worked}h / {TARGET_HOURS}h
                      </div>
                    )}
                    <div className="flex h-28 w-full max-w-[34px] flex-col justify-end overflow-hidden rounded-t-md">
                      {remPct > 0 && (
                        <div
                          style={{ height: `${remPct}%` }}
                          className={`w-full transition-all ${isSelected ? 'bg-slate-300' : 'bg-slate-200/80'}`}
                        />
                      )}
                      {workedPct > 0 && (
                        <div
                          style={{ height: `${workedPct}%` }}
                          className={`w-full rounded-t-sm transition-all ${
                            d.worked >= TARGET_HOURS ? 'bg-emerald-500' : 'bg-tealAccent-600'
                          }`}
                        />
                      )}
                    </div>
                    <span className={`mt-1.5 text-[11px] font-medium ${isSelected ? 'text-aqua-700' : 'text-slate-500'}`}>
                      {d.shortDay}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
