import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Briefcase, Pencil, Plus } from 'lucide-react';
import { PERMISSIONS } from '@/app/permissions';
import {
  listBranchesApi,
  listDepartmentsApi,
  listDesignationsApi,
} from '@/features/employees/api/employees.api';
import {
  useEmployeeWorkHistory,
  useSaveWorkHistory,
} from '@/features/employees/hooks/useEmployeeProfile';
import { useAuth } from '@/shared/auth/AuthContext';
import { formatUtcIsoDate } from '@/shared/lib/dateUtils';
import { queryKeys } from '@/shared/lib/queryKeys';
import { Button, Card, CardContent, CardHeader, DatePicker, EmptyState, FormDrawer, SkeletonCard } from '@/shared/ui';

const EMPTY_WH = { id: '', designationId: '', departmentId: '', branchId: '', startDate: '', endDate: '', remarks: '' };

export function WorkHistoryTab({ employeeId, canCreate, canEdit }) {
  const { hasPermission } = useAuth();
  const { data: items = [], isLoading, isError, error } = useEmployeeWorkHistory(employeeId);
  const saveMutation = useSaveWorkHistory(employeeId);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_WH);
  const [errorMsg, setErrorMsg] = useState('');

  const canListBranches = hasPermission(PERMISSIONS.ORGANIZATION_VIEW);
  const canListDepts =
    hasPermission(PERMISSIONS.ORGANIZATION_VIEW) || hasPermission(PERMISSIONS.ORGANIZATION_VIEW);
  const canListDesigs = hasPermission(PERMISSIONS.ORGANIZATION_VIEW);

  const { data: branches = [] } = useQuery({
    queryKey: queryKeys.organization.branchesList({ pageSize: 100 }),
    queryFn: () => listBranchesApi(),
    enabled: drawerOpen && canListBranches,
  });
  const { data: departments = [] } = useQuery({
    queryKey: queryKeys.organization.departmentsList({ pageSize: 100 }),
    queryFn: () => listDepartmentsApi(),
    enabled: drawerOpen && canListDepts,
  });
  const { data: designations = [] } = useQuery({
    queryKey: queryKeys.organization.designationsList({ pageSize: 100 }),
    queryFn: () => listDesignationsApi(),
    enabled: drawerOpen && canListDesigs,
  });

  const openAdd = () => { setForm(EMPTY_WH); setErrorMsg(''); setDrawerOpen(true); };
  const openEdit = (item) => {
    setForm({
      id: item.id,
      designationId: item.designationId || item.designation?.id || '',
      departmentId: item.departmentId || item.department?.id || '',
      branchId: item.branchId || item.branch?.id || '',
      startDate: item.startDate ? String(item.startDate).slice(0, 10) : '',
      endDate: item.endDate ? String(item.endDate).slice(0, 10) : '',
      remarks: item.remarks || '',
    });
    setErrorMsg('');
    setDrawerOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    setErrorMsg('');
    const isEdit = Boolean(form.id);
    const payload = {
      ...(isEdit ? { id: form.id } : {}),
      employeeId,
      designationId: form.designationId.trim(),
      departmentId: form.departmentId.trim(),
      branchId: form.branchId.trim(),
      startDate: form.startDate,
      endDate: form.endDate || null,
      remarks: form.remarks.trim(),
    };
    saveMutation.mutate(
      { isEdit, payload },
      {
        onSuccess: () => setDrawerOpen(false),
        onError: (err) => setErrorMsg(err?.message || 'Unable to save work history.'),
      }
    );
  };

  if (isLoading) return <SkeletonCard lines={4} />;
  if (isError) {
    return (
      <Card>
        <CardContent className="p-4 text-xs text-rose-700">{error?.message || 'Unable to load work history.'}</CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader
          title="Work History"
          action={canCreate && <Button size="sm" onClick={openAdd}><Plus className="h-3.5 w-3.5" /> Add Role</Button>}
        />
        <CardContent>
          {items.length === 0 ? (
            <EmptyState icon={Briefcase} title="No work history recorded" description="Internal role transfers, departments, and branches appear here." />
          ) : (
            <ul className="divide-y divide-hairline">
              {items.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{item.designation?.name || 'Role'}</p>
                    <p className="text-xs text-slate-600">
                      {[item.department?.name, item.branch?.name].filter(Boolean).join(' · ') || '—'}
                    </p>
                    <p className="tabular-nums mt-1 text-[11px] text-slate-500">
                      {formatUtcIsoDate(item.startDate)} – {item.endDate ? formatUtcIsoDate(item.endDate) : 'Present'}
                    </p>
                    {item.remarks && <p className="mt-1 text-xs text-slate-600">{item.remarks}</p>}
                  </div>
                  {canEdit && (
                    <Button size="sm" variant="ghost" onClick={() => openEdit(item)}>
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <FormDrawer open={drawerOpen} onOpenChange={setDrawerOpen} title={form.id ? 'Edit Work History' : 'Add Work History'}>
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          {errorMsg && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700">{errorMsg}</div>}
          <OrgSelect label="Designation" value={form.designationId} options={designations} onChange={(v) => setForm((p) => ({ ...p, designationId: v }))} />
          <OrgSelect label="Department" value={form.departmentId} options={departments} onChange={(v) => setForm((p) => ({ ...p, departmentId: v }))} />
          <OrgSelect label="Branch" value={form.branchId} options={branches} onChange={(v) => setForm((p) => ({ ...p, branchId: v }))} />
          <div className="grid grid-cols-2 gap-2">
            <div className="block space-y-1">
              <span className="font-medium text-slate-700">Start Date</span>
              <DatePicker
                size="sm"
                value={form.startDate}
                onChange={(iso) => setForm((p) => ({ ...p, startDate: iso }))}
                placeholder="Start date"
                ariaLabel="Start Date"
              />
            </div>
            <div className="block space-y-1">
              <span className="font-medium text-slate-700">End Date</span>
              <DatePicker
                size="sm"
                align="right"
                value={form.endDate}
                min={form.startDate || undefined}
                onChange={(iso) => setForm((p) => ({ ...p, endDate: iso }))}
                placeholder="End date"
                ariaLabel="End Date"
              />
            </div>
          </div>
          <label className="block space-y-1">
            <span className="font-medium text-slate-700">Remarks</span>
            <textarea rows={2} maxLength={500} value={form.remarks} onChange={(e) => setForm((p) => ({ ...p, remarks: e.target.value }))} className="w-full rounded-lg border border-hairline px-2.5 py-1.5" />
          </label>
          <div className="flex justify-end gap-2 pt-3">
            <Button type="button" size="sm" variant="secondary" onClick={() => setDrawerOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" isLoading={saveMutation.isPending}>{form.id ? 'Update' : 'Add'}</Button>
          </div>
        </form>
      </FormDrawer>
    </>
  );
}

function OrgSelect({ label, value, options, onChange }) {
  if (options.length > 0) {
    return (
      <label className="block space-y-1">
        <span className="font-medium text-slate-700">{label}</span>
        <select required value={value} onChange={(e) => onChange(e.target.value)} className="w-full rounded-lg border border-hairline bg-white px-2.5 py-1.5">
          <option value="">Select {label}</option>
          {options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
      </label>
    );
  }
  return (
    <label className="block space-y-1">
      <span className="font-medium text-slate-700">{label} ID</span>
      <input required value={value} placeholder="UUID" onChange={(e) => onChange(e.target.value)} className="w-full rounded-lg border border-hairline px-2.5 py-1.5" />
    </label>
  );
}
