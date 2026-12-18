import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { PERMISSIONS } from '@/app/permissions';
import { createEmployeeApi } from '@/features/employees/api/employees.api';
import { getRoleListApi } from '@/features/rbac/api/rbac.api';
import { useAuth } from '@/shared/auth/AuthContext';
import { queryKeys } from '@/shared/lib/queryKeys';
import { Button, FormDrawer } from '@/shared/ui';

const schema = z.object({
  firstName: z.string().trim().min(1, 'Required').max(100, 'Max 100 chars'),
  lastName: z.string().trim().min(1, 'Required').max(100, 'Max 100 chars'),
  email: z.string().trim().email('Valid email required').max(200, 'Max 200 chars'),
  dateOfBirth: z.string().min(1, 'Required'),
  roleId: z.string().min(1, 'Access role is required'),
  countryCode: z.string().trim().min(1, 'Required').max(3, 'Max 3 chars'),
  number: z.string().trim().min(5, 'Required').max(20, 'Max 20 chars'),
  address1: z.string().trim().min(1, 'Required').max(256, 'Max 256 chars'),
  address2: z.string().trim().max(256, 'Max 256 chars').optional(),
  city: z.string().trim().min(1, 'Required').max(60, 'Max 60 chars'),
  state: z.string().trim().min(1, 'Required').max(60, 'Max 60 chars'),
  zipCode: z.string().trim().min(1, 'Required').max(6, 'Max 6 chars'),
  country: z.string().trim().min(1, 'Required').max(100, 'Max 100 chars'),
});

const inputCls =
  'w-full rounded-lg border border-hairline bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-aqua-600 focus:outline-none';

