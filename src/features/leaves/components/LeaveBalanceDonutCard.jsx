import { useState } from 'react';
import { PieChart } from 'lucide-react';
import { useLeaveBalances } from '@/features/leaves/hooks/useLeaveBalances';
import { getLeaveTypeColor } from '@/features/leaves/utils/leaveColors';
import { Button, Card, CardContent, CardHeader, InteractiveDonutChart, SkeletonLine } from '@/shared/ui';

export function LeaveBalanceDonutCard({ employeeId, year }) {
  const [metric, setMetric] = useState('available');
  const { data: balances = [], isLoading } = useLeaveBalances(employeeId, year);

  const segments = balances.map((b, idx) => {
    const val =
      metric === 'used'
        ? Number(b.used || 0)
        : metric === 'allocated'
          ? Number(b.totalAllocated || 0)
          : Number(b.available || 0);

    return {
      key: b.leaveTypeId || b.id || idx,
      label: b.leaveTypeName || 'Leave',
      value: val,
      color: getLeaveTypeColor(b.leaveTypeName, idx),
      meta: `${val}d`,
    };
  });

  const totalDays = segments.reduce((sum, s) => sum + s.value, 0);

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-2 pb-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <PieChart className="h-4 w-4 text-aqua-600" />
          Leave Breakdown
        </h2>
        <div className="flex gap-1">
          {['available', 'used', 'allocated'].map((m) => (
            <Button
              key={m}
              size="sm"
              variant={metric === m ? 'primary' : 'secondary'}
              onClick={() => setMetric(m)}
              className="px-2 py-1 text-[11px] capitalize"
            >
              {m}
            </Button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="pt-2">
        {isLoading ? (
          <SkeletonLine className="h-32 w-full rounded-xl" />
        ) : balances.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">No leave balances allocated for {year}.</p>
        ) : (
          <InteractiveDonutChart
            segments={segments}
            centerValue={totalDays}
            valueSuffix="d"
            centerLabel={`${metric} (${year})`}
          />
        )}
      </CardContent>
    </Card>
  );
}
