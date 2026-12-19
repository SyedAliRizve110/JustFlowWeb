import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarPlus,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { createEmployeeApi } from '@/features/employees/api/employees.api';
import { createHolidaysApi, getHolidayListApi } from '@/features/leaves/api/holidays.api';
import { createLeaveTypeApi, getLeaveTypeListApi } from '@/features/leaves/api/leaves.api';
import { ORG_API } from '@/features/organization/api/organization.api';
import { createRoleApi, getRoleListApi } from '@/features/rbac/api/rbac.api';
import { RolePermissionMatrix } from '@/features/rbac/components/RolePermissionMatrix';
import { getCurrentTenantApi, updateCurrentTenantApi } from '@/features/tenant/api/tenant.api';
import { detectBrowserTimeZone, getSupportedTimeZones } from '@/features/tenant/utils/tenantUtils';
import { useAuth } from '@/shared/auth/AuthContext';
import { queryKeys } from '@/shared/lib/queryKeys';
import { Button, Card, CardContent, CardHeader, DatePicker, PageHeader, StatusBadge } from '@/shared/ui';

const STEPS = [
  { id: 1, title: 'Company Profile', icon: Building2 },
  { id: 2, title: 'Org Structure', icon: Sparkles },
  { id: 3, title: 'Leave & Holidays', icon: CalendarPlus },
  { id: 4, title: 'Roles & Permissions', icon: ShieldCheck },
  { id: 5, title: 'Add Team & Finish', icon: UserPlus },
];

const inputClass =
  'w-full rounded-lg border border-hairline bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-aqua-600 focus:outline-none focus:ring-2 focus:ring-aqua-500/20';