export function CreateEmployeeDrawer({ open, onOpenChange }) {
  const { hasAnyPermission } = useAuth();
  const canListRoles = hasAnyPermission([
    PERMISSIONS.ROLE_MANAGE,
    PERMISSIONS.USER_MANAGE,
    PERMISSIONS.EMPLOYEE_MANAGE,
  ]);
  const queryClient = useQueryClient();
  const [createdEmail, setCreatedEmail] = useState('');
  const [serverError, setServerError] = useState('');

  const { data: roleListData, isLoading: rolesLoading } = useQuery({
    queryKey: ['rbac', 'roles', { isActive: true, pageSize: 100 }],
    queryFn: () => getRoleListApi({ isActive: true, pageNumber: 1, pageSize: 100 }),
    enabled: open && canListRoles,
    staleTime: 2 * 60 * 1000,
  });

  const roles = roleListData?.collection || [];

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      roleId: '',
      countryCode: '+91',
      country: 'India',
    },
  });

  const selectedRoleId = watch('roleId');

  useEffect(() => {
    if (!open || roles.length === 0 || selectedRoleId) return;
    const defaultRole =
      roles.find((r) => r.name?.toLowerCase() === 'employee') || roles[0];
    if (defaultRole?.id) {
      setValue('roleId', defaultRole.id);
    }
  }, [open, roles, selectedRoleId, setValue]);

  const mutation = useMutation({
    mutationFn: createEmployeeApi,
    onSuccess: (_res, vars) => {
      setServerError('');
      setCreatedEmail(vars.email);
      queryClient.invalidateQueries({ queryKey: queryKeys.employees.all });
      reset();
    },
    onError: (err) => setServerError(err?.message || 'Unable to onboard employee.'),
  });

  const onSubmit = (v) =>
    mutation.mutate({
      firstName: v.firstName,
      lastName: v.lastName,
      email: v.email,
      dateOfBirth: v.dateOfBirth,
      roleId: v.roleId,
      phone: { countryCode: v.countryCode, number: v.number },
      address: {
        address1: v.address1,
        address2: v.address2 || '',
        city: v.city,
        state: v.state,
        zipCode: v.zipCode,
        country: v.country,
      },
    });

  return (
    <FormDrawer
      open={open}
      onOpenChange={(val) => {
        if (!val) {
          setCreatedEmail('');
          setServerError('');
        }
        onOpenChange(val);
      }}
      title="Onboard New Employee"
      description="Creates employee profile, provisions login, and emails credentials automatically."
    >
      {createdEmail ? (
        <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <div>
              <p className="font-semibold">Employee onboarded successfully</p>
              <p className="mt-1 text-emerald-800">
                Login credentials have been emailed automatically to <span className="font-semibold">{createdEmail}</span>.
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="secondary" onClick={() => setCreatedEmail('')}>Add Another</Button>
            <Button size="sm" onClick={() => onOpenChange(false)}>Done</Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3 text-xs">
          {serverError && <p className="rounded-lg bg-rose-50 px-3 py-2 text-rose-700">{serverError}</p>}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block font-medium text-slate-700">First Name</label>
              <input {...register('firstName')} className={inputCls} />
              {errors.firstName && <p className="mt-0.5 text-[11px] text-rose-600">{errors.firstName.message}</p>}
            </div>
            <div>
              <label className="mb-1 block font-medium text-slate-700">Last Name</label>
              <input {...register('lastName')} className={inputCls} />
              {errors.lastName && <p className="mt-0.5 text-[11px] text-rose-600">{errors.lastName.message}</p>}
            </div>
          </div>
          <div>
            <label className="mb-1 block font-medium text-slate-700">Work Email</label>
            <input type="email" {...register('email')} className={inputCls} />
            {errors.email && <p className="mt-0.5 text-[11px] text-rose-600">{errors.email.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block font-medium text-slate-700">Date of Birth</label>
              <input type="date" {...register('dateOfBirth')} className={inputCls} />
              {errors.dateOfBirth && <p className="mt-0.5 text-[11px] text-rose-600">{errors.dateOfBirth.message}</p>}
            </div>
            <div>
              <label className="mb-1 block font-medium text-slate-700">Access Role</label>
              {canListRoles ? (
                <select {...register('roleId')} className={inputCls} disabled={rolesLoading}>
                  <option value="">{rolesLoading ? 'Loading roles...' : 'Select a role'}</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800">
                  Role.List permission is required to assign a role.
                </p>
              )}
              {errors.roleId && <p className="mt-0.5 text-[11px] text-rose-600">{errors.roleId.message}</p>}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="mb-1 block font-medium text-slate-700">Code</label>
              <input {...register('countryCode')} className={inputCls} />
              {errors.countryCode && <p className="mt-0.5 text-[11px] text-rose-600">{errors.countryCode.message}</p>}
            </div>
            <div className="col-span-2">
              <label className="mb-1 block font-medium text-slate-700">Phone Number</label>
              <input {...register('number')} className={inputCls} />
              {errors.number && <p className="mt-0.5 text-[11px] text-rose-600">{errors.number.message}</p>}
            </div>
          </div>
          <div>
            <label className="mb-1 block font-medium text-slate-700">Address Line 1</label>
            <input {...register('address1')} className={inputCls} />
            {errors.address1 && <p className="mt-0.5 text-[11px] text-rose-600">{errors.address1.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block font-medium text-slate-700">City</label>
              <input {...register('city')} className={inputCls} />
              {errors.city && <p className="mt-0.5 text-[11px] text-rose-600">{errors.city.message}</p>}
            </div>
            <div>
              <label className="mb-1 block font-medium text-slate-700">State</label>
              <input {...register('state')} className={inputCls} />
              {errors.state && <p className="mt-0.5 text-[11px] text-rose-600">{errors.state.message}</p>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block font-medium text-slate-700">ZIP / PIN (max 6)</label>
              <input {...register('zipCode')} className={inputCls} />
              {errors.zipCode && <p className="mt-0.5 text-[11px] text-rose-600">{errors.zipCode.message}</p>}
            </div>
            <div>
              <label className="mb-1 block font-medium text-slate-700">Country</label>
              <input {...register('country')} className={inputCls} />
              {errors.country && <p className="mt-0.5 text-[11px] text-rose-600">{errors.country.message}</p>}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" isLoading={mutation.isPending}>Create Employee</Button>
          </div>
        </form>
      )}
    </FormDrawer>
  );
}
