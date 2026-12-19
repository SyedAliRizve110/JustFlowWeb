import dayjs from 'dayjs';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function DatePicker({
  value = '',
  onChange,
  min = '',
  max = '',
  placeholder = 'Select date',
  disabled = false,
  className = '',
  size = 'md',
  align = 'left',
  ariaLabel = 'Select date',
}) {
  const containerRef = useRef(null);
  const [open, setOpen] = useState(false);

  const selectedDate = value && dayjs(value).isValid() ? dayjs(value) : null;
  const todayIso = dayjs().format('YYYY-MM-DD');

  const [viewDate, setViewDate] = useState(() => selectedDate || dayjs());

  useEffect(() => {
    if (open && selectedDate) {
      setViewDate(selectedDate);
    }
  }, [open, value]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const calendarCells = useMemo(() => {
    const startOfMonth = viewDate.startOf('month');
    const startOffset = startOfMonth.day();
    const gridStart = startOfMonth.subtract(startOffset, 'day');

    return Array.from({ length: 42 }, (_, idx) => {
      const cellDate = gridStart.add(idx, 'day');
      const iso = cellDate.format('YYYY-MM-DD');
      const inMonth = cellDate.month() === viewDate.month();
      const isDisabled = (min && iso < min) || (max && iso > max);
      return { iso, day: cellDate.date(), inMonth, isDisabled };
    });
  }, [viewDate, min, max]);

  const currentYear = dayjs().year();
  const years = useMemo(() => {
    const minYear = min && dayjs(min).isValid() ? dayjs(min).year() : currentYear - 100;
    const maxYear = max && dayjs(max).isValid() ? dayjs(max).year() : currentYear + 10;
    const start = Math.min(minYear, viewDate.year());
    const end = Math.max(maxYear, viewDate.year());
    const list = [];
    for (let y = start; y <= end; y += 1) list.push(y);
    return list;
  }, [currentYear, min, max, viewDate]);

  const selectIso = (iso) => {
    onChange?.(iso);
    setOpen(false);
  };

  const sizeCls =
    size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-2 text-sm';
  const alignCls = align === 'right' ? 'right-0' : 'left-0';

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex w-full items-center justify-between gap-2 rounded-lg border border-hairline bg-white ${sizeCls} text-left transition-colors focus:border-aqua-600 focus:outline-none focus:ring-2 focus:ring-aqua-500/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400 ${
          selectedDate ? 'text-slate-900' : 'text-slate-400'
        }`}
      >
        <span className="tabular-nums truncate">
          {selectedDate ? selectedDate.format('DD MMM YYYY') : placeholder}
        </span>
        <Calendar className={`${size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} shrink-0 text-slate-400`} />
      </button>

      {open && (
        <div className={`absolute ${alignCls} top-full z-50 mt-1.5 w-72 rounded-xl border border-hairline bg-white p-3 shadow-lg`}>
          <div className="mb-2.5 flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={() => setViewDate((d) => d.subtract(1, 'month'))}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-1">
              <select
                value={viewDate.month()}
                onChange={(e) => setViewDate((d) => d.month(Number(e.target.value)))}
                className="rounded-md border border-hairline bg-slate-50 px-1.5 py-1 text-xs font-semibold text-slate-800 focus:border-aqua-600 focus:outline-none"
              >
                {MONTHS.map((m, idx) => (
                  <option key={m} value={idx}>
                    {m.slice(0, 3)}
                  </option>
                ))}
              </select>
              <select
                value={viewDate.year()}
                onChange={(e) => setViewDate((d) => d.year(Number(e.target.value)))}
                className="tabular-nums rounded-md border border-hairline bg-slate-50 px-1.5 py-1 text-xs font-semibold text-slate-800 focus:border-aqua-600 focus:outline-none"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setViewDate((d) => d.add(1, 'month'))}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-medium text-slate-400">
            {WEEKDAYS.map((wd) => (
              <span key={wd} className="py-1">
                {wd}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-0.5">
            {calendarCells.map((cell) => {
              const isSelected = cell.iso === value;
              const isToday = cell.iso === todayIso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={cell.isDisabled}
                  onClick={() => selectIso(cell.iso)}
                  className={`tabular-nums flex h-8 w-full items-center justify-center rounded-lg text-xs transition-colors ${
                    isSelected
                      ? 'bg-aqua-600 font-semibold text-white'
                      : cell.isDisabled
                        ? 'cursor-not-allowed text-slate-300'
                        : isToday
                          ? 'bg-aqua-50 font-semibold text-aqua-700 ring-1 ring-aqua-300 hover:bg-aqua-100'
                          : cell.inMonth
                            ? 'text-slate-800 hover:bg-slate-100'
                            : 'text-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 flex items-center justify-between border-t border-hairline pt-2 text-xs">
            <button
              type="button"
              onClick={() => selectIso('')}
              className="font-medium text-slate-500 hover:text-slate-800"
            >
              Clear
            </button>
            <button
              type="button"
              disabled={(min && todayIso < min) || (max && todayIso > max)}
              onClick={() => selectIso(todayIso)}
              className="font-semibold text-aqua-600 hover:text-aqua-700 disabled:text-slate-300"
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
