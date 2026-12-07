import { useState } from 'react';
import { GraduationCap, Pencil, Plus } from 'lucide-react';
import { useEmployeeEducation, useSaveEducation } from '@/features/employees/hooks/useEmployeeProfile';
import { Button, Card, CardContent, CardHeader, EmptyState, FormDrawer, SkeletonCard } from '@/shared/ui';

const EMPTY_EDU = {
  id: '',
  degree: '',
  institution: '',
  fieldOfStudy: '',
  startYear: '',
  endYear: '',
  percentage: '',
};

export function EducationTab({ employeeId, canCreate, canEdit }) {
  const { data: items = [], isLoading, isError, error } = useEmployeeEducation(employeeId);
  const saveMutation = useSaveEducation(employeeId);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_EDU);
  const [errorMsg, setErrorMsg] = useState('');

  const openAdd = () => {
    setForm(EMPTY_EDU);
    setErrorMsg('');
    setDrawerOpen(true);
  };

  const openEdit = (item) => {
    setForm({
      id: item.id,
      degree: item.degree || '',
      institution: item.institution || '',
      fieldOfStudy: item.fieldOfStudy || '',
      startYear: item.startYear ?? '',
      endYear: item.endYear ?? '',
      percentage: item.percentage ?? '',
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
      degree: form.degree.trim(),
      institution: form.institution.trim(),
      fieldOfStudy: form.fieldOfStudy.trim(),
      startYear: Number(form.startYear),
      endYear: form.endYear !== '' ? Number(form.endYear) : null,
      percentage: form.percentage !== '' ? Number(form.percentage) : null,
    };

    saveMutation.mutate(
      { isEdit, payload },
      {
        onSuccess: () => setDrawerOpen(false),
        onError: (err) => setErrorMsg(err?.message || 'Unable to save education record.'),
      }
    );
  };

  if (isLoading) return <SkeletonCard lines={4} />;
  if (isError) {
    return (
      <Card>
        <CardContent className="p-4 text-xs text-rose-700">
          {error?.message || 'Unable to load education records.'}
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader
          title="Education"
          action={
            canCreate && (
              <Button size="sm" onClick={openAdd}>
                <Plus className="h-3.5 w-3.5" /> Add Education
              </Button>
            )
          }
        />
        <CardContent>
          {items.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              title="No education history added"
              description="Add degrees, institutions, and graduation years."
            />
          ) : (
            <ul className="divide-y divide-hairline">
              {items.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{item.degree}</p>
                    <p className="text-xs text-slate-600">
                      {[item.institution, item.fieldOfStudy].filter(Boolean).join(' · ') || '—'}
                    </p>
                    <p className="tabular-nums mt-1 text-[11px] text-slate-500">
                      {item.startYear} – {item.endYear || 'Present'}
                      {item.percentage != null ? ` · ${item.percentage}%` : ''}
                    </p>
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

      <FormDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        title={form.id ? 'Edit Education' : 'Add Education'}
        description="Provide degree, institution, and years attended."
      >
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          {errorMsg && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700">
              {errorMsg}
            </div>
          )}
          {[
            { key: 'degree', label: 'Degree', max: 100, required: true },
            { key: 'institution', label: 'Institution', max: 150, required: true },
            { key: 'fieldOfStudy', label: 'Field of Study', max: 150, required: false },
          ].map((f) => (
            <label key={f.key} className="block space-y-1">
              <span className="font-medium text-slate-700">{f.label}</span>
              <input
                value={form[f.key]}
                maxLength={f.max}
                required={f.required}
                onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))}
                className="w-full rounded-lg border border-hairline px-2.5 py-1.5 text-slate-900 focus:border-aqua-600 focus:outline-none"
              />
            </label>
          ))}
          <div className="grid grid-cols-3 gap-2">
            <label className="block space-y-1">
              <span className="font-medium text-slate-700">Start Year</span>
              <input
                type="number"
                required
                value={form.startYear}
                onChange={(e) => setForm((p) => ({ ...p, startYear: e.target.value }))}
                className="w-full rounded-lg border border-hairline px-2.5 py-1.5 text-slate-900 focus:border-aqua-600 focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-medium text-slate-700">End Year</span>
              <input
                type="number"
                value={form.endYear}
                onChange={(e) => setForm((p) => ({ ...p, endYear: e.target.value }))}
                className="w-full rounded-lg border border-hairline px-2.5 py-1.5 text-slate-900 focus:border-aqua-600 focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-medium text-slate-700">Score (%)</span>
              <input
                type="number"
                step="0.1"
                value={form.percentage}
                onChange={(e) => setForm((p) => ({ ...p, percentage: e.target.value }))}
                className="w-full rounded-lg border border-hairline px-2.5 py-1.5 text-slate-900 focus:border-aqua-600 focus:outline-none"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <Button type="button" size="sm" variant="secondary" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" isLoading={saveMutation.isPending}>
              {form.id ? 'Update' : 'Add'}
            </Button>
          </div>
        </form>
      </FormDrawer>
    </>
  );
}
