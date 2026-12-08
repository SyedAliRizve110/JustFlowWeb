import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Pencil, Plus, Power, Search, Shield } from 'lucide-react';
import { PERMISSIONS } from '@/app/permissions';
import {
  createRoleApi,
  getRoleListApi,
  updateRoleApi,
  updateRoleStatusApi,
} from '@/features/rbac/api/rbac.api';
import { RolePermissionMatrix } from '@/features/rbac/components/RolePermissionMatrix';
import { UsersTable } from '@/features/rbac/components/UsersTable';
import { useAuth } from '@/shared/auth/AuthContext';
import { normalizeApiError } from '@/shared/api/errorNormalizer';
import { queryKeys } from '@/shared/lib/queryKeys';
import {
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  DataTable,
  FormDrawer,
  PageHeader,
  StatusBadge,
} from '@/shared/ui';

export function RolesPermissionsPage() {
  const { hasPermission } = useAuth();
  const queryClient = useQueryClient();

  const canRoles = hasPermission(PERMISSIONS.ROLE_LIST);
  const canUsers = hasPermission(PERMISSIONS.USER_LIST);
  const canCreateRole = hasPermission(PERMISSIONS.ROLE_CREATE);
  const canUpdateRole = hasPermission(PERMISSIONS.ROLE_UPDATE);
  const canRoleStatus = hasPermission(PERMISSIONS.ROLE_STATUS);
  const canRoleGet = hasPermission(PERMISSIONS.ROLE_GET);
  const canAssignPerm = hasPermission(PERMISSIONS.ROLE_ASSIGN_PERMISSION);
  const canAssignUser = hasPermission(PERMISSIONS.ROLE_ASSIGN_USER);
  const canUserStatus = hasPermission(PERMISSIONS.USER_STATUS);

  const tabs = [
    ...(canRoles ? [{ key: 'roles', label: 'Roles & Permissions' }] : []),
    ...(canUsers ? [{ key: 'users', label: 'User Directory' }] : []),
  ];

  const [activeTab, setActiveTab] = useState(() => tabs[0]?.key || 'roles');

  // ── Roles state ──
  const [search, setSearch] = useState('');
  const [isActiveFilter, setIsActiveFilter] = useState(true);
  const [pageNumber, setPageNumber] = useState(1);
  const pageSize = 15;

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [statusTarget, setStatusTarget] = useState(null);
  const [matrixRole, setMatrixRole] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [drawerError, setDrawerError] = useState('');

  const { data: roleData, isLoading: rolesLoading } = useQuery({
    queryKey: queryKeys.rbac.rolesList({ search, isActive: isActiveFilter, pageNumber, pageSize }),
    queryFn: () => getRoleListApi({ search, isActive: isActiveFilter, pageNumber, pageSize }),
    enabled: activeTab === 'roles' && canRoles,
  });

  const saveMutation = useMutation({
    mutationFn: (payload) => (editing ? updateRoleApi(payload) : createRoleApi(payload)),
    onSuccess: () => {
      setDrawerError('');
      setFeedback({ type: 'success', text: editing ? 'Role updated.' : 'Role created.' });
      setDrawerOpen(false);
      queryClient.invalidateQueries({ queryKey: queryKeys.rbac.rolesRoot });
    },
    onError: (err) => setDrawerError(normalizeApiError(err).message),
  });

  const statusMutation = useMutation({
    mutationFn: updateRoleStatusApi,
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Role status updated.' });
      setStatusTarget(null);
      queryClient.invalidateQueries({ queryKey: queryKeys.rbac.rolesRoot });
    },
    onError: (err) => {
      setStatusTarget(null);
      setFeedback({ type: 'error', text: normalizeApiError(err).message });
    },
  });

  const openCreate = () => {
    setDrawerError('');
    setEditing(null);
    setName('');
    setDescription('');
    setIsActive(true);
    setDrawerOpen(true);
  };

  const openEdit = (item) => {
    setDrawerError('');
    setEditing(item);
    setName(item.name || '');
    setDescription(item.description || '');
    setIsActive(Boolean(item.isActive));
    setDrawerOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setDrawerError('Role name is required.');
      return;
    }
    saveMutation.mutate({
      ...(editing ? { id: editing.id, isActive } : {}),
      name,
      description,
    });
  };

  const roleColumns = [
    {
      header: 'Role Name',
      cell: ({ row }) => (
        <div>
          <p className="font-semibold text-slate-900">{row.original.name}</p>
          <p className="text-[11px] text-slate-400">{row.original.description || '—'}</p>
        </div>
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
    {
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex flex-wrap gap-1.5">
          {(canRoleGet || canAssignPerm) && (
            <Button size="sm" variant="secondary" onClick={() => setMatrixRole(row.original)}>
              <KeyRound className="mr-1 h-3.5 w-3.5 text-aqua-600" /> Permissions
            </Button>
          )}
          {canUpdateRole && (
            <Button size="sm" variant="secondary" onClick={() => openEdit(row.original)}>
              <Pencil className="mr-1 h-3.5 w-3.5" /> Edit
            </Button>
          )}
          {canRoleStatus && (
            <Button
              size="sm"
              variant={row.original.isActive ? 'danger' : 'secondary'}
              onClick={() => setStatusTarget(row.original)}
            >
              <Power className="mr-1 h-3.5 w-3.5" />
              {row.original.isActive ? 'Deactivate' : 'Activate'}
            </Button>
          )}
        </div>
      ),
    },
  ];

  const inputCls =
    'mt-1 w-full rounded-lg border border-hairline bg-white px-3 py-2 text-xs text-slate-900 focus:border-aqua-600 focus:outline-none';

  return (
    <div className="space-y-5">
      <PageHeader
        title="Roles & Access Control"
        subtitle="Configure role permissions and manage user account access."
        icon={Shield}
      />

      <div className="flex flex-wrap gap-2 border-b border-hairline pb-3">
        {tabs.map((tab) => (
          <Button
            key={tab.key}
            size="sm"
            variant={activeTab === tab.key ? 'primary' : 'secondary'}
            onClick={() => {
              setFeedback({ type: '', text: '' });
              setActiveTab(tab.key);
            }}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {activeTab === 'roles' && canRoles && (
        <div className="space-y-4">
          {feedback.text && (
            <div
              className={`rounded-xl border px-3 py-2 text-xs ${
                feedback.type === 'error'
                  ? 'border-red-200 bg-red-50 text-red-700'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-700'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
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
                      placeholder="Search roles..."
                      className="w-full rounded-xl bg-white py-2 pl-9 pr-3 text-xs text-slate-900 focus:outline-none"
                    />
                  </div>
                </CardContent>
              </Card>

              <select
                value={String(isActiveFilter)}
                onChange={(e) => {
                  setPageNumber(1);
                  setIsActiveFilter(e.target.value === 'true');
                }}
                className="rounded-xl border border-hairline bg-white px-3 py-2 text-xs text-slate-700 focus:border-aqua-600 focus:outline-none"
              >
                <option value="true">Active Roles</option>
                <option value="false">Inactive Roles</option>
              </select>
            </div>

            {canCreateRole && (
              <Button onClick={openCreate}>
                <Plus className="mr-1.5 h-4 w-4" /> New Role
              </Button>
            )}
          </div>

          <DataTable
            columns={roleColumns}
            data={roleData?.collection || []}
            mode="server"
            pageNumber={pageNumber}
            pageSize={pageSize}
            totalRecords={roleData?.totalRecords ?? 0}
            onPageChange={setPageNumber}
            isLoading={rolesLoading}
            emptyTitle="No roles found"
          />
        </div>
      )}

      {activeTab === 'users' && canUsers && (
        <UsersTable canAssignRole={canAssignUser} canUpdateStatus={canUserStatus} />
      )}

      <FormDrawer
        open={drawerOpen}
        onOpenChange={(v) => !v && setDrawerOpen(false)}
        title={editing ? 'Edit Role' : 'Create Role'}
        description="Define a security role for grouping permissions."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {drawerError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {drawerError}
            </div>
          )}
          <div>
            <label className="text-xs font-medium text-slate-700">Role Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., HR Manager"
              className={inputCls}
              required
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what this role can access..."
              className={inputCls}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={saveMutation.isPending}>
              {editing ? 'Save Changes' : 'Create Role'}
            </Button>
          </div>
        </form>
      </FormDrawer>

      <ConfirmDialog
        open={Boolean(statusTarget)}
        onOpenChange={(v) => !v && setStatusTarget(null)}
        onConfirm={() =>
          statusMutation.mutate({ id: statusTarget.id, isActive: !statusTarget.isActive })
        }
        isPending={statusMutation.isPending}
        confirmVariant={statusTarget?.isActive ? 'danger' : 'primary'}
        title={`${statusTarget?.isActive ? 'Deactivate' : 'Activate'} Role`}
        description={`Are you sure you want to ${statusTarget?.isActive ? 'deactivate' : 'activate'} "${statusTarget?.name}"?`}
        confirmLabel={statusTarget?.isActive ? 'Deactivate' : 'Activate'}
      />

      <RolePermissionMatrix
        role={matrixRole}
        open={Boolean(matrixRole)}
        onClose={() => setMatrixRole(null)}
        canAssign={canAssignPerm}
      />
    </div>
  );
}
