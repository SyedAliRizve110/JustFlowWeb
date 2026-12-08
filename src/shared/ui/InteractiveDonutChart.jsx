import { useState } from 'react';

export function InteractiveDonutChart({
  segments = [],
  centerValue = '0',
  centerLabel = 'Total',
  size = 136,
  strokeWidth = 18,
  valueSuffix = '',
}) {
  const [activeKey, setActiveKey] = useState(null);
  const total = segments.reduce((sum, s) => sum + Math.max(0, Number(s.value || 0)), 0);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const activeSeg = segments.find((s) => s.key === activeKey);

  let cumulativePct = 0;
  const arcs = segments
    .filter((s) => Number(s.value || 0) > 0)
    .map((s) => {
      const pct = total > 0 ? Number(s.value) / total : 0;
      const dash = pct * circumference;
      const offset = -cumulativePct * circumference;
      cumulativePct += pct;
      return { ...s, pct, dash, offset };
    });

  const displayValue = activeSeg
    ? `${Math.round(activeSeg.pct * 100)}%`
    : `${centerValue}${valueSuffix}`;
  const displayLabel = activeSeg ? activeSeg.label : centerLabel;

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth={strokeWidth}
          />
          {arcs.map((arc) => {
            const isActive = activeKey === arc.key;
            const isDimmed = activeKey && !isActive;
            return (
              <circle
                key={arc.key}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={arc.color}
                strokeWidth={isActive ? strokeWidth + 3 : strokeWidth}
                strokeDasharray={`${arc.dash} ${circumference}`}
                strokeDashoffset={arc.offset}
                opacity={isDimmed ? 0.35 : 1}
                className="cursor-pointer transition-all duration-200"
                onMouseEnter={() => setActiveKey(arc.key)}
                onMouseLeave={() => setActiveKey(null)}
                onClick={() => setActiveKey((k) => (k === arc.key ? null : arc.key))}
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center leading-tight">
          <span className="tabular-nums text-sm font-bold text-slate-900">{displayValue}</span>
          <span className="mt-0.5 line-clamp-1 max-w-[84px] text-[9px] font-medium text-slate-500">
            {displayLabel}
          </span>
        </div>
      </div>

      <ul className="w-full min-w-0 flex-1 space-y-1.5">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((Number(seg.value || 0) / total) * 100) : 0;
          const isActive = activeKey === seg.key;
          return (
            <li
              key={seg.key}
              onMouseEnter={() => setActiveKey(seg.key)}
              onMouseLeave={() => setActiveKey(null)}
              onClick={() => setActiveKey((k) => (k === seg.key ? null : seg.key))}
              className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1 text-xs transition-colors ${
                isActive ? 'bg-slate-100' : 'hover:bg-slate-50'
              }`}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: seg.color }} />
                <span className="truncate font-medium text-slate-700">{seg.label}</span>
              </span>
              <span className="tabular-nums shrink-0 text-[11px] font-semibold text-slate-900">
                {pct}%{seg.meta ? ` · ${seg.meta}` : ''}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
