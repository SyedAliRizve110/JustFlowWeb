import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarPlus, Pencil, Plus, Repeat, Search, Trash2 } from 'lucide-react';
import {
  createHolidaysApi,
  deleteHolidayApi,
  getHolidayListApi,
  initializeHolidaysApi,
  updateHolidayApi,
} from '@/features/leaves/api/holidays.api';
import { normalizeApiError } from '@/shared/api/errorNormalizer';
import { HOLIDAY_TYPE_OPTIONS, HolidayType } from '@/shared/lib/enums';
import { queryKeys } from '@/shared/lib/queryKeys';
import {
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  DataTable,
  DatePicker,
  FormDrawer,
  StatusBadge,
} from '@/shared/ui';

export function HolidaysAdminPanel({ canCreate = false, canUpdate = false, canDelete = false }) {
  const queryClient = useQueryClient();
  const currentYear = new Date().getFullYear();
  const todayStr = new Date().toISOString().slice(0, 10);

  const [year, setYear] = useState(currentYear);
  const [search, setSearch] = useState('');
  const [pageNumber, setPageNumber] = useState(1);
  const pageSize = 15;

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [date, setDate] = useState(todayStr);
  const [type, setType] = useState(HolidayType.Public);
  const [isRecurring, setIsRecurring] = useState(false);
  const [description, setDescription] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [initConfirmOpen, setInitConfirmOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.holidays.list({ year: Number(year) || null, search, pageNumber, pageSize }),
    queryFn: () => getHolidayListApi({ year: Number(year) || null, search, pageNumber, pageSize }),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.holidays.all });
  };

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      editing
        ? updateHolidayApi({ id: editing.id, ...payload })
        : createHolidaysApi([payload]),
    onSuccess: () => {
      setErrorMsg('');
      setSuccessMsg(editing ? 'Holiday updated.' : 'Holiday created.');
      setDrawerOpen(false);
      invalidate();
    },
    onError: (err) => setErrorMsg(normalizeApiError(err).message),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteHolidayApi,
    onSuccess: () => {
      setErrorMsg('');
      setSuccessMsg('Holiday deleted.');
      setDeleteTarget(null);
      invalidate();
    },
    onError: (err) => {
      setDeleteTarget(null);
      setErrorMsg(normalizeApiError(err).message);
    },
  });

  const initMutation = useMutation({
    mutationFn: () => initializeHolidaysApi(Number(year) || currentYear),
    onSuccess: (res) => {
      const count = Array.isArray(res) ? res.length : 0;
      setErrorMsg('');
      setSuccessMsg(
        count > 0
          ? `Initialized ${count} recurring holiday(s) for ${year}.`
          : `Holiday initialization completed for ${year}.`
      );
      setInitConfirmOpen(false);
      invalidate();
    },
    onError: (err) => {
      setErrorMsg(normalizeApiError(err).message);
      setInitConfirmOpen(false);
    },
  });

  const openCreate = () => {
    setErrorMsg('');
    setEditing(null);
    setName('');
    setDate(todayStr);
    setType(HolidayType.Public);
    setIsRecurring(false);
    setDescription('');
    setDrawerOpen(true);
  };

  const openEdit = (item) => {
    setErrorMsg('');
    setEditing(item);
    setName(item.name || '');
    setDate(item.date?.slice(0, 10) || todayStr);
    setType(item.type ?? HolidayType.Public);
    setIsRecurring(Boolean(item.isRecurring));
    setDescription(item.description || '');
    setDrawerOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !date) {
      setErrorMsg('Holiday name and date are required.');
      return;
    }
    if (date < todayStr) {
      setErrorMsg('Holiday date cannot be in the past.');
      return;
    }
    saveMutation.mutate({
      name,
      date,
      type: Number(type),
      isRecurring,
      description,
    });
  };

  const typeLabel = (val) =>
    HOLIDAY_TYPE_OPTIONS.find((opt) => opt.value === val)?.label || 'Public';

  const columns = [
    {
      header: 'Holiday',
      cell: ({ row }) => (
        <div>
          <p className="font-semibold text-slate-900">{row.original.name}</p>
          {row.original.description && (
            <p className="text-[11px] text-slate-400">{row.original.description}</p>
          )}
        </div>
      ),
    },
    {
      header: 'Date',
      cell: ({ row }) => {
        const dStr = row.original.date?.slice(0, 10) || '';
        const isPast = dStr && dStr < todayStr;
        return (
          <div className="flex items-center gap-2">
            <span className="font-medium text-slate-800">{dStr}</span>
            {isPast && <StatusBadge variant="neutral">Past</StatusBadge>}
          </div>
        );
      },
    },
    {
      header: 'Type',
      cell: ({ row }) => (
        <StatusBadge variant="info">{typeLabel(row.original.type)}</StatusBadge>
      ),
    },
    {
      header: 'Recurring',
      cell: ({ row }) =>
        row.original.isRecurring ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-aqua-700">
            <Repeat className="h-3.5 w-3.5" /> Yearly
          </span>
        ) : (
          <span className="text-xs text-slate-400">One-time</span>
        ),
    },
    ...(canUpdate || canDelete
      ? [
          {
            header: 'Actions',
            cell: ({ row }) => {
              const dStr = row.original.date?.slice(0, 10) || '';
              const isPast = Boolean(dStr && dStr < todayStr);
              return (
                <div className="flex flex-wrap gap-1.5">
                  {canUpdate && (
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={isPast}
                      title={isPast ? 'Past holidays cannot be edited' : 'Edit holiday'}
                      onClick={() => openEdit(row.original)}
                    >
                      <Pencil className="mr-1 h-3.5 w-3.5" /> Edit
                    </Button>
                  )}
                  {canDelete && (
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={isPast}
                      title={isPast ? 'Past holidays cannot be deleted' : 'Delete holiday'}
                      onClick={() => setDeleteTarget(row.original)}
                    >
                      <Trash2 className="mr-1 h-3.5 w-3.5" /> Delete
                    </Button>
                  )}
                </div>
              );
            },
          },
        ]
      : []),
  ];

  const inputCls =
    'mt-1 w-full rounded-lg border border-hairline bg-white px-3 py-2 text-xs text-slate-900 focus:border-aqua-600 focus:outline-none';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Card className="w-64">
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
                  placeholder="Search holidays..."
                  className="w-full rounded-xl bg-white py-2 pl-9 pr-3 text-xs text-slate-900 focus:outline-none"
                />
              </div>
            </CardContent>
          </Card>

          <select
            value={year}
            onChange={(e) => {
              setPageNumber(1);
              setYear(Number(e.target.value));
            }}
            className="rounded-xl border border-hairline bg-white px-3 py-2 text-xs text-slate-700 focus:border-aqua-600 focus:outline-none"
          >
            {[currentYear - 1, currentYear, currentYear + 1, currentYear + 2].map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>

        {canCreate && (
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setInitConfirmOpen(true)}>
              <CalendarPlus className="mr-1.5 h-4 w-4" /> Initialize {year} Holidays
            </Button>
            <Button onClick={openCreate}>
              <Plus className="mr-1.5 h-4 w-4" /> Add Holiday
            </Button>
          </div>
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
        emptyTitle="No holidays found"
        emptyDescription={`No holidays scheduled for ${year}.`}
      />

      <FormDrawer
        open={drawerOpen}
        onOpenChange={(v) => !v && setDrawerOpen(false)}
        title={editing ? 'Edit Holiday' : 'Add Holiday'}
        description="Past dates are locked by policy."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {errorMsg}
            </div>
          )}
          <div>
            <label className="text-xs font-medium text-slate-700">Holiday Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Independence Day"
              className={inputCls}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Date *</label>
              <DatePicker
                min={todayStr}
                value={date}
                onChange={setDate}
                placeholder="Select holiday date"
                ariaLabel="Holiday date"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-700">Type</label>
              <select
                value={type}
                onChange={(e) => setType(Number(e.target.value))}
                className={inputCls}
              >
                {HOLIDAY_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-700">Description (optional)</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={inputCls}
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={isRecurring}
              onChange={(e) => setIsRecurring(e.target.checked)}
              className="h-4 w-4 rounded border-hairline text-aqua-600 focus:ring-aqua-500"
            />
            Recurring every year (copied automatically on Yearly Holiday Initialize)
          </label>

          <div className="flex justify-end gap-2 pt-3">
            <Button type="button" variant="secondary" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={saveMutation.isPending}>
              {editing ? 'Save Changes' : 'Create Holiday'}
            </Button>
          </div>
        </form>
      </FormDrawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
        isPending={deleteMutation.isPending}
        confirmVariant="danger"
        title="Delete Holiday"
        description={`Are you sure you want to delete "${deleteTarget?.name}" (${deleteTarget?.date?.slice(0, 10)})?`}
        confirmLabel="Delete"
      />

      <ConfirmDialog
        open={initConfirmOpen}
        onOpenChange={setInitConfirmOpen}
        onConfirm={() => initMutation.mutate()}
        isPending={initMutation.isPending}
        confirmVariant="primary"
        title={`Initialize Holidays for ${year}`}
        description={`This copies all recurring holidays from ${Number(year) - 1} into ${year}. It can only be run once per year.`}
        confirmLabel="Initialize"
      />
    </div>
  );
}
