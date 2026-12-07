import { Building2, Mail, MapPin, Briefcase } from 'lucide-react';
import { EMPLOYEE_ROLE_LABELS } from '@/shared/lib/enums';
import { Card, CardContent, StatusBadge } from '@/shared/ui';

export function ProfileHeaderCard({ employee, isSelf }) {
  const fullName =
    [employee?.firstName, employee?.lastName].filter(Boolean).join(' ') || 'Employee Profile';
  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <Card className="overflow-hidden">
      <CardContent className="bg-aqua-50/40 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-aqua-600 text-lg font-bold text-white shadow-xs">
              {initials || 'JF'}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-lg font-bold text-slate-900">{fullName}</h1>
                {isSelf && <StatusBadge variant="info">Me</StatusBadge>}
                <StatusBadge variant={employee?.isActive ? 'success' : 'neutral'}>
                  {employee?.isActive ? 'Active' : 'Inactive'}
                </StatusBadge>
                {employee?.employeeRole && EMPLOYEE_ROLE_LABELS[employee.employeeRole] && (
                  <StatusBadge variant="neutral">
                    {EMPLOYEE_ROLE_LABELS[employee.employeeRole]}
                  </StatusBadge>
                )}
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                <span className="truncate">{employee?.email || '—'}</span>
              </p>
              {(employee?.designationName || employee?.departmentName || employee?.branchName) && (
                <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-slate-600">
                  {employee.designationName && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 ring-1 ring-slate-200/80">
                      <Briefcase className="h-3 w-3 text-aqua-600" />
                      {employee.designationName}
                    </span>
                  )}
                  {employee.departmentName && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 ring-1 ring-slate-200/80">
                      <Building2 className="h-3 w-3 text-aqua-600" />
                      {employee.departmentName}
                    </span>
                  )}
                  {employee.branchName && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 ring-1 ring-slate-200/80">
                      <MapPin className="h-3 w-3 text-aqua-600" />
                      {employee.branchName}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
