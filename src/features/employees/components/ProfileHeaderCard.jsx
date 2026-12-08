import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Briefcase, Building2, Camera, Mail, MapPin, Trash2 } from 'lucide-react';
import { PERMISSIONS } from '@/app/permissions';
import { updateEmployeeStatusApi } from '@/features/employees/api/employees.api';
import {
  deleteProfilePictureApi,
  getProfilePictureApi,
  uploadProfilePictureApi,
} from '@/features/employees/api/profilePicture.api';
import { useAuth } from '@/shared/auth/AuthContext';
import { normalizeApiError } from '@/shared/api/errorNormalizer';
import { EMPLOYEE_ROLE_LABELS } from '@/shared/lib/enums';
import { queryKeys } from '@/shared/lib/queryKeys';
import { Button, Card, CardContent, ConfirmDialog, EmployeeAvatar, StatusBadge } from '@/shared/ui';

const ALLOWED_AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export function ProfileHeaderCard({ employee, isSelf }) {
  const { hasPermission } = useAuth();
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [photoError, setPhotoError] = useState('');

  const canToggleStatus = Boolean(employee?.id) && !isSelf && hasPermission(PERMISSIONS.EMPLOYEE_UPDATE);
  const canUploadPhoto =
    Boolean(employee?.id) &&
    hasPermission(PERMISSIONS.PROFILE_PICTURE_UPLOAD) &&
    (isSelf || hasPermission(PERMISSIONS.DOCUMENT_MANAGE));

  const { data: profilePic } = useQuery({
    queryKey: queryKeys.employees.profilePicture(employee?.id),
    queryFn: () => getProfilePictureApi(employee.id),
    enabled: Boolean(employee?.id),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const uploadPhotoMutation = useMutation({
    mutationFn: uploadProfilePictureApi,
    onSuccess: () => {
      setPhotoError('');
      queryClient.invalidateQueries({ queryKey: queryKeys.employees.profilePicture(employee.id) });
    },
    onError: (err) => setPhotoError(normalizeApiError(err).message),
  });

  const deletePhotoMutation = useMutation({
    mutationFn: deleteProfilePictureApi,
    onSuccess: () => {
      setPhotoError('');
      queryClient.invalidateQueries({ queryKey: queryKeys.employees.profilePicture(employee.id) });
    },
    onError: (err) => setPhotoError(normalizeApiError(err).message),
  });

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (!file) return;
    if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
      setPhotoError('Only JPG, PNG, or WebP images are allowed.');
      return;
    }
    if (file.size === 0 || file.size > MAX_AVATAR_BYTES) {
      setPhotoError('Profile picture must be between 1 byte and 2 MB.');
      return;
    }
    setPhotoError('');
    uploadPhotoMutation.mutate({ employeeId: employee.id, file });
  };

  const statusMutation = useMutation({
    mutationFn: updateEmployeeStatusApi,
    onSuccess: () => {
      setConfirmOpen(false);
      queryClient.invalidateQueries({ queryKey: queryKeys.employees.all });
    },
  });
  const fullName =
    [employee?.firstName, employee?.lastName].filter(Boolean).join(' ') || 'Employee Profile';

  return (
    <Card className="overflow-hidden">
      <CardContent className="bg-aqua-50/40 p-5">
        {photoError && (
          <div role="alert" className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {photoError}
          </div>
        )}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              <EmployeeAvatar
                employeeId={employee?.id}
                name={fullName}
                size="xl"
                variant="solid"
              />
              {canUploadPhoto && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoSelect}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadPhotoMutation.isPending}
                    onClick={() => fileInputRef.current?.click()}
                    title="Upload profile picture"
                    aria-label="Upload profile picture"
                    className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border border-white bg-aqua-600 text-white shadow-sm hover:bg-aqua-700 disabled:opacity-50"
                  >
                    <Camera className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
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
          <div className="flex flex-wrap items-center gap-2">
            {canUploadPhoto && profilePic?.url && (
              <Button
                size="sm"
                variant="ghost"
                isLoading={deletePhotoMutation.isPending}
                onClick={() => deletePhotoMutation.mutate(employee.id)}
              >
                <Trash2 className="mr-1 h-3.5 w-3.5 text-rose-600" /> Remove Photo
              </Button>
            )}
            {canToggleStatus && (
              <Button size="sm" variant="secondary" onClick={() => setConfirmOpen(true)}>
                {employee?.isActive ? 'Deactivate' : 'Activate'}
              </Button>
            )}
          </div>
        </div>
      </CardContent>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={employee?.isActive ? 'Deactivate Employee?' : 'Activate Employee?'}
        description={
          employee?.isActive
            ? 'Offboarding this employee will also suspend their login access and revoke active sessions.'
            : 'Reactivate this employee profile?'
        }
        confirmLabel={employee?.isActive ? 'Deactivate' : 'Activate'}
        isPending={statusMutation.isPending}
        onConfirm={() => statusMutation.mutate({ employeeId: employee.id, isActive: !employee.isActive })}
      />
    </Card>
  );
}
