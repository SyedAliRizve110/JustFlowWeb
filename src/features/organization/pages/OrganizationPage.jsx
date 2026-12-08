import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Pencil, Plus, Search, Users } from 'lucide-react';
import { PERMISSIONS } from '@/app/permissions';
import { ORG_API } from '@/features/organization/api/organization.api';
import { OrgAssignDrawer } from '@/features/organization/components/OrgAssignDrawer';
import { OrgCrudModal } from '@/features/organization/components/OrgCrudModal';
import { useAuth } from '@/shared/auth/AuthContext';
import { queryKeys } from '@/shared/lib/queryKeys';
import { Button, Card, CardContent, DataTable, PageHeader, StatusBadge } from '@/shared/ui';

const TAB_CONFIG = {
  department: {
    label: 'Departments',
    listPerm: PERMISSIONS.DEPARTMENT_LIST,
    createPerm: PERMISSIONS.DEPARTMENT_CREATE,
    updatePerm: PERMISSIONS.DEPARTMENT_UPDATE,
    assignEmpPerm: PERMISSIONS.DEPARTMENT_ASSIGN_EMPLOYEE,
    assignMgrPerm: PERMISSIONS.DEPARTMENT_ASSIGN_MANAGER,
    listKey: (p) => queryKeys.organization.departmentsList(p),
  },
  designation: {
    label: 'Designations',
    listPerm: PERMISSIONS.DESIGNATION_LIST,
    createPerm: PERMISSIONS.DESIGNATION_CREATE,
    updatePerm: PERMISSIONS.DESIGNATION_UPDATE,
    assignEmpPerm: PERMISSIONS.DESIGNATION_ASSIGN_DESIGNATION,
    assignMgrPerm: null,
    listKey: (p) => queryKeys.organization.designationsList(p),
  },
  branch: {
    label: 'Branches',
    listPerm: PERMISSIONS.BRANCH_LIST,
    createPerm: PERMISSIONS.BRANCH_CREATE,
    updatePerm: PERMISSIONS.BRANCH_UPDATE,
    assignEmpPerm: PERMISSIONS.BRANCH_ASSIGN_EMPLOYEE,
    assignMgrPerm: PERMISSIONS.BRANCH_ASSIGN_MANAGER,
    listKey: (p) => queryKeys.organization.branchesList(p),
  },
};

export function OrganizationPage() {
  const { hasPermission } = useAuth();
  const availableTabs = Object.keys(TAB_CONFIG).filter((k) => hasPermission(TAB_CONFIG[k].listPerm));
  const [activeTab, setActiveTab] = useState(() => availableTabs[0] || 'department');
  const [search, setSearch] = useState('');
  const [pageNumber, setPageNumber] = useState(1);
  const pageSize = 15;
  const [crudState, setCrudState] = useState({ open: false, item: null });
  const [assignItem, setAssignItem] = useState(null);

  const cfg = TAB_CONFIG[activeTab];
  const { data, isLoading } = useQuery({
    queryKey: cfg.listKey({ search, pageNumber, pageSize }),
    queryFn: () => ORG_API[activeTab].list({ search, pageNumber, pageSize }),
    enabled: availableTabs.includes(activeTab),
  });

  const canCreate = hasPermission(cfg.createPerm);
  const canUpdate = hasPermission(cfg.updatePerm);
  const canAssignEmp = hasPermission(cfg.assignEmpPerm);
  const canAssignMgr = cfg.assignMgrPerm ? hasPermission(cfg.assignMgrPerm) : false;

  const columns = [
    {
      header: 'Name',
      cell: ({ row }) => (
        <div>
          <p className="font-semibold text-slate-900">{row.original.name}</p>
          <p className="text-[11px] text-slate-400">
            {row.original.branchCode || row.original.description || '—'}
          </p>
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
          {canUpdate && (
            <Button size="sm" variant="secondary" onClick={() => setCrudState({ open: true, item: row.original })}>
              <Pencil className="mr-1 h-3.5 w-3.5" /> Edit
            </Button>
          )}
          <Button size="sm" variant="secondary" onClick={() => setAssignItem(row.original)}>
            <Users className="mr-1 h-3.5 w-3.5" /> Members
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Organization Structure"
        subtitle="Manage branches, departments, designations, managers, and team assignments."
        actions={canCreate && (
          <Button onClick={() => setCrudState({ open: true, item: null })}>
            <Plus className="mr-1.5 h-4 w-4" /> New {cfg.label.slice(0, -1)}
          </Button>
        )}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-3">
        <div className="flex gap-2">
          {availableTabs.map((key) => (
            <Button
              key={key}
              size="sm"
              variant={activeTab === key ? 'primary' : 'secondary'}
              onClick={() => { setSearch(''); setPageNumber(1); setActiveTab(key); }}
            >
              {TAB_CONFIG[key].label}
            </Button>
          ))}
        </div>
        <Card className="w-full sm:w-64">
          <CardContent className="p-0">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => { setPageNumber(1); setSearch(e.target.value); }}
                placeholder={`Search ${cfg.label.toLowerCase()}...`}
                className="w-full rounded-xl bg-white py-2 pl-9 pr-3 text-xs text-slate-900 focus:outline-none"
              />
            </div>
          </CardContent>
        </Card>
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
        emptyTitle={`No ${cfg.label.toLowerCase()} found`}
      />

      <OrgCrudModal
        type={activeTab}
        item={crudState.item}
        open={crudState.open}
        onOpenChange={(open) => setCrudState((s) => ({ ...s, open }))}
      />

      <OrgAssignDrawer
        type={activeTab}
        item={assignItem}
        open={Boolean(assignItem)}
        onOpenChange={(open) => !open && setAssignItem(null)}
        canAssignEmp={canAssignEmp}
        canAssignMgr={canAssignMgr}
      />
    </div>
  );
}
