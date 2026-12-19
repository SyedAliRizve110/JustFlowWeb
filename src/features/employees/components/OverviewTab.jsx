import { useEffect, useState } from 'react';
import { Pencil } from 'lucide-react';
import { useUpdateEmployee } from '@/features/employees/hooks/useEmployeeProfile';
import { formatUtcIsoDate } from '@/shared/lib/dateUtils';
import { Button, Card, CardContent, CardHeader, DatePicker } from '@/shared/ui';

function buildFormState(emp) {
  return {
    firstName: emp?.firstName || '',
    lastName: emp?.lastName || '',
    email: emp?.email || '',
    dateOfBirth: emp?.dateOfBirth ? String(emp.dateOfBirth).slice(0, 10) : '',
    countryCode: emp?.phone?.countryCode || '+91',
    phoneNumber: emp?.phone?.number || '',
    address1: emp?.address?.address1 || '',
    address2: emp?.address?.address2 || '',
    city: emp?.address?.city || '',
    state: emp?.address?.state || '',
    zipCode: emp?.address?.zipCode || '',
    country: emp?.address?.country || '',
  };
}

export function OverviewTab({ employee, canEdit }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(() => buildFormState(employee));
  const [errorMsg, setErrorMsg] = useState('');
  const updateMutation = useUpdateEmployee(employee?.id);

  useEffect(() => {
    setForm(buildFormState(employee));
  }, [employee]);

  const setField = (key) => (e) => setForm((p) => ({ ...p, [key]: e.target.value }));

  const handleSave = (e) => {
    e.preventDefault();
    setErrorMsg('');
    const maxDob = `${new Date().getFullYear() - 1}-12-31`;
    if (!form.dateOfBirth || form.dateOfBirth > maxDob) {
      setErrorMsg('Birth year must be before the current year.');
      return;
    }
    updateMutation.mutate(
      {
        id: employee.id,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        dateOfBirth: form.dateOfBirth,
        isActive: employee.isActive,
        addressId: employee.addressId,
        address: {
          id: employee.address?.id || employee.addressId,
          address1: form.address1.trim(),
          address2: form.address2.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          zipCode: form.zipCode.trim(),
          country: form.country.trim(),
        },
        phone: {
          id: employee.phone?.id,
          countryCode: form.countryCode.trim(),
          number: form.phoneNumber.trim(),
        },
      },
      {
        onSuccess: () => setEditing(false),
        onError: (err) => setErrorMsg(err?.message || 'Unable to update profile.'),
      }
    );
  };

  return (
    <Card>
      <CardHeader
        title="Personal & Contact Information"
        action={
          canEdit &&
          !editing && (
            <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
              <Pencil className="h-3.5 w-3.5" /> Edit
            </Button>
          )
        }
      />
      <CardContent>
        {errorMsg && (
          <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {errorMsg}
          </div>
        )}

        {editing ? (
          <form onSubmit={handleSave} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="First Name" value={form.firstName} onChange={setField('firstName')} required />
              <Field label="Last Name" value={form.lastName} onChange={setField('lastName')} required />
              <Field label="Email" type="email" value={form.email} onChange={setField('email')} required />
              <div className="block space-y-1">
                <span className="font-medium text-slate-700">Date of Birth</span>
                <DatePicker
                  size="sm"
                  value={form.dateOfBirth}
                  max={`${new Date().getFullYear() - 1}-12-31`}
                  onChange={(iso) => setForm((prev) => ({ ...prev, dateOfBirth: iso }))}
                  placeholder="Select DOB"
                  ariaLabel="Date of Birth"
                />
              </div>
              <Field label="Country Code" value={form.countryCode} onChange={setField('countryCode')} maxLength={3} required />
              <Field label="Phone Number" value={form.phoneNumber} onChange={setField('phoneNumber')} maxLength={20} required />
              <Field label="Address Line 1" value={form.address1} onChange={setField('address1')} required />
              <Field label="Address Line 2" value={form.address2} onChange={setField('address2')} />
              <Field label="City" value={form.city} onChange={setField('city')} required />
              <Field label="State" value={form.state} onChange={setField('state')} required />
              <Field label="ZIP Code" value={form.zipCode} onChange={setField('zipCode')} maxLength={6} required />
              <Field label="Country" value={form.country} onChange={setField('country')} required />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" isLoading={updateMutation.isPending}>
                Save Changes
              </Button>
            </div>
          </form>
        ) : (
          <dl className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
            <Info label="Full Name" value={`${employee.firstName || ''} ${employee.lastName || ''}`.trim()} />
            <Info label="Email" value={employee.email} />
            <Info label="Date of Birth" value={formatUtcIsoDate(employee.dateOfBirth)} />
            <Info
              label="Phone"
              value={employee.phone ? `${employee.phone.countryCode} ${employee.phone.number}` : '—'}
            />
            <Info
              label="Address"
              value={
                employee.address
                  ? [
                      employee.address.address1,
                      employee.address.address2,
                      employee.address.city,
                      employee.address.state,
                      employee.address.zipCode,
                      employee.address.country,
                    ]
                      .filter(Boolean)
                      .join(', ')
                  : '—'
              }
            />
          </dl>
        )}
      </CardContent>
    </Card>
  );
}

function Info({ label, value }) {
  return (
    <div>
      <dt className="text-[11px] font-medium text-slate-500">{label}</dt>
      <dd className="mt-0.5 font-medium text-slate-900">{value || '—'}</dd>
    </div>
  );
}

function Field({ label, ...props }) {
  return (
    <label className="block space-y-1">
      <span className="font-medium text-slate-700">{label}</span>
      <input
        {...props}
        className="w-full rounded-lg border border-hairline bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-aqua-600 focus:outline-none"
      />
    </label>
  );
}
