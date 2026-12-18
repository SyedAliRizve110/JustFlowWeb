import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Save, Sparkles } from 'lucide-react';
import { getCurrentTenantApi, updateCurrentTenantApi } from '@/features/tenant/api/tenant.api';
import { getSupportedTimeZones } from '@/features/tenant/utils/tenantUtils';
import { useAuth } from '@/shared/auth/AuthContext';
import { queryKeys } from '@/shared/lib/queryKeys';
import { Button, Card, CardContent, CardHeader, PageHeader, SkeletonCard, StatusBadge } from '@/shared/ui';

const inputClass =
  'w-full rounded-lg border border-hairline bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-aqua-600 focus:outline-none focus:ring-2 focus:ring-aqua-500/20';

export function CompanySettingsPage() {
  const { updateTenantSession } = useAuth();
  const queryClient = useQueryClient();

  const { data: tenant, isLoading, isError, error } = useQuery({
    queryKey: queryKeys.tenant.current,
    queryFn: getCurrentTenantApi,
  });

  const [form, setForm] = useState({ name: '', industry: '', timeZoneId: 'UTC' });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    if (!tenant) return;
    setForm({
      name: tenant.name || '',
      industry: tenant.industry || '',
      timeZoneId: tenant.timeZoneId || 'UTC',
    });
  }, [tenant]);

  const timeZones = useMemo(
    () => getSupportedTimeZones(form.timeZoneId),
    [form.timeZoneId]
  );

  const handleSave = async (e) => {
    e.preventDefault();
    setSaveError('');
    setSavedNotice('');

    if (!form.name.trim()) return setSaveError('Company name is required.');

    setSaving(true);
    try {
      const updated = await updateCurrentTenantApi({
        name: form.name,
        industry: form.industry,
        timeZoneId: form.timeZoneId,
        isSetupCompleted: Boolean(tenant?.isSetupCompleted),
      });
      updateTenantSession({
        companyName: updated.name,
        isSetupCompleted: updated.isSetupCompleted,
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.tenant.current });
      setSavedNotice('Company settings updated.');
    } catch (err) {
      setSaveError(err?.message || 'Unable to update company settings.');
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <PageHeader title="Company Settings" subtitle="Manage your workspace profile and timezone." />
        <SkeletonCard lines={4} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <PageHeader title="Company Settings" subtitle="Manage your workspace profile and timezone." />
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
          {error?.message || 'Unable to load workspace settings.'}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader
        title="Company Settings"
        subtitle="Manage your workspace profile, slug, and regional timezone."
        action={
          <Link to="/setup">
            <Button size="sm" variant="secondary">
              <Sparkles className="h-4 w-4 text-aqua-700" />
              Open Setup Wizard
            </Button>
          </Link>
        }
      />

      <Card>
        <CardHeader
          title={tenant?.name || 'Workspace'}
          subtitle={`Workspace slug: ${tenant?.slug || '—'}`}
          action={
            <StatusBadge variant={tenant?.isSetupCompleted ? 'success' : 'warning'}>
              {tenant?.isSetupCompleted ? 'Setup Completed' : 'Setup Pending'}
            </StatusBadge>
          }
        />
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            {saveError && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700"
              >
                {saveError}
              </div>
            )}
            {savedNotice && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800">
                {savedNotice}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Company Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Industry</label>
                <input
                  type="text"
                  value={form.industry}
                  onChange={(e) => setForm((p) => ({ ...p, industry: e.target.value }))}
                  placeholder="Technology / Services"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Company Timezone
                </label>
                <select
                  value={form.timeZoneId}
                  onChange={(e) => setForm((p) => ({ ...p, timeZoneId: e.target.value }))}
                  className={inputClass}
                >
                  {timeZones.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <Button type="submit" isLoading={saving}>
                <Save className="h-4 w-4" />
                Save Changes
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
