import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Power, Search } from 'lucide-react';
import {
  createLeaveTypeApi,
  getLeaveTypeListApi,
  updateLeaveTypeApi,
  updateLeaveTypeStatusApi,
} from '@/features/leaves/api/leaves.api';
import { normalizeApiError } from '@/shared/api/errorNormalizer';
import { queryKeys } from '@/shared/lib/queryKeys';
import {
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  DataTable,
  FormDrawer,
  StatusBadge,
} from '@/shared/ui';

export function LeaveTypesAdminPanel({ canManage = false }) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [pageNumber, setPageNumber] = useState(1);
  const pageSize = 15;

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [defaultDays, setDefaultDays] = useState(12);
  const [isPaid, setIsPaid] = useState(true);
  const [isActive, setIsActive] = useState(true);
  const [statusTarget, setStatusTarget] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.leaves.typesList({ search, pageNumber, pageSize }),
    queryFn: () => getLeaveTypeListApi({ search, pageNumber, pageSize }),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.leaves.typesRoot });
  };

  const saveMutation = useMutation({
    mutationFn: (payload) => (editing ? updateLeaveTypeApi(payload) : createLeaveTypeApi(payload)),
    onSuccess: () => {
      setErrorMsg('');
      setSuccessMsg(editing ? 'Leave type updated.' : 'Leave type created.');
      setDrawerOpen(false);
      invalidate();
    },
    onError: (err) => setErrorMsg(normalizeApiError(err).message),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, isActive: nextActive }) => updateLeaveTypeStatusApi({ id, isActive: nextActive }),
    onSuccess: () => {
      setErrorMsg('');
      setSuccessMsg('Leave type status updated.');
      setStatusTarget(null);
      invalidate();
    },
    onError: (err) => {
      setStatusTarget(null);
      setErrorMsg(normalizeApiError(err).message);
    },
  });

  const openCreate = () => {
    setErrorMsg('');
    setEditing(null);
    setName('');
    setDefaultDays(12);
    setIsPaid(true);
    setIsActive(true);
    setDrawerOpen(true);
  };

  const openEdit = (item) => {
    setErrorMsg('');
    setEditing(item);
    setName(item.name || '');
    setDefaultDays(item.defaultDaysPerYear ?? 0);
    setIsPaid(Boolean(item.isPaid));
    setIsActive(Boolean(item.isActive));
    setDrawerOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Leave type name is required.');
      return;
    }
    saveMutation.mutate({
      ...(editing ? { id: editing.id } : {}),
      name,
      defaultDaysPerYear: Number(defaultDays),
      isPaid,
      isActive,
    });
  };

  const columns = [
    {
      header: 'Leave Type',
      cell: ({ row }) => <span className="font-semibold text-slate-900">{row.original.name}</span>,
    },
    {
      header: 'Default Days / Year',
      cell: ({ row }) => <span className="text-slate-700">{row.original.defaultDaysPerYear} days</span>,
    },
    {
      header: 'Pay Type',
      cell: ({ row }) => (
        <StatusBadge variant={row.original.isPaid ? 'info' : 'neutral'}>
          {row.original.isPaid ? 'Paid' : 'Unpaid'}
        </StatusBadge>
      ),
    },
    {
      header: 'Status',
      cell: ({ row }) => (
        <StatusBadge variant={row.original.isActive ? 'success' : 'neutral'}>
          {row.original.isActive ? 'Active' : 'Inactive'}
        </StatusBadge>
      ),
    },
    ...(canManage
      ? [
          {
            header: 'Actions',
            cell: ({ row }) => (
              <div className="flex flex-wrap gap-1.5">
                <Button size="sm" variant="secondary" onClick={() => openEdit(row.original)}>
                  <Pencil className="mr-1 h-3.5 w-3.5" /> Edit
                </Button>
                <Button
                  size="sm"
                  variant={row.original.isActive ? 'danger' : 'secondary'}
                  onClick={() => setStatusTarget(row.original)}
                >
                  <Power className="mr-1 h-3.5 w-3.5" />
                  {row.original.isActive ? 'Deactivate' : 'Activate'}
                </Button>
              </div>
            ),
          },
        ]
      : []),
  ];

  const inputCls =
    'mt-1 w-full rounded-lg border border-hairline bg-white px-3 py-2 text-xs text-slate-900 focus:border-aqua-600 focus:outline-none';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Card className="w-full sm:w-72">
          <CardContent className="p-0">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setPageNumber(1);
                  setSearch(e.target.value);
                }}
                placeholder="Search leave types..."
                className="w-full rounded-xl bg-white py-2 pl-9 pr-3 text-xs text-slate-900 focus:outline-none"
              />
            </div>
          </CardContent>
        </Card>

        {canManage && (
          <Button onClick={openCreate}>
            <Plus className="mr-1.5 h-4 w-4" /> New Leave Type
          </Button>
        )}
      </div>

      {successMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
          {successMsg}
        </div>
      )}
      {errorMsg && !drawerOpen && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      <DataTable
        columns={columns}
        data={data?.collection || []}
        mode="server"
        pageNumber={pageNumber}
        pageSize={pageSize}
        totalRecords={data?.totalRecords ?? 0}
        onPageChange={setPageNumber}
        isLoading={isLoading}
        emptyTitle="No leave types found"
      />

      <FormDrawer
        open={drawerOpen}
        onOpenChange={(v) => !v && setDrawerOpen(false)}
        title={editing ? 'Edit Leave Type' : 'New Leave Type'}
        description="Configure annual leave entitlement and pay rules."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {errorMsg}
            </div>
          )}
          <div>
            <label className="text-xs font-medium text-slate-700">Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Annual Leave"
              className={inputCls}
              required
            />
          </div>

          <div>
            <label className="text-xs font-medium text-slate-700">Default Days Per Year *</label>
            <input
              type="number"
              min="0"
              max="365"
              value={defaultDays}
              onChange={(e) => setDefaultDays(e.target.value)}
              className={inputCls}
              required
            />
          </div>

          <div className="flex items-center gap-6 pt-1">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={isPaid}
                onChange={(e) => setIsPaid(e.target.checked)}
                className="h-4 w-4 rounded border-hairline text-aqua-600 focus:ring-aqua-500"
              />
              Paid Leave
            </label>

            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 rounded border-hairline text-aqua-600 focus:ring-aqua-500"
              />
              Active
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <Button type="button" variant="secondary" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={saveMutation.isPending}>
              {editing ? 'Save Changes' : 'Create Leave Type'}
            </Button>
          </div>
        </form>
      </FormDrawer>

      <ConfirmDialog
        open={Boolean(statusTarget)}
        onOpenChange={(v) => !v && setStatusTarget(null)}
        onConfirm={() => statusMutation.mutate({ id: statusTarget.id, isActive: !statusTarget.isActive })}
        isPending={statusMutation.isPending}
        confirmVariant={statusTarget?.isActive ? 'danger' : 'primary'}
        title={`${statusTarget?.isActive ? 'Deactivate' : 'Activate'} Leave Type`}
        description={`Are you sure you want to ${statusTarget?.isActive ? 'deactivate' : 'activate'} "${statusTarget?.name}"?`}
        confirmLabel={statusTarget?.isActive ? 'Deactivate' : 'Activate'}
      />
    </div>
  );
}
