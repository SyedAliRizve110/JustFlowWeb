import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Sparkles, UserPlus } from 'lucide-react';
import { listEmployeesApi } from '@/features/employees/api/employees.api';
import {
  addLeaveBalanceApi,
  getActiveLeaveTypesApi,
  initializeLeaveBalancesApi,
} from '@/features/leaves/api/leaves.api';
import { ORG_API } from '@/features/organization/api/organization.api';
import { normalizeApiError } from '@/shared/api/errorNormalizer';
import { queryKeys } from '@/shared/lib/queryKeys';
import { Button, FormDrawer } from '@/shared/ui';

export function InitializeBalancesModal({ open, onClose }) {
  const queryClient = useQueryClient();
  const currentYear = new Date().getFullYear();

  const [year, setYear] = useState(currentYear);
  const [departmentId, setDepartmentId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [selectedLeaveTypes, setSelectedLeaveTypes] = useState([]);
  const [conflictMode, setConflictMode] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // New-joiner fallback state
  const [joinerEmployeeId, setJoinerEmployeeId] = useState('');
  const [joinerAllocations, setJoinerAllocations] = useState({});

  const { data: deptData } = useQuery({
    queryKey: queryKeys.organization.departmentsList({ pageSize: 100 }),
    queryFn: () => ORG_API.department.list({ pageSize: 100 }),
    enabled: open,
  });

  const { data: branchData } = useQuery({
    queryKey: queryKeys.organization.branchesList({ pageSize: 100 }),
    queryFn: () => ORG_API.branch.list({ pageSize: 100 }),
    enabled: open,
  });

  const { data: activeTypes = [] } = useQuery({
    queryKey: queryKeys.leaves.activeTypes,
    queryFn: getActiveLeaveTypesApi,
    enabled: open,
  });

  const { data: empData } = useQuery({
    queryKey: queryKeys.employees.list({ pageSize: 200, isActive: true }),
    queryFn: () => listEmployeesApi({ pageSize: 200, isActive: true }),
    enabled: open && conflictMode,
  });

  const initMutation = useMutation({
    mutationFn: initializeLeaveBalancesApi,
    onSuccess: () => {
      setErrorMsg('');
      queryClient.invalidateQueries({ queryKey: queryKeys.leaves.balancesRoot });
      handleClose();
    },
    onError: (err) => {
      const normalized = normalizeApiError(err);
      if (normalized.status === 409) {
        setErrorMsg('');
        setConflictMode(true);
        const defaults = {};
        activeTypes.forEach((lt) => {
          defaults[lt.id] = lt.defaultDaysPerYear ?? 0;
        });
        setJoinerAllocations(defaults);
      } else {
        setErrorMsg(normalized.message);
      }
    },
  });

  const addJoinerMutation = useMutation({
    mutationFn: addLeaveBalanceApi,
    onSuccess: () => {
      setErrorMsg('');
      queryClient.invalidateQueries({ queryKey: queryKeys.leaves.balancesRoot });
      handleClose();
    },
    onError: (err) => setErrorMsg(normalizeApiError(err).message),
  });

  const handleClose = () => {
    setErrorMsg('');
    setConflictMode(false);
    setJoinerEmployeeId('');
    onClose();
  };

  const toggleLeaveType = (id) => {
    setSelectedLeaveTypes((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleInitSubmit = (e) => {
    e.preventDefault();
    initMutation.mutate({
      year: Number(year),
      departmentId: departmentId || null,
      branchId: branchId || null,
      leaveTypeIds: selectedLeaveTypes.length > 0 ? selectedLeaveTypes : null,
    });
  };

  const handleAddJoinerSubmit = (e) => {
    e.preventDefault();
    if (!joinerEmployeeId) {
      setErrorMsg('Select an employee.');
      return;
    }
    const leaveBalances = activeTypes.map((lt) => ({
      leaveTypeId: lt.id,
      totalAllocated: Number(joinerAllocations[lt.id] ?? lt.defaultDaysPerYear ?? 0),
    }));
    addJoinerMutation.mutate({
      employeeId: joinerEmployeeId,
      year: Number(year),
      leaveBalances,
    });
  };

  const inputCls =
    'mt-1 w-full rounded-lg border border-hairline bg-white px-3 py-2 text-xs text-slate-900 focus:border-aqua-600 focus:outline-none';

  return (
    <FormDrawer
      open={open}
      onOpenChange={(v) => !v && handleClose()}
      title={conflictMode ? 'Add Balance for New Joiner' : 'Initialize Yearly Leave Balances'}
      description={
        conflictMode
          ? 'Balances already exist for this year. Assign initial balances to a specific employee.'
          : 'Bulk-initialize annual leave allocations for active employees.'
      }
    >
      {errorMsg && (
        <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {errorMsg}
        </div>
      )}
      {!conflictMode ? (
        <form onSubmit={handleInitSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-slate-700">Year *</label>
            <input
              type="number"
              min="2000"
              max="2100"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className={inputCls}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-slate-700">Department (optional)</label>
              <select
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className={inputCls}
              >
                <option value="">All Departments</option>
                {(deptData?.collection || []).map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-700">Branch (optional)</label>
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className={inputCls}
              >
                <option value="">All Branches</option>
                {(branchData?.collection || []).map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-700">
              Leave Types (leave all unchecked to include all active types)
            </label>
            <div className="mt-1.5 max-h-44 space-y-1.5 overflow-y-auto rounded-lg border border-hairline p-2.5">
              {activeTypes.map((lt) => (
                <label key={lt.id} className="flex items-center justify-between text-xs text-slate-700">
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedLeaveTypes.includes(lt.id)}
                      onChange={() => toggleLeaveType(lt.id)}
                      className="h-3.5 w-3.5 rounded border-hairline text-aqua-600"
                    />
                    {lt.name}
                  </span>
                  <span className="text-[11px] text-slate-400">{lt.defaultDaysPerYear}d</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-hairline pt-3">
            <button
              type="button"
              onClick={() => {
                setConflictMode(true);
                const defaults = {};
                activeTypes.forEach((lt) => {
                  defaults[lt.id] = lt.defaultDaysPerYear ?? 0;
                });
                setJoinerAllocations(defaults);
              }}
              className="text-xs font-medium text-aqua-700 hover:underline"
            >
              Add for single new joiner instead
            </button>
            <div className="flex gap-2">
              <Button type="button" variant="secondary" onClick={handleClose}>
                Cancel
              </Button>
              <Button type="submit" isLoading={initMutation.isPending}>
                <Sparkles className="mr-1.5 h-3.5 w-3.5" /> Initialize
              </Button>
            </div>
          </div>
        </form>
      ) : (
        <form onSubmit={handleAddJoinerSubmit} className="space-y-4">
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>
              Use this to add {year} leave balances for a new joiner without affecting existing employee balances.
            </span>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-700">Employee *</label>
            <select
              value={joinerEmployeeId}
              onChange={(e) => setJoinerEmployeeId(e.target.value)}
              className={inputCls}
              required
            >
              <option value="">Select employee...</option>
              {(empData?.collection || []).map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.fullName || `${emp.firstName} ${emp.lastName}`} ({emp.email})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-700">Allocations for {year}</label>
            {activeTypes.map((lt) => (
              <div key={lt.id} className="flex items-center justify-between gap-3 rounded-lg border border-hairline px-3 py-2">
                <span className="text-xs font-medium text-slate-700">{lt.name}</span>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={joinerAllocations[lt.id] ?? lt.defaultDaysPerYear ?? 0}
                  onChange={(e) =>
                    setJoinerAllocations((prev) => ({ ...prev, [lt.id]: e.target.value }))
                  }
                  className="w-24 rounded-md border border-hairline px-2 py-1 text-right text-xs text-slate-900"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <Button type="button" variant="secondary" onClick={() => setConflictMode(false)}>
              Back
            </Button>
            <Button type="submit" isLoading={addJoinerMutation.isPending}>
              <UserPlus className="mr-1.5 h-3.5 w-3.5" /> Add Balance
            </Button>
          </div>
        </form>
      )}
    </FormDrawer>
  );
}