export function CompanySetupWizardPage() {
  const { updateTenantSession } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [step, setStep] = useState(1);
  const [bannerError, setBannerError] = useState('');
  const [bannerSuccess, setBannerSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  const { data: tenant, isLoading: tenantLoading } = useQuery({
    queryKey: queryKeys.tenant.current,
    queryFn: getCurrentTenantApi,
  });

  const [profile, setProfile] = useState({
    name: '',
    industry: '',
    timeZoneId: detectBrowserTimeZone(),
  });

  useEffect(() => {
    if (!tenant) return;
    setProfile({
      name: tenant.name || '',
      industry: tenant.industry || '',
      timeZoneId: tenant.timeZoneId || detectBrowserTimeZone(),
    });
  }, [tenant]);

  const timeZones = useMemo(
    () => getSupportedTimeZones(profile.timeZoneId),
    [profile.timeZoneId]
  );

  // Step 2: Organization state & quick-create
  const { data: branchesData, refetch: refetchBranches } = useQuery({
    queryKey: queryKeys.organization.branchesList({ wizard: true }),
    queryFn: () => ORG_API.branch.list({ pageSize: 25 }),
  });
  const { data: departmentsData, refetch: refetchDepartments } = useQuery({
    queryKey: queryKeys.organization.departmentsList({ wizard: true }),
    queryFn: () => ORG_API.department.list({ pageSize: 25 }),
  });
  const { data: designationsData, refetch: refetchDesignations } = useQuery({
    queryKey: queryKeys.organization.designationsList({ wizard: true }),
    queryFn: () => ORG_API.designation.list({ pageSize: 25 }),
  });

  const [branchForm, setBranchForm] = useState({
    name: 'Headquarters',
    branchCode: 'HQ01',
    address1: '',
    city: '',
    state: '',
    zipCode: '',
    country: '',
  });
  const [deptForm, setDeptForm] = useState({ name: '', description: '' });
  const [desigForm, setDesigForm] = useState({ name: '', description: '' });

  // Step 3: Leave types & Holidays
  const { data: leaveTypesData, refetch: refetchLeaveTypes } = useQuery({
    queryKey: queryKeys.leaves.typesList({ wizard: true }),
    queryFn: () => getLeaveTypeListApi({ pageSize: 25 }),
  });
  const { data: holidaysData, refetch: refetchHolidays } = useQuery({
    queryKey: queryKeys.holidays.list({ wizard: true }),
    queryFn: () => getHolidayListApi({ year: new Date().getFullYear(), pageSize: 25 }),
  });

  const [leaveForm, setLeaveForm] = useState({ name: '', defaultDaysPerYear: 12, isPaid: true });
  const [holidayForm, setHolidayForm] = useState({
    name: '',
    date: `${new Date().getFullYear()}-12-25`,
    isRecurring: true,
  });

  // Step 4: Roles & Permissions, Step 5: Quick Employee Invite
  const { data: rolesData, refetch: refetchRoles } = useQuery({
    queryKey: queryKeys.rbac.rolesList({ isActive: true, pageSize: 50 }),
    queryFn: () => getRoleListApi({ isActive: true, pageSize: 50 }),
  });

  const activeRoles = rolesData?.collection || [];
  const [roleForm, setRoleForm] = useState({ name: '', description: '' });
  const [permissionRole, setPermissionRole] = useState(null);
  const [empForm, setEmpForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    dateOfBirth: '1995-01-01',
    roleId: '',
  });
  const [addedEmployees, setAddedEmployees] = useState([]);

  useEffect(() => {
    if (!empForm.roleId && activeRoles.length > 0) {
      const preferred =
        activeRoles.find((r) => r.name?.toLowerCase() === 'employee') || activeRoles[0];
      setEmpForm((prev) => ({ ...prev, roleId: preferred.id }));
    }
  }, [activeRoles, empForm.roleId]);

  const clearFeedback = () => {
    setBannerError('');
    setBannerSuccess('');
  };

  const handleSaveProfileAndNext = async (e) => {
    e.preventDefault();
    clearFeedback();
    if (!profile.name.trim()) return setBannerError('Company name is required.');

    setSaving(true);
    try {
      const updated = await updateCurrentTenantApi({
        name: profile.name,
        industry: profile.industry,
        timeZoneId: profile.timeZoneId,
        isSetupCompleted: Boolean(tenant?.isSetupCompleted),
      });
      updateTenantSession({ companyName: updated.name });
      queryClient.invalidateQueries({ queryKey: queryKeys.tenant.current });
      setStep(2);
    } catch (err) {
      setBannerError(err?.message || 'Unable to save company profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddBranch = async (e) => {
    e.preventDefault();
    clearFeedback();
    setSaving(true);
    try {
      await ORG_API.branch.create({
        name: branchForm.name.trim(),
        branchCode: branchForm.branchCode.trim(),
        address: {
          address1: branchForm.address1.trim(),
          address2: '',
          city: branchForm.city.trim(),
          state: branchForm.state.trim(),
          zipCode: branchForm.zipCode.trim(),
          country: branchForm.country.trim(),
        },
      });
      setBannerSuccess(`Branch "${branchForm.name.trim()}" created.`);
      setBranchForm({
        name: '',
        branchCode: '',
        address1: '',
        city: '',
        state: '',
        zipCode: '',
        country: '',
      });
      refetchBranches();
    } catch (err) {
      setBannerError(err?.message || 'Unable to create branch.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddDepartment = async (e) => {
    e.preventDefault();
    clearFeedback();
    setSaving(true);
    try {
      await ORG_API.department.create({
        name: deptForm.name.trim(),
        description: deptForm.description.trim() || deptForm.name.trim(),
        isActive: true,
      });
      setBannerSuccess(`Department "${deptForm.name.trim()}" created.`);
      setDeptForm({ name: '', description: '' });
      refetchDepartments();
    } catch (err) {
      setBannerError(err?.message || 'Unable to create department.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddDesignation = async (e) => {
    e.preventDefault();
    clearFeedback();
    setSaving(true);
    try {
      await ORG_API.designation.create({
        name: desigForm.name.trim(),
        description: desigForm.description.trim() || desigForm.name.trim(),
        isActive: true,
      });
      setBannerSuccess(`Designation "${desigForm.name.trim()}" created.`);
      setDesigForm({ name: '', description: '' });
      refetchDesignations();
    } catch (err) {
      setBannerError(err?.message || 'Unable to create designation.');
    } finally {
      setSaving(false);
    }
  };

  const handleSeedStarterLeaves = async () => {
    clearFeedback();
    setSaving(true);
    const existingNames = new Set(
      (leaveTypesData?.collection || []).map((lt) => lt.name?.toLowerCase())
    );
    const starters = [
      { name: 'Casual', defaultDaysPerYear: 6, isPaid: true },
      { name: 'Paid', defaultDaysPerYear: 15, isPaid: true },
      { name: 'Sick', defaultDaysPerYear: 6, isPaid: true },
    ].filter((item) => !existingNames.has(item.name.toLowerCase()));

    try {
      for (const item of starters) {
        await createLeaveTypeApi(item);
      }
      setBannerSuccess(
        starters.length > 0
          ? `Added ${starters.length} starter leave type(s).`
          : 'Starter leave types are already configured.'
      );
      refetchLeaveTypes();
    } catch (err) {
      setBannerError(err?.message || 'Unable to add starter leave types.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddLeaveType = async (e) => {
    e.preventDefault();
    clearFeedback();
    setSaving(true);
    try {
      await createLeaveTypeApi(leaveForm);
      setBannerSuccess(`Leave type "${leaveForm.name.trim()}" added.`);
      setLeaveForm({ name: '', defaultDaysPerYear: 12, isPaid: true });
      refetchLeaveTypes();
    } catch (err) {
      setBannerError(err?.message || 'Unable to add leave type.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddHoliday = async (e) => {
    e.preventDefault();
    clearFeedback();
    if (!holidayForm.date) return setBannerError('Please select a holiday date.');
    setSaving(true);
    try {
      await createHolidaysApi([
        {
          name: holidayForm.name.trim(),
          date: holidayForm.date,
          description: '',
          type: 1,
          isRecurring: holidayForm.isRecurring,
        },
      ]);
      setBannerSuccess(`Holiday "${holidayForm.name.trim()}" added.`);
      setHolidayForm((prev) => ({ ...prev, name: '' }));
      refetchHolidays();
    } catch (err) {
      setBannerError(err?.message || 'Unable to add holiday.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateRole = async (e) => {
    e.preventDefault();
    clearFeedback();
    if (!roleForm.name.trim()) return setBannerError('Role name is required.');
    setSaving(true);
    try {
      const created = await createRoleApi({
        name: roleForm.name,
        description: roleForm.description || `${roleForm.name.trim()} role`,
      });
      setBannerSuccess(`Role "${roleForm.name.trim()}" created. Click "Manage Permissions" to configure access.`);
      setRoleForm({ name: '', description: '' });
      const refreshed = await refetchRoles();
      const createdId = created?.id || created;
      if (createdId) {
        const match = (refreshed.data?.collection || []).find((r) => r.id === createdId);
        if (match) setPermissionRole(match);
      }
    } catch (err) {
      setBannerError(err?.message || 'Unable to create role.');
    } finally {
      setSaving(false);
    }
  };

  const maxDob = `${new Date().getFullYear() - 1}-12-31`;

  const handleAddEmployee = async (e) => {
    e.preventDefault();
    clearFeedback();
    if (!empForm.roleId) return setBannerError('Please select a role.');
    if (!empForm.dateOfBirth || empForm.dateOfBirth > maxDob) {
      return setBannerError('Birth year must be before the current year.');
    }
    setSaving(true);
    try {
      await createEmployeeApi({
        firstName: empForm.firstName.trim(),
        lastName: empForm.lastName.trim(),
        email: empForm.email.trim(),
        dateOfBirth: empForm.dateOfBirth,
        roleId: empForm.roleId,
      });
      setAddedEmployees((prev) => [
        ...prev,
        `${empForm.firstName.trim()} ${empForm.lastName.trim()} (${empForm.email.trim()})`,
      ]);
      setBannerSuccess(`Added ${empForm.email.trim()} and emailed their login credentials.`);
      setEmpForm((prev) => ({ ...prev, firstName: '', lastName: '', email: '' }));
      queryClient.invalidateQueries({ queryKey: queryKeys.employees.all });
    } catch (err) {
      setBannerError(err?.message || 'Unable to create employee.');
    } finally {
      setSaving(false);
    }
  };

  const handleFinishSetup = async () => {
    clearFeedback();
    setSaving(true);
    try {
      const updated = await updateCurrentTenantApi({
        name: profile.name || tenant?.name || 'Workspace',
        industry: profile.industry || tenant?.industry || '',
        timeZoneId: profile.timeZoneId || tenant?.timeZoneId || 'UTC',
        isSetupCompleted: true,
      });
      updateTenantSession({ companyName: updated.name, isSetupCompleted: true });
      queryClient.invalidateQueries({ queryKey: queryKeys.tenant.current });
      navigate('/', { replace: true });
    } catch (err) {
      setBannerError(err?.message || 'Unable to complete workspace setup.');
    } finally {
      setSaving(false);
    }
  };

  const branches = branchesData?.collection || [];
  const departments = departmentsData?.collection || [];
  const designations = designationsData?.collection || [];
  const leaveTypes = leaveTypesData?.collection || [];
  const holidays = holidaysData?.collection || [];

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <PageHeader
        title="Workspace Setup Wizard"
        subtitle="Configure your company profile, organization structure, leave policy, and initial team."
      />

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {STEPS.map((item) => {
          const Icon = item.icon;
          const active = step === item.id;
          const done = step > item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                clearFeedback();
                setStep(item.id);
              }}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                active
                  ? 'border-aqua-600 bg-aqua-50 text-aqua-900'
                  : done
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-hairline bg-surface text-slate-600 hover:bg-slate-50'
              }`}
            >
              {done ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <Icon className="h-4 w-4 shrink-0" />
              )}
              <span className="truncate">
                {item.id}. {item.title}
              </span>
            </button>
          );
        })}
      </div>

      {bannerError && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
        >
          {bannerError}
        </div>
      )}
      {bannerSuccess && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
          {bannerSuccess}
        </div>
      )}

      {step === 1 && (
        <Card>
          <CardHeader title="1. Company Profile" subtitle="Confirm your organization details and timezone." />
          <CardContent>
            <form onSubmit={handleSaveProfileAndNext} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Company Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    disabled={tenantLoading}
                    value={profile.name}
                    onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Industry</label>
                  <input
                    type="text"
                    disabled={tenantLoading}
                    value={profile.industry}
                    onChange={(e) => setProfile((p) => ({ ...p, industry: e.target.value }))}
                    placeholder="Technology / Finance / Retail"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Timezone</label>
                  <select
                    disabled={tenantLoading}
                    value={profile.timeZoneId}
                    onChange={(e) => setProfile((p) => ({ ...p, timeZoneId: e.target.value }))}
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
              <div className="flex justify-end">
                <Button type="submit" isLoading={saving}>
                  Save & Continue
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <Card>
            <CardHeader
              title="Add First Branch"
              subtitle={`${branches.length} branch(es) configured`}
            />
            <CardContent>
              <form onSubmit={handleAddBranch} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  required
                  placeholder="Branch Name (e.g. HQ)"
                  value={branchForm.name}
                  onChange={(e) => setBranchForm((p) => ({ ...p, name: e.target.value }))}
                  className={inputClass}
                />
                <input
                  required
                  placeholder="Code (e.g. HQ01)"
                  value={branchForm.branchCode}
                  onChange={(e) => setBranchForm((p) => ({ ...p, branchCode: e.target.value }))}
                  className={inputClass}
                />
                <input
                  required
                  placeholder="Street Address"
                  value={branchForm.address1}
                  onChange={(e) => setBranchForm((p) => ({ ...p, address1: e.target.value }))}
                  className={inputClass}
                />
                <input
                  required
                  placeholder="City"
                  value={branchForm.city}
                  onChange={(e) => setBranchForm((p) => ({ ...p, city: e.target.value }))}
                  className={inputClass}
                />
                <input
                  required
                  placeholder="State"
                  value={branchForm.state}
                  onChange={(e) => setBranchForm((p) => ({ ...p, state: e.target.value }))}
                  className={inputClass}
                />
                <div className="flex gap-2">
                  <input
                    required
                    maxLength={6}
                    placeholder="Zip"
                    value={branchForm.zipCode}
                    onChange={(e) => setBranchForm((p) => ({ ...p, zipCode: e.target.value }))}
                    className={inputClass}
                  />
                  <input
                    required
                    placeholder="Country"
                    value={branchForm.country}
                    onChange={(e) => setBranchForm((p) => ({ ...p, country: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {branches.map((b) => (
                      <StatusBadge key={b.id} variant="info">
                        {b.name} ({b.branchCode})
                      </StatusBadge>
                    ))}
                  </div>
                  <Button type="submit" size="sm" isLoading={saving}>
                    Add Branch
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Card>
              <CardHeader
                title="Add Department"
                subtitle={`${departments.length} department(s) configured`}
              />
              <CardContent>
                <form onSubmit={handleAddDepartment} className="space-y-3">
                  <input
                    required
                    placeholder="Department Name (e.g. Engineering)"
                    value={deptForm.name}
                    onChange={(e) => setDeptForm((p) => ({ ...p, name: e.target.value }))}
                    className={inputClass}
                  />
                  <input
                    required
                    placeholder="Short Description"
                    value={deptForm.description}
                    onChange={(e) => setDeptForm((p) => ({ ...p, description: e.target.value }))}
                    className={inputClass}
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {departments.map((d) => (
                      <StatusBadge key={d.id} variant="info">
                        {d.name}
                      </StatusBadge>
                    ))}
                  </div>
                  <Button type="submit" size="sm" isLoading={saving}>
                    Add Department
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader
                title="Add Designation"
                subtitle={`${designations.length} designation(s) configured`}
              />
              <CardContent>
                <form onSubmit={handleAddDesignation} className="space-y-3">
                  <input
                    required
                    placeholder="Title (e.g. Software Engineer)"
                    value={desigForm.name}
                    onChange={(e) => setDesigForm((p) => ({ ...p, name: e.target.value }))}
                    className={inputClass}
                  />
                  <input
                    required
                    placeholder="Short Description"
                    value={desigForm.description}
                    onChange={(e) => setDesigForm((p) => ({ ...p, description: e.target.value }))}
                    className={inputClass}
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {designations.map((d) => (
                      <StatusBadge key={d.id} variant="info">
                        {d.name}
                      </StatusBadge>
                    ))}
                  </div>
                  <Button type="submit" size="sm" isLoading={saving}>
                    Add Designation
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          <div className="flex justify-between">
            <Button variant="secondary" onClick={() => setStep(1)}>
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
            <Button
              onClick={() => {
                clearFeedback();
                setStep(3);
              }}
            >
              Next: Leave & Holidays
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Card>
              <CardHeader
                title="Leave Types"
                subtitle={`${leaveTypes.length} leave type(s) configured`}
                action={
                  <Button size="sm" variant="secondary" isLoading={saving} onClick={handleSeedStarterLeaves}>
                    Add Starter Leaves
                  </Button>
                }
              />
              <CardContent>
                <form onSubmit={handleAddLeaveType} className="space-y-3">
                  <input
                    required
                    placeholder="Leave Name (e.g. Casual)"
                    value={leaveForm.name}
                    onChange={(e) => setLeaveForm((p) => ({ ...p, name: e.target.value }))}
                    className={inputClass}
                  />
                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      min={1}
                      max={365}
                      required
                      value={leaveForm.defaultDaysPerYear}
                      onChange={(e) =>
                        setLeaveForm((p) => ({ ...p, defaultDaysPerYear: Number(e.target.value) }))
                      }
                      className={inputClass}
                    />
                    <label className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={leaveForm.isPaid}
                        onChange={(e) => setLeaveForm((p) => ({ ...p, isPaid: e.target.checked }))}
                      />
                      Paid
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {leaveTypes.map((lt) => (
                      <StatusBadge key={lt.id} variant="success">
                        {lt.name} ({lt.defaultDaysPerYear}d)
                      </StatusBadge>
                    ))}
                  </div>
                  <Button type="submit" size="sm" isLoading={saving}>
                    Add Leave Type
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader
                title="Company Holidays"
                subtitle={`${holidays.length} holiday(s) this year`}
                action={
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      clearFeedback();
                      setStep(4);
                    }}
                  >
                    Skip for now →
                  </Button>
                }
              />
              <CardContent>
                <form onSubmit={handleAddHoliday} className="space-y-3">
                  <input
                    required
                    placeholder="Holiday Name (e.g. Christmas)"
                    value={holidayForm.name}
                    onChange={(e) => setHolidayForm((p) => ({ ...p, name: e.target.value }))}
                    className={inputClass}
                  />
                  <div className="flex items-center gap-3">
                    <DatePicker
                      value={holidayForm.date}
                      onChange={(iso) => setHolidayForm((p) => ({ ...p, date: iso }))}
                      placeholder="Select holiday date"
                      ariaLabel="Holiday date"
                    />
                    <label className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={holidayForm.isRecurring}
                        onChange={(e) =>
                          setHolidayForm((p) => ({ ...p, isRecurring: e.target.checked }))
                        }
                      />
                      Yearly
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {holidays.map((h) => (
                      <StatusBadge key={h.id} variant="info">
                        {h.name} ({String(h.date).slice(0, 10)})
                      </StatusBadge>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Button type="submit" size="sm" isLoading={saving}>
                      Add Holiday
                    </Button>
                    <button
                      type="button"
                      onClick={() => {
                        clearFeedback();
                        setStep(4);
                      }}
                      className="text-xs font-medium text-slate-500 hover:text-slate-800"
                    >
                      Skip for now
                    </button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>

          <div className="flex justify-between">
            <Button variant="secondary" onClick={() => setStep(2)}>
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
            <Button
              onClick={() => {
                clearFeedback();
                setStep(4);
              }}
            >
              Next: Roles & Permissions
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Card>
              <CardHeader
                title="Create Custom Role"
                subtitle="Optional — e.g. Manager, HR, Team Lead."
              />
              <CardContent>
                <form onSubmit={handleCreateRole} className="space-y-3">
                  <input
                    required
                    placeholder="Role Name (e.g. Manager)"
                    value={roleForm.name}
                    onChange={(e) => setRoleForm((p) => ({ ...p, name: e.target.value }))}
                    className={inputClass}
                  />
                  <input
                    placeholder="Short Description (optional)"
                    value={roleForm.description}
                    onChange={(e) => setRoleForm((p) => ({ ...p, description: e.target.value }))}
                    className={inputClass}
                  />
                  <Button type="submit" size="sm" isLoading={saving}>
                    <ShieldCheck className="h-4 w-4" />
                    Create Role & Set Permissions
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader
                title="Workspace Roles"
                subtitle="Adjust default Employee or custom role permissions before inviting your team."
              />
              <CardContent>
                <ul className="divide-y divide-hairline">
                  {activeRoles.map((role) => (
                    <li
                      key={role.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900">{role.name}</p>
                        {role.description && (
                          <p className="truncate text-[11px] text-slate-500">{role.description}</p>
                        )}
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setPermissionRole(role)}
                      >
                        Manage Permissions
                      </Button>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>

          <div className="flex justify-between">
            <Button variant="secondary" onClick={() => setStep(3)}>
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
            <Button
              onClick={() => {
                clearFeedback();
                setStep(5);
              }}
            >
              Next: Add Team
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>

          <RolePermissionMatrix
            role={permissionRole}
            open={Boolean(permissionRole)}
            onClose={() => setPermissionRole(null)}
            canAssign
          />
        </div>
      )}

      {step === 5 && (
        <Card>
          <CardHeader
            title="5. Add First Team Member (Optional)"
            subtitle="Creates their employee profile, login account, and emails temporary credentials. You can also skip this for now."
          />
          <CardContent className="space-y-4">
            <form onSubmit={handleAddEmployee} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                required
                placeholder="First Name"
                value={empForm.firstName}
                onChange={(e) => setEmpForm((p) => ({ ...p, firstName: e.target.value }))}
                className={inputClass}
              />
              <input
                required
                placeholder="Last Name"
                value={empForm.lastName}
                onChange={(e) => setEmpForm((p) => ({ ...p, lastName: e.target.value }))}
                className={inputClass}
              />
              <input
                type="email"
                required
                placeholder="Work Email"
                value={empForm.email}
                onChange={(e) => setEmpForm((p) => ({ ...p, email: e.target.value }))}
                className={inputClass}
              />
              <DatePicker
                value={empForm.dateOfBirth}
                max={maxDob}
                onChange={(iso) => setEmpForm((p) => ({ ...p, dateOfBirth: iso }))}
                placeholder="Date of Birth"
                ariaLabel="Date of Birth"
              />
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Access Role
                </label>
                <select
                  required
                  value={empForm.roleId}
                  onChange={(e) => setEmpForm((p) => ({ ...p, roleId: e.target.value }))}
                  className={inputClass}
                >
                  {activeRoles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {addedEmployees.map((label) => (
                    <StatusBadge key={label} variant="success">
                      {label}
                    </StatusBadge>
                  ))}
                </div>
                <Button type="submit" size="sm" variant="secondary" isLoading={saving}>
                  <UserPlus className="h-4 w-4" />
                  Add Employee
                </Button>
              </div>
            </form>

            <div className="flex items-center justify-between border-t border-hairline pt-4">
              <Button variant="secondary" onClick={() => setStep(4)}>
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <Button onClick={handleFinishSetup} isLoading={saving}>
                <CheckCircle2 className="h-4 w-4" />
                Finish Workspace Setup
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
