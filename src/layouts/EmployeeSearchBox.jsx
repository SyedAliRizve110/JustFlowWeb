import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { listEmployeesApi } from '@/features/employees/api/employees.api';
import { queryKeys } from '@/shared/lib/queryKeys';
import { EmployeeAvatar } from '@/shared/ui';

export function EmployeeSearchBox({ mobileExpanded = false, onClose }) {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [term, setTerm] = useState('');
  const [debounced, setDebounced] = useState('');
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (mobileExpanded) {
      inputRef.current?.focus();
    }
  }, [mobileExpanded]);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(term.trim()), 250);
    return () => clearTimeout(t);
  }, [term]);

  const { data, isFetching } = useQuery({
    queryKey: queryKeys.employees.list({ search: debounced, isActive: true, pageSize: 6 }),
    queryFn: () => listEmployeesApi({ search: debounced, isActive: true, pageNumber: 1, pageSize: 6 }),
    enabled: debounced.length >= 2,
    staleTime: 30_000,
  });

  const results = data?.collection || [];

  const handleSelect = (empId) => {
    setOpen(false);
    setTerm('');
    onClose?.();
    navigate(`/employees/${empId}`);
  };

  return (
    <div
      className={
        mobileExpanded
          ? 'relative w-full'
          : 'relative hidden w-72 sm:block md:w-96 lg:w-[440px]'
      }
    >
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        ref={inputRef}
        type="text"
        value={term}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setTerm(e.target.value);
          setOpen(true);
        }}
        placeholder="Search employees..."
        className={`h-9 w-full rounded-xl border border-white/30 bg-white/95 py-1.5 pl-9 ${
          mobileExpanded ? 'pr-9' : 'pr-3'
        } text-xs text-slate-900 placeholder:text-slate-400 shadow-xs focus:border-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-white/35`}
      />
      {mobileExpanded && onClose && (
        <button
          type="button"
          aria-label="Close search"
          onClick={onClose}
          className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-800"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      {open && debounced.length >= 2 && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute left-0 right-0 z-40 mt-1.5 overflow-hidden rounded-xl border border-hairline bg-surface text-slate-900 shadow-lg">
            {isFetching ? (
              <p className="px-3 py-2.5 text-xs text-slate-400">Searching...</p>
            ) : results.length === 0 ? (
              <p className="px-3 py-2.5 text-xs text-slate-400">No employees found.</p>
            ) : (
              <ul className="max-h-72 divide-y divide-hairline overflow-y-auto">
                {results.map((emp) => {
                  const fullName = [emp.firstName, emp.lastName].filter(Boolean).join(' ');
                  const sub = [emp.designationName, emp.departmentName].filter(Boolean).join(' · ') || emp.email;
                  return (
                    <li key={emp.id}>
                      <button
                        type="button"
                        onClick={() => handleSelect(emp.id)}
                        className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-xs hover:bg-aqua-50/60"
                      >
                        <EmployeeAvatar employeeId={emp.id} name={fullName} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-slate-900">{fullName}</p>
                          <p className="truncate text-[11px] text-slate-500">{sub}</p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
