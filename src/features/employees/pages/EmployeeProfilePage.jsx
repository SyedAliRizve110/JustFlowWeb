import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { PERMISSIONS } from '@/app/permissions';
import { BankDetailsTab } from '@/features/employees/components/BankDetailsTab';
import { DocumentsTab } from '@/features/employees/components/DocumentsTab';
import { EducationTab } from '@/features/employees/components/EducationTab';
import { OverviewTab } from '@/features/employees/components/OverviewTab';
import { ProfileHeaderCard } from '@/features/employees/components/ProfileHeaderCard';
import { WorkHistoryTab } from '@/features/employees/components/WorkHistoryTab';
import { useEmployeeDetails } from '@/features/employees/hooks/useEmployeeProfile';
import { useAuth } from '@/shared/auth/AuthContext';
import { canAccessEmployeeResource, isSelfEmployee } from '@/shared/auth/ownership';
import { Card, CardContent, EmptyState, SkeletonCard } from '@/shared/ui';

export function EmployeeProfilePage() {
  const { employeeId: routeEmployeeId } = useParams();
  const { user, hasPermission } = useAuth();
  const targetEmployeeId = routeEmployeeId || user?.employeeId;
  const isSelf = isSelfEmployee(targetEmployeeId, user?.employeeId);

  const canViewOverview = canAccessEmployeeResource({
    targetEmployeeId,
    currentEmployeeId: user?.employeeId,
    actionPermission: PERMISSIONS.EMPLOYEE_GET,
    manageAnyPermission: PERMISSIONS.EMPLOYEE_MANAGE_ANY,
    hasPermission,
  });

  const tabs = useMemo(() => {
    const list = [];
    if (canViewOverview) list.push({ id: 'overview', label: 'Overview' });
    if (
      canAccessEmployeeResource({
        targetEmployeeId,
        currentEmployeeId: user?.employeeId,
        actionPermission: PERMISSIONS.EMPLOYEE_BANK_GET,
        manageAnyPermission: PERMISSIONS.EMPLOYEE_BANK_MANAGE_ANY,
        hasPermission,
      })
    ) {
      list.push({ id: 'bank', label: 'Bank Details' });
    }
    if (
      canAccessEmployeeResource({
        targetEmployeeId,
        currentEmployeeId: user?.employeeId,
        actionPermission: PERMISSIONS.EMPLOYEE_EDUCATION_GET,
        manageAnyPermission: PERMISSIONS.EMPLOYEE_EDUCATION_MANAGE_ANY,
        hasPermission,
      })
    ) {
      list.push({ id: 'education', label: 'Education' });
    }
    if (
      canAccessEmployeeResource({
        targetEmployeeId,
        currentEmployeeId: user?.employeeId,
        actionPermission: PERMISSIONS.WORK_HISTORY_GET,
        manageAnyPermission: PERMISSIONS.EMPLOYEE_WORK_HISTORY_MANAGE_ANY,
        hasPermission,
      })
    ) {
      list.push({ id: 'work', label: 'Work History' });
    }
    if (
      canAccessEmployeeResource({
        targetEmployeeId,
        currentEmployeeId: user?.employeeId,
        actionPermission: PERMISSIONS.DOCUMENT_GET,
        manageAnyPermission: PERMISSIONS.DOCUMENT_MANAGE,
        hasPermission,
      })
    ) {
      list.push({ id: 'documents', label: 'Documents' });
    }
    return list;
  }, [canViewOverview, hasPermission, targetEmployeeId, user?.employeeId]);

  const [activeTab, setActiveTab] = useState('overview');
  const currentTab = tabs.some((t) => t.id === activeTab) ? activeTab : tabs[0]?.id;

  const { data: employee, isLoading, isError, error } = useEmployeeDetails(
    targetEmployeeId,
    canViewOverview
  );

  if (!targetEmployeeId || tabs.length === 0) {
    return (
      <EmptyState
        title="Profile access restricted"
        description="You do not have permission to view this employee profile."
      />
    );
  }

  if (canViewOverview && isLoading) {
    return (
      <div className="space-y-4">
        <SkeletonCard lines={3} />
        <SkeletonCard lines={5} />
      </div>
    );
  }

  if (canViewOverview && isError) {
    return (
      <Card>
        <CardContent className="p-4 text-xs text-rose-700">
          {error?.message || 'Unable to load employee profile.'}
        </CardContent>
      </Card>
    );
  }

  const access = (actionPermission, manageAnyPermission) =>
    canAccessEmployeeResource({
      targetEmployeeId,
      currentEmployeeId: user?.employeeId,
      actionPermission,
      manageAnyPermission,
      hasPermission,
    });

  return (
    <div className="space-y-5">
      {employee && <ProfileHeaderCard employee={employee} isSelf={isSelf} />}

      <nav
        aria-label="Profile sections"
        className="flex gap-1.5 overflow-x-auto border-b border-hairline pb-2"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              currentTab === tab.id
                ? 'bg-aqua-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {currentTab === 'overview' && employee && (
        <OverviewTab
          employee={employee}
          canEdit={access(PERMISSIONS.EMPLOYEE_UPDATE, PERMISSIONS.EMPLOYEE_MANAGE_ANY)}
        />
      )}
      {currentTab === 'bank' && (
        <BankDetailsTab
          employeeId={targetEmployeeId}
          canCreate={access(PERMISSIONS.EMPLOYEE_BANK_CREATE, PERMISSIONS.EMPLOYEE_BANK_MANAGE_ANY)}
          canEdit={access(PERMISSIONS.EMPLOYEE_BANK_UPDATE, PERMISSIONS.EMPLOYEE_BANK_MANAGE_ANY)}
        />
      )}
      {currentTab === 'education' && (
        <EducationTab
          employeeId={targetEmployeeId}
          canCreate={access(PERMISSIONS.EMPLOYEE_EDUCATION_CREATE, PERMISSIONS.EMPLOYEE_EDUCATION_MANAGE_ANY)}
          canEdit={access(PERMISSIONS.EMPLOYEE_EDUCATION_UPDATE, PERMISSIONS.EMPLOYEE_EDUCATION_MANAGE_ANY)}
        />
      )}
      {currentTab === 'work' && (
        <WorkHistoryTab
          employeeId={targetEmployeeId}
          canCreate={access(PERMISSIONS.WORK_HISTORY_CREATE, PERMISSIONS.EMPLOYEE_WORK_HISTORY_MANAGE_ANY)}
          canEdit={access(PERMISSIONS.WORK_HISTORY_UPDATE, PERMISSIONS.EMPLOYEE_WORK_HISTORY_MANAGE_ANY)}
        />
      )}
      {currentTab === 'documents' && (
        <DocumentsTab
          employeeId={targetEmployeeId}
          canUpload={access(PERMISSIONS.DOCUMENT_UPLOAD, PERMISSIONS.DOCUMENT_MANAGE)}
          canDelete={hasPermission(PERMISSIONS.DOCUMENT_MANAGE) || hasPermission(PERMISSIONS.DOCUMENT_DELETE)}
          canVerify={hasPermission(PERMISSIONS.DOCUMENT_MANAGE)}
        />
      )}
    </div>
  );
}
