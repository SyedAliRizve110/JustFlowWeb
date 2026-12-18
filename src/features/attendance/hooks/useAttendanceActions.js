import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { clockInApi, clockOutApi } from '@/features/attendance/api/attendance.api';
import { captureBrowserLocation } from '@/features/attendance/lib/attendanceUtils';
import { queryKeys } from '@/shared/lib/queryKeys';

export function useAttendanceActions(employeeId) {
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState('');

  const invalidateAttendance = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.attendance.today(employeeId) });
    queryClient.invalidateQueries({ queryKey: queryKeys.attendance.all });
  };

  const clockInMutation = useMutation({
    mutationFn: async () => {
      const { latitude, longitude } = await captureBrowserLocation();
      return clockInApi({ employeeId, latitude, longitude });
    },
    onMutate: () => setActionError(''),
    onSuccess: invalidateAttendance,
    onError: (err) => {
      if (err?.status === 409) {
        invalidateAttendance();
      }
      setActionError(err?.message || 'Unable to clock in right now.');
    },
  });

  const clockOutMutation = useMutation({
    mutationFn: async () => {
      const { latitude, longitude } = await captureBrowserLocation();
      return clockOutApi({ employeeId, latitude, longitude });
    },
    onMutate: () => setActionError(''),
    onSuccess: invalidateAttendance,
    onError: (err) => {
      if (err?.status === 422) {
        invalidateAttendance();
      }
      setActionError(err?.message || 'Unable to clock out right now.');
    },
  });

  return {
    clockIn: clockInMutation.mutate,
    clockOut: clockOutMutation.mutate,
    isPending: clockInMutation.isPending || clockOutMutation.isPending,
    actionError,
    clearError: () => setActionError(''),
  };
}
