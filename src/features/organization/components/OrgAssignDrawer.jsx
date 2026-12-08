import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { listEmployeesApi } from '@/features/employees/api/employees.api';
import { ORG_API } from '@/features/organization/api/organization.api';
import { queryKeys } from '@/shared/lib/queryKeys';
import { Button, ConfirmDialog, EmployeeAvatar, FormDrawer, SkeletonTable, StatusBadge } from '@/shared/ui';

export function OrgAssignDrawer({ type, item, open, onOpenChange, canAssignEmp, canAssignMgr }) {
  const queryClient = useQueryClient();
  const [selectedIds, setSelectedIds] = useState([]);
  const [empSearch, setEmpSearch] = useState('');
  const [managerId, setManagerId] = useState('');
  const [confirmAction, setConfirmAction] = useState(null); // 'assign' | 'manager' | null
  const [error, setError] = useState('');

  const { data: membersData, isLoading: loadingMembers } = useQuery({
    queryKey: ['org', type, 'members', item?.id],
    queryFn: () => ORG_API[type].employees({ id: item.id, pageNumber: 1, pageSize: 50 }),
    enabled: open && Boolean(item?.id),
  });

  const { data: directoryData } = useQuery({
    queryKey: queryKeys.employees.list({ isActive: true, pageSize: 100 }),
    queryFn: () => listEmployeesApi({ isActive: true, pageNumber: 1, pageSize: 100 }),
    enabled: open && (canAssignEmp || canAssignMgr),
  });

  const employees = directoryData?.collection || [];
  const filteredEmployees = empSearch.trim()
    ? employees.filter((e) =>
        `${e.firstName} ${e.lastName} ${e.email}`.toLowerCase().includes(empSearch.trim().toLowerCase())
      )
    : employees;
  const members = membersData?.collection || [];

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['org', type, 'members', item?.id] });
    queryClient.invalidateQueries({ queryKey: queryKeys.employees.all });
  };

  const assignEmpMutation = useMutation({
    mutationFn: () => ORG_API[type].assignEmployees({ id: item.id, employeeIds: selectedIds }),
    onSuccess: () => {
      setError('');
      setSelectedIds([]);
      setConfirmAction(null);
      invalidateAll();
    },
    onError: (err) => {
      setConfirmAction(null);
      setError(err?.message || 'Unable to assign employees.');
    },
  });

  const assignMgrMutation = useMutation({
    mutationFn: () => ORG_API[type].assignManager({ id: item.id, managerId }),
    onSuccess: () => {
      setError('');
      setManagerId('');
      setConfirmAction(null);
      invalidateAll();
    },
    onError: (err) => {
      setConfirmAction(null);
      setError(err?.message || 'Unable to assign manager.');
    },
  });

  const toggleSelect = (id) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <>
      <FormDrawer
        open={open}
        onOpenChange={(v) => {
          if (!v) { setSelectedIds([]); setEmpSearch(''); setManagerId(''); setConfirmAction(null); setError(''); }
          onOpenChange(v);
        }}
        title={item ? `${item.name} — Members & Assignment` : 'Members'}
      >
        <div className="space-y-5 text-xs">
          {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-rose-700">{error}</p>}

          {canAssignMgr && type !== 'designation' && (
            <div className="space-y-2 rounded-xl border border-hairline bg-slate-50/70 p-3">
              <p className="font-semibold text-slate-800">Assign Manager</p>
              <div className="flex gap-2">
                <select
                  value={managerId}
                  onChange={(e) => setManagerId(e.target.value)}
                  className="flex-1 rounded-lg border border-hairline bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="">Select manager...</option>
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>{e.firstName} {e.lastName}</option>
                  ))}
                </select>
                <Button size="sm" disabled={!managerId} onClick={() => setConfirmAction('manager')}>
                  Set
                </Button>
              </div>
            </div>
          )}

          {canAssignEmp && (
            <div className="space-y-2 rounded-xl border border-hairline bg-slate-50/70 p-3">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-slate-800">Assign Employees ({selectedIds.length} selected)</p>
                <Button size="sm" disabled={selectedIds.length === 0} onClick={() => setConfirmAction('assign')}>
                  Assign
                </Button>
              </div>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={empSearch}
                  onChange={(e) => setEmpSearch(e.target.value)}
                  placeholder="Search employees to assign..."
                  className="w-full rounded-lg border border-hairline bg-white py-1.5 pl-8 pr-2.5 text-xs text-slate-900 focus:border-aqua-600 focus:outline-none"
                />
              </div>
              <div className="max-h-44 space-y-1 overflow-y-auto rounded-lg border border-hairline bg-white p-2">
                {filteredEmployees.length === 0 ? (
                  <p className="py-2 text-center text-[11px] text-slate-400">No matching employees.</p>
                ) : (
                  filteredEmployees.map((e) => {
                    const empName = `${e.firstName || ''} ${e.lastName || ''}`.trim();
                    return (
                      <label key={e.id} className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 hover:bg-slate-50">
                        <input type="checkbox" checked={selectedIds.includes(e.id)} onChange={() => toggleSelect(e.id)} />
                        <EmployeeAvatar employeeId={e.id} name={empName} size="xs" />
                        <span className="truncate">{empName}</span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>
          )}

          <div>
            <p className="mb-2 font-semibold text-slate-800">Current Members ({members.length})</p>
            {loadingMembers ? (
              <SkeletonTable rows={3} />
            ) : members.length === 0 ? (
              <p className="text-slate-400">No employees currently assigned.</p>
            ) : (
              <ul className="divide-y divide-hairline">
                {members.map((m) => (
                  <li key={m.id} className="flex items-center justify-between py-2">
                    <div className="flex items-center gap-2.5">
                      <EmployeeAvatar employeeId={m.id} name={m.name} size="sm" />
                      <div>
                        <p className="font-medium text-slate-900">{m.name}</p>
                        <p className="text-[11px] text-slate-400">{m.email}</p>
                      </div>
                    </div>
                    <StatusBadge variant={m.isActive ? 'success' : 'neutral'}>{m.isActive ? 'Active' : 'Inactive'}</StatusBadge>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </FormDrawer>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        onOpenChange={(v) => !v && setConfirmAction(null)}
        title="Are you sure?"
        description={
          confirmAction === 'manager'
            ? `Set the selected employee as manager for ${item?.name || 'this unit'}?`
            : `Assign ${selectedIds.length} selected employee${selectedIds.length === 1 ? '' : 's'} to ${item?.name || 'this unit'}?`
        }
        confirmLabel={confirmAction === 'manager' ? 'Yes, Set Manager' : 'Yes, Assign'}
        isPending={assignEmpMutation.isPending || assignMgrMutation.isPending}
        onConfirm={() => {
          if (confirmAction === 'manager') assignMgrMutation.mutate();
          else assignEmpMutation.mutate();
        }}
      />
    </>
  );
}
