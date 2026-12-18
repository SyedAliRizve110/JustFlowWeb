import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { FileCheck, Plus, Search } from 'lucide-react';
import { PERMISSIONS } from '@/app/permissions';
import { CreateEmployeeDrawer } from '@/features/directory/components/CreateEmployeeDrawer';
import { DocumentsTab } from '@/features/employees/components/DocumentsTab';
import {
  listBranchesApi,
  listDepartmentsApi,
  listDesignationsApi,
  listEmployeesApi,
  updateEmployeeStatusApi,
} from '@/features/employees/api/employees.api';
import { useAuth } from '@/shared/auth/AuthContext';
import { canAccessEmployeeResource, isSelfEmployee } from '@/shared/auth/ownership';
import { queryKeys } from '@/shared/lib/queryKeys';
import { Button, Card, CardContent, ConfirmDialog, DataTable, EmployeeAvatar, FormDrawer, PageHeader, StatusBadge } from '@/shared/ui';

const PAGE_SIZE = 15;

export function DirectoryPage() {
  const { user, hasPermission } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [designationId, setDesignationId] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [pageNumber, setPageNumber] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [statusTarget, setStatusTarget] = useState(null);
  const [docTarget, setDocTarget] = useState(null);
  const canManageDocs = hasPermission(PERMISSIONS.DOCUMENT_MANAGE);

  const { data: departments = [] } = useQuery({
    queryKey: queryKeys.organization.departmentsList({ pageSize: 100 }),
    queryFn: () => listDepartmentsApi({ pageNumber: 1, pageSize: 100 }),
  });
  const { data: branches = [] } = useQuery({
    queryKey: queryKeys.organization.branchesList({ pageSize: 100 }),
    queryFn: () => listBranchesApi({ pageNumber: 1, pageSize: 100 }),
  });
  const { data: designations = [] } = useQuery({
    queryKey: queryKeys.organization.designationsList({ pageSize: 100 }),
    queryFn: () => listDesignationsApi({ pageNumber: 1, pageSize: 100 }),
  });

  const params = useMemo(() => ({
    search,
    departmentId: departmentId || null,
    branchId: branchId || null,
    designationId: designationId || null,
    isActive: statusFilter === 'all' ? null : statusFilter === 'active',
    pageNumber,
    pageSize: PAGE_SIZE,
  }), [search, departmentId, branchId, designationId, statusFilter, pageNumber]);

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.employees.list(params),
    queryFn: () => listEmployeesApi(params),
  });

  const statusMutation = useMutation({
    mutationFn: updateEmployeeStatusApi,
    onSuccess: () => {
      setStatusTarget(null);
      queryClient.invalidateQueries({ queryKey: queryKeys.employees.all });
    },
  });

  const canCreate = hasPermission(PERMISSIONS.EMPLOYEE_CREATE);
  const canToggleStatus = hasPermission(PERMISSIONS.EMPLOYEE_MANAGE_ANY);

  const columns = [
    {
      header: 'Employee',
      cell: ({ row }) => {
        const emp = row.original;
        const name = [emp.firstName, emp.lastName].filter(Boolean).join(' ');
        const canView = canAccessEmployeeResource({
          targetEmployeeId: emp.id,
          currentEmployeeId: user?.employeeId,
          actionPermission: PERMISSIONS.EMPLOYEE_GET,
          manageAnyPermission: PERMISSIONS.EMPLOYEE_MANAGE_ANY,
          hasPermission,
        });
        return (
          <div className="flex items-center gap-2.5">
            {canView ? (
              <Link to={`/employees/${emp.id}`} className="shrink-0">
                <EmployeeAvatar employeeId={emp.id} name={name} size="sm" />
              </Link>
            ) : (
              <EmployeeAvatar employeeId={emp.id} name={name} size="sm" />
            )}
            <div className="min-w-0">
              {canView ? (
                <Link to={`/employees/${emp.id}`} className="font-semibold text-slate-900 hover:text-aqua-700 hover:underline">{name}</Link>
              ) : (
                <span className="font-semibold text-slate-900">{name}</span>
              )}
              <p className="truncate text-[11px] text-slate-400">{emp.email}</p>
            </div>
          </div>
        );
      },
    },
    { header: 'Department', cell: ({ row }) => row.original.departmentName || '—' },
    { header: 'Branch', cell: ({ row }) => row.original.branchName || '—' },
    { header: 'Designation', cell: ({ row }) => row.original.designationName || '—' },
    {
      header: 'Status',
      cell: ({ row }) => (
        <StatusBadge variant={row.original.isActive ? 'success' : 'neutral'}>
          {row.original.isActive ? 'Active' : 'Inactive'}
        </StatusBadge>
      ),
    },
    ...(canToggleStatus || canManageDocs ? [{
      header: 'Actions',
      cell: ({ row }) => {
        const emp = row.original;
        const isSelf = isSelfEmployee(emp.id, user?.employeeId);
        return (
          <div className="flex flex-wrap gap-1.5">
            {canManageDocs && (
              <Button size="sm" variant="secondary" onClick={() => setDocTarget(emp)}>
                <FileCheck className="mr-1 h-3.5 w-3.5 text-aqua-600" /> Documents
              </Button>
            )}
            {canToggleStatus && !isSelf && (
              <Button size="sm" variant="secondary" onClick={() => setStatusTarget(emp)}>
                {emp.isActive ? 'Deactivate' : 'Activate'}
              </Button>
            )}
          </div>
        );
      },
    }] : []),
  ];

  const selectCls = 'rounded-lg border border-hairline bg-white px-2.5 py-2 text-xs text-slate-700 focus:border-aqua-600 focus:outline-none';

  return (
    <div className="space-y-5">
      <PageHeader
        title="Employee Directory"
        subtitle="Browse team members, onboard new hires, and manage active status."
        actions={canCreate && (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> Onboard Employee
          </Button>
        )}
      />

      <Card>
        <CardContent className="grid grid-cols-1 gap-2.5 p-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setPageNumber(1); setSearch(e.target.value); }}
              placeholder="Search name, email, phone..."
              className="w-full rounded-lg border border-hairline bg-white py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-aqua-600 focus:outline-none"
            />
          </div>
          <select value={departmentId} onChange={(e) => { setPageNumber(1); setDepartmentId(e.target.value); }} className={selectCls}>
            <option value="">All Departments</option>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select value={branchId} onChange={(e) => { setPageNumber(1); setBranchId(e.target.value); }} className={selectCls}>
            <option value="">All Branches</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <select value={designationId} onChange={(e) => { setPageNumber(1); setDesignationId(e.target.value); }} className={selectCls}>
            <option value="">All Designations</option>
            {designations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => { setPageNumber(1); setStatusFilter(e.target.value); }} className={selectCls}>
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </CardContent>
      </Card>

      <DataTable
        mode="server"
        columns={columns}
        data={data?.collection || []}
        isLoading={isLoading}
        pageNumber={pageNumber}
        pageSize={PAGE_SIZE}
        totalRecords={data?.totalRecords ?? 0}
        onPageChange={setPageNumber}
        emptyTitle="No employees match your filters"
      />

      <CreateEmployeeDrawer open={createOpen} onOpenChange={setCreateOpen} />

      <FormDrawer
        open={Boolean(docTarget)}
        onOpenChange={(val) => !val && setDocTarget(null)}
        title={`Documents — ${[docTarget?.firstName, docTarget?.lastName].filter(Boolean).join(' ')}`}
        description="Review, download, and verify employee documents."
        maxWidthClass="sm:max-w-[600px]"
      >
        {docTarget && (
          <DocumentsTab
            employeeId={docTarget.id}
            canUpload={false}
            canDelete={hasPermission(PERMISSIONS.DOCUMENT_MANAGE) || hasPermission(PERMISSIONS.DOCUMENT_DELETE)}
            canVerify={true}
          />
        )}
      </FormDrawer>

      <ConfirmDialog
        open={Boolean(statusTarget)}
        onOpenChange={(val) => !val && setStatusTarget(null)}
        title={statusTarget?.isActive ? 'Deactivate Employee?' : 'Activate Employee?'}
        description={
          statusTarget?.isActive
            ? 'Offboarding this employee will also suspend their login access and revoke active sessions.'
            : 'Reactivate this employee profile?'
        }
        confirmLabel={statusTarget?.isActive ? 'Deactivate' : 'Activate'}
        isPending={statusMutation.isPending}
        onConfirm={() => statusMutation.mutate({ employeeId: statusTarget.id, isActive: !statusTarget.isActive })}
      />
    </div>
  );
}
