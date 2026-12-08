import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getProfilePictureApi } from '@/features/employees/api/profilePicture.api';
import { queryKeys } from '@/shared/lib/queryKeys';

const SIZE_CLASSES = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-9 w-9 text-xs',
  lg: 'h-12 w-12 text-sm',
  xl: 'h-16 w-16 text-lg',
};

export function getInitials(name = '', fallback = 'JF') {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return fallback;
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}

export function EmployeeAvatar({
  employeeId,
  name = '',
  size = 'sm',
  variant = 'aqua', // 'aqua' | 'solid' | 'topbar'
  className = '',
  fallback = 'JF',
}) {
  const [imgError, setImgError] = useState(false);

  const { data } = useQuery({
    queryKey: queryKeys.employees.profilePicture(employeeId),
    queryFn: () => getProfilePictureApi(employeeId),
    enabled: Boolean(employeeId),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  useEffect(() => {
    setImgError(false);
  }, [data?.url]);

  const initials = getInitials(name, fallback);
  const sizeCls = SIZE_CLASSES[size] || SIZE_CLASSES.sm;

  const variantCls =
    variant === 'topbar'
      ? 'bg-white/20 text-white ring-1 ring-white/30'
      : variant === 'solid'
        ? 'bg-aqua-600 text-white shadow-xs'
        : 'bg-aqua-50 text-aqua-700 ring-1 ring-aqua-200/70';

  const showImage = Boolean(data?.url) && !imgError;

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold ${sizeCls} ${
        showImage ? 'bg-slate-100 ring-1 ring-slate-200/80' : variantCls
      } ${className}`}
    >
      {showImage ? (
        <img
          src={data.url}
          alt={name || 'Employee avatar'}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        initials
      )}
    </span>
  );
}
