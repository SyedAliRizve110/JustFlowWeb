import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ORG_API } from '@/features/organization/api/organization.api';
import { queryKeys } from '@/shared/lib/queryKeys';
import { Button, ConfirmDialog, FormDrawer, SkeletonLine } from '@/shared/ui';

const inputCls =
  'w-full rounded-lg border border-hairline bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-aqua-600 focus:outline-none';

export function OrgCrudModal({ type, item, open, onOpenChange }) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(item?.id);
  const [name, setName] = useState('');
  const [branchCode, setBranchCode] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [address, setAddress] = useState({ address1: '', address2: '', city: '', state: '', zipCode: '', country: 'India' });
  const [pendingPayload, setPendingPayload] = useState(null);
  const [error, setError] = useState('');

  const { data: branchDetail, isLoading: loadingBranch } = useQuery({
    queryKey: queryKeys.organization.branchDetail(item?.id),
    queryFn: () => ORG_API.branch.get(item.id),
    enabled: open && type === 'branch' && isEdit,
  });

  useEffect(() => {
    if (!open) return;
    setError('');
    const src = type === 'branch' && isEdit ? branchDetail || item : item;
    setName(src?.name || '');
    setBranchCode(src?.branchCode || '');
    setDescription(src?.description || '');
    setIsActive(src?.isActive ?? true);
    setAddress({
      id: src?.address?.id,
      address1: src?.address?.address1 || '',
      address2: src?.address?.address2 || '',
      city: src?.address?.city || '',
      state: src?.address?.state || '',
      zipCode: src?.address?.zipCode || '',
      country: src?.address?.country || 'India',
    });
  }, [open, type, isEdit, item, branchDetail]);

  const mutation = useMutation({
    mutationFn: (payload) => (isEdit ? ORG_API[type].update(payload) : ORG_API[type].create(payload)),
    onSuccess: () => {
      setPendingPayload(null);
      queryClient.invalidateQueries({ queryKey: queryKeys.organization[`${type}esRoot`] || queryKeys.organization[`${type}sRoot`] });
      onOpenChange(false);
    },
    onError: (err) => {
      setPendingPayload(null);
      setError(err?.message || 'Save failed.');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return setError('Name is required.');
    const payload =
      type === 'branch'
        ? isEdit
          ? { id: item.id, name: name.trim(), branchCode: branchCode.trim(), isActive, address }
          : { name: name.trim(), branchCode: branchCode.trim(), address }
        : isEdit
          ? { id: item.id, name: name.trim(), description: description.trim(), isActive, ...(type === 'department' ? { managerId: item.managerId ?? null } : {}) }
          : { name: name.trim(), description: description.trim(), isActive };

    if (isEdit) {
      setPendingPayload(payload);
      return;
    }
    mutation.mutate(payload);
  };

  const label = type === 'branch' ? 'Branch' : type === 'department' ? 'Department' : 'Designation';

  return (
    <>
      <FormDrawer open={open} onOpenChange={onOpenChange} title={`${isEdit ? 'Edit' : 'Create'} ${label}`}>
      {type === 'branch' && isEdit && loadingBranch ? (
        <div className="space-y-2"><SkeletonLine className="h-8 w-full" /><SkeletonLine className="h-8 w-full" /></div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-rose-700">{error}</p>}
          <div>
            <label className="mb-1 block font-medium text-slate-700">{label} Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
          </div>
          {type === 'branch' ? (
            <>
              <div>
                <label className="mb-1 block font-medium text-slate-700">Branch Code</label>
                <input value={branchCode} onChange={(e) => setBranchCode(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-700">Address Line 1</label>
                <input value={address.address1} onChange={(e) => setAddress({ ...address, address1: e.target.value })} className={inputCls} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input placeholder="City" value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} className={inputCls} />
                <input placeholder="State" value={address.state} onChange={(e) => setAddress({ ...address, state: e.target.value })} className={inputCls} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input placeholder="ZIP" maxLength={6} value={address.zipCode} onChange={(e) => setAddress({ ...address, zipCode: e.target.value })} className={inputCls} />
                <input placeholder="Country" value={address.country} onChange={(e) => setAddress({ ...address, country: e.target.value })} className={inputCls} />
              </div>
            </>
          ) : (
            <div>
              <label className="mb-1 block font-medium text-slate-700">Description</label>
              <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className={inputCls} />
            </div>
          )}
          {(isEdit || type !== 'branch') && (
            <label className="flex items-center gap-2 text-slate-700">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              Active
            </label>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" isLoading={mutation.isPending}>{isEdit ? 'Save Changes' : `Create ${label}`}</Button>
          </div>
        </form>
      )}
      </FormDrawer>

      <ConfirmDialog
        open={Boolean(pendingPayload)}
        onOpenChange={(v) => !v && setPendingPayload(null)}
        title="Are you sure?"
        description={`Save these changes to ${label.toLowerCase()} "${name.trim()}"?`}
        confirmLabel="Yes, Save Changes"
        isPending={mutation.isPending}
        onConfirm={() => pendingPayload && mutation.mutate(pendingPayload)}
      />
    </>
  );
}
