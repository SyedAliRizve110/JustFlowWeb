import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Info, ShieldCheck } from 'lucide-react';
import {
  getPermissionListApi,
  getRoleDetailApi,
  syncRolePermissionsApi,
} from '@/features/rbac/api/rbac.api';
import { normalizeApiError } from '@/shared/api/errorNormalizer';
import { queryKeys } from '@/shared/lib/queryKeys';
import { Button, FormDrawer, SkeletonCard } from '@/shared/ui';

export function RolePermissionMatrix({ role, open, onClose, canAssign = false }) {
  const queryClient = useQueryClient();
  const [selectedIds, setSelectedIds] = useState([]);
  const [search, setSearch] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const { data: permData, isLoading: loadingPerms } = useQuery({
    queryKey: queryKeys.rbac.permissionsList({ pageSize: 200 }),
    queryFn: () => getPermissionListApi({ pageNumber: 1, pageSize: 200 }),
    enabled: open,
  });

  const { data: roleDetail, isLoading: loadingRole } = useQuery({
    queryKey: queryKeys.rbac.roleDetail(role?.id),
    queryFn: () => getRoleDetailApi(role.id),
    enabled: open && Boolean(role?.id),
  });

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    setSearch('');
  }, [open, role?.id]);

  useEffect(() => {
    if (roleDetail?.permissions) {
      setSelectedIds(roleDetail.permissions.map((p) => p.id));
    }
  }, [roleDetail]);

  const syncMutation = useMutation({
    mutationFn: syncRolePermissionsApi,
    onSuccess: () => {
      setErrorMsg('');
      queryClient.invalidateQueries({ queryKey: queryKeys.rbac.roleDetail(role.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.rbac.rolesRoot });
      onClose();
    },
    onError: (err) => setErrorMsg(normalizeApiError(err).message),
  });

  const allPermissions = permData?.collection || [];

  const groupedPermissions = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = q
      ? allPermissions.filter(
          (p) =>
            p.name?.toLowerCase().includes(q) ||
            p.description?.toLowerCase().includes(q)
        )
      : allPermissions;

    const groups = new Map();
    filtered.forEach((p) => {
      const prefix = (p.name || 'Other').split('.')[0];
      if (!groups.has(prefix)) groups.set(prefix, []);
      groups.get(prefix).push(p);
    });
    return Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [allPermissions, search]);

  const togglePermission = (id) => {
    if (!canAssign) return;
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleGroup = (items) => {
    if (!canAssign) return;
    const itemIds = items.map((i) => i.id);
    const allChecked = itemIds.every((id) => selectedIds.includes(id));
    if (allChecked) {
      setSelectedIds((prev) => prev.filter((id) => !itemIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...itemIds])));
    }
  };

  const handleSave = () => {
    if (!role?.id) return;
    syncMutation.mutate({ roleId: role.id, permissionIds: selectedIds });
  };

  return (
    <FormDrawer
      open={open}
      onOpenChange={(v) => !v && onClose()}
      title={`Permissions — ${role?.name || ''}`}
      description="Pre-hydrated from current role assignments. Saves atomically."
      maxWidthClass="sm:max-w-[600px]"
      footer={
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500">
            {selectedIds.length} of {allPermissions.length} selected
          </span>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            {canAssign && (
              <Button
                type="button"
                isLoading={syncMutation.isPending}
                onClick={handleSave}
              >
                <ShieldCheck className="mr-1.5 h-4 w-4" /> Save Permissions
              </Button>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex items-start gap-2 rounded-xl border border-aqua-200 bg-aqua-50/60 p-3 text-xs text-aqua-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-aqua-600" />
          <span>
            Updated permissions take effect for affected users on their next token refresh or login.
          </span>
        </div>

        {errorMsg && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {errorMsg}
          </div>
        )}

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter permissions by name or description..."
          className="w-full rounded-lg border border-hairline bg-white px-3 py-2 text-xs text-slate-900 focus:border-aqua-600 focus:outline-none"
        />

        {loadingPerms || loadingRole ? (
          <SkeletonCard lines={6} />
        ) : (
          <div className="space-y-3">
            {groupedPermissions.map(([group, items]) => {
              const allChecked = items.every((i) => selectedIds.includes(i.id));
              return (
                <div key={group} className="rounded-xl border border-hairline bg-white p-3">
                  <div className="mb-2 flex items-center justify-between border-b border-hairline pb-2">
                    <span className="text-xs font-semibold text-slate-900">{group}</span>
                    {canAssign && (
                      <button
                        type="button"
                        onClick={() => toggleGroup(items)}
                        className="text-[11px] font-medium text-aqua-700 hover:underline"
                      >
                        {allChecked ? 'Clear Group' : 'Select All'}
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {items.map((perm) => {
                      const checked = selectedIds.includes(perm.id);
                      return (
                        <label
                          key={perm.id}
                          className={`flex cursor-pointer items-start gap-2 rounded-lg border px-2.5 py-2 text-xs transition ${
                            checked
                              ? 'border-aqua-300 bg-aqua-50/50'
                              : 'border-hairline bg-slate-50/40 hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={!canAssign}
                            onChange={() => togglePermission(perm.id)}
                            className="mt-0.5 h-3.5 w-3.5 rounded border-hairline text-aqua-600 focus:ring-aqua-500"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-900">{perm.name}</p>
                            {perm.description && (
                              <p className="text-[11px] text-slate-500">{perm.description}</p>
                            )}
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </FormDrawer>
  );
}
