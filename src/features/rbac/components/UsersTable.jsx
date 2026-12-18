import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Power, Search, UserCog } from 'lucide-react';
import {
  assignUserRoleApi,
  getRoleListApi,
  getUserListApi,
  updateUserStatusApi,
} from '@/features/rbac/api/rbac.api';
import { useAuth } from '@/shared/auth/AuthContext';
import { normalizeApiError } from '@/shared/api/errorNormalizer';
import { formatUtcIsoDate } from '@/shared/lib/dateUtils';
import { queryKeys } from '@/shared/lib/queryKeys';
import {
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  DataTable,
  EmployeeAvatar,
  FormDrawer,
  StatusBadge,
} from '@/shared/ui';

const ADMIN_USER_ID = 'c0138cd8-98c8-44c1-aa79-ac489e57d1b5';

export function UsersTable({ canAssignRole = false, canUpdateStatus = false }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [roleIdFilter, setRoleIdFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'inactive'
  const [pageNumber, setPageNumber] = useState(1);
  const pageSize = 15;

  const [assignTarget, setAssignTarget] = useState(null);
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [statusTarget, setStatusTarget] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const { data: rolesData } = useQuery({
    queryKey: queryKeys.rbac.rolesList({ isActive: true, pageSize: 100 }),
    queryFn: () => getRoleListApi({ isActive: true, pageNumber: 1, pageSize: 100 }),
  });

  const roles = rolesData?.collection || [];

  const isActiveParam =
    statusFilter === 'active' ? true : statusFilter === 'inactive' ? false : null;

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.rbac.usersList({
      search,
      roleId: roleIdFilter || null,
      isActive: isActiveParam,
      pageNumber,
      pageSize,
    }),
    queryFn: () =>
      getUserListApi({
        search,
        roleId: roleIdFilter || null,
        isActive: isActiveParam,
        pageNumber,
        pageSize,
      }),
  });

  const assignMutation = useMutation({
    mutationFn: assignUserRoleApi,
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'User role updated successfully.' });
      setAssignTarget(null);
      queryClient.invalidateQueries({ queryKey: queryKeys.rbac.usersRoot });
    },
    onError: (err) => setFeedback({ type: 'error', text: normalizeApiError(err).message }),
  });

  const statusMutation = useMutation({
    mutationFn: updateUserStatusApi,
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'User account status updated.' });
      setStatusTarget(null);
      queryClient.invalidateQueries({ queryKey: queryKeys.rbac.usersRoot });
    },
    onError: (err) => {
      setStatusTarget(null);
      setFeedback({ type: 'error', text: normalizeApiError(err).message });
    },
  });

  const openAssignRole = (u) => {
    setFeedback({ type: '', text: '' });
    setAssignTarget(u);
    setSelectedRoleId(u.roleId || '');
  };

  const columns = [
    {
      header: 'User / Employee',
      cell: ({ row }) => {
        const displayName = row.original.employeeName || row.original.userName || '—';
        const empId = row.original.employeeId;
        return (
          <div className="flex items-center gap-2.5">
            {empId ? (
              <Link to={`/employees/${empId}`} className="shrink-0">
                <EmployeeAvatar employeeId={empId} name={displayName} size="sm" />
              </Link>
            ) : (
              <EmployeeAvatar employeeId={null} name={displayName} size="sm" />
            )}
            <div className="min-w-0">
              {empId ? (
                <Link
                  to={`/employees/${empId}`}
                  className="block truncate font-semibold text-slate-900 hover:text-aqua-700 hover:underline"
                >
                  {displayName}
                </Link>
              ) : (
                <p className="truncate font-semibold text-slate-900">{displayName}</p>
              )}
              <p className="truncate text-[11px] text-slate-400">{row.original.email}</p>
            </div>
          </div>
        );
      },
    },
    {
      header: 'Role',
      cell: ({ row }) => (
        <StatusBadge variant={row.original.roleName ? 'info' : 'neutral'}>
          {row.original.roleName || 'Unassigned'}
        </StatusBadge>
      ),
    },
    {
      header: 'Status',
      cell: ({ row }) => (
        <StatusBadge variant={row.original.isActive ? 'success' : 'neutral'}>
          {row.original.isActive ? 'Active' : 'Suspended'}
        </StatusBadge>
      ),
    },
    {
      header: 'Last Login',
      cell: ({ row }) => (
        <span className="text-xs text-slate-600">
          {row.original.lastLoginAt ? formatUtcIsoDate(row.original.lastLoginAt) : 'Never'}
        </span>
      ),
    },
    ...(canAssignRole || canUpdateStatus
      ? [
          {
            header: 'Actions',
            cell: ({ row }) => {
              const u = row.original;
              const isProtectedAdmin = u.userId?.toLowerCase() === ADMIN_USER_ID;
              const isSelf = user?.userId && u.userId === user.userId;
              return (
                <div className="flex flex-wrap gap-1.5">
                  {canAssignRole && (
                    <Button size="sm" variant="secondary" onClick={() => openAssignRole(u)}>
                      <UserCog className="mr-1 h-3.5 w-3.5" /> Assign Role
                    </Button>
                  )}
                  {canUpdateStatus && !isProtectedAdmin && !isSelf && (
                    <Button
                      size="sm"
                      variant={u.isActive ? 'danger' : 'secondary'}
                      onClick={() => setStatusTarget(u)}
                    >
                      <Power className="mr-1 h-3.5 w-3.5" />
                      {u.isActive ? 'Suspend' : 'Activate'}
                    </Button>
                  )}
                </div>
              );
            },
          },
        ]
      : []),
  ];

  const selectCls =
    'rounded-xl border border-hairline bg-white px-3 py-2 text-xs text-slate-700 focus:border-aqua-600 focus:outline-none';

  return (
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

      <div className="flex flex-wrap items-center gap-2.5">
        <Card className="w-full sm:w-64">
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
                placeholder="Search name, email, username..."
                className="w-full rounded-xl bg-white py-2 pl-9 pr-3 text-xs text-slate-900 focus:outline-none"
              />
            </div>
          </CardContent>
        </Card>

        <select
          value={roleIdFilter}
          onChange={(e) => {
            setPageNumber(1);
            setRoleIdFilter(e.target.value);
          }}
          className={selectCls}
        >
          <option value="">All Roles</option>
          {roles.map((r) => (
            <option key={r.id} value={r.id}>{r.name}</option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setPageNumber(1);
            setStatusFilter(e.target.value);
          }}
          className={selectCls}
        >
          <option value="all">All Statuses</option>
          <option value="active">Active Only</option>
          <option value="inactive">Suspended Only</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        data={data?.collection || []}
        mode="server"
        pageNumber={pageNumber}
        pageSize={pageSize}
        totalRecords={data?.totalRecords ?? 0}
        onPageChange={setPageNumber}
        isLoading={isLoading}
        emptyTitle="No user accounts found"
      />

      <FormDrawer
        open={Boolean(assignTarget)}
        onOpenChange={(v) => !v && setAssignTarget(null)}
        title="Assign Role"
        description={`${assignTarget?.employeeName || assignTarget?.userName} (${assignTarget?.email})`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!selectedRoleId) return;
            assignMutation.mutate({ userId: assignTarget.userId, roleId: selectedRoleId });
          }}
          className="space-y-4"
        >
          <div>
            <label className="text-xs font-medium text-slate-700">Role *</label>
            <select
              value={selectedRoleId}
              onChange={(e) => setSelectedRoleId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-hairline bg-white px-3 py-2 text-xs text-slate-900 focus:border-aqua-600 focus:outline-none"
              required
            >
              <option value="">Select role...</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setAssignTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={assignMutation.isPending}>
              Save Role
            </Button>
          </div>
        </form>
      </FormDrawer>

      <ConfirmDialog
        open={Boolean(statusTarget)}
        onOpenChange={(v) => !v && setStatusTarget(null)}
        onConfirm={() =>
          statusMutation.mutate({ userId: statusTarget.userId, isActive: !statusTarget.isActive })
        }
        isPending={statusMutation.isPending}
        confirmVariant={statusTarget?.isActive ? 'danger' : 'primary'}
        title={statusTarget?.isActive ? 'Suspend User Account?' : 'Activate User Account?'}
        description={
          statusTarget?.isActive
            ? `Suspending "${statusTarget?.email}" will revoke their active refresh tokens and block login.`
            : `Restore login access for "${statusTarget?.email}"?`
        }
        confirmLabel={statusTarget?.isActive ? 'Suspend' : 'Activate'}
      />
    </div>
  );
}
