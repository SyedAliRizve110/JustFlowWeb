import { employeeHttp } from '@/shared/api/employeeHttp';

export async function getEmployeeLeaveBalancesApi(employeeId, year = null) {
  const { data } = await employeeHttp.get(`/api/leave-balance/${employeeId}`, {
    params: year ? { year } : undefined,
  });
  return data || [];
}

export async function getActiveLeaveTypesApi() {
  const { data } = await employeeHttp.get('/api/leave-type/active');
  return data || [];
}

export async function calculateLeaveDaysApi({ employeeId, startDate, endDate, isHalfDay = false }) {
  const { data } = await employeeHttp.get('/api/leave-request/calculate-days', {
    params: { employeeId, startDate, endDate, isHalfDay },
  });
  return data;
}

export async function applyLeaveRequestApi({
  employeeId,
  leaveTypeId,
  startDate,
  endDate,
  isHalfDay = false,
  reason = '',
}) {
  const { data } = await employeeHttp.post(`/api/leave-request/${employeeId}/apply`, {
    leaveTypeId,
    startDate,
    endDate,
    isHalfDay,
    reason: reason?.trim() || null,
  });
  return data;
}

export async function getUpcomingLeaveRequestsApi(employeeId) {
  const { data } = await employeeHttp.get(`/api/leave-request/${employeeId}/upcoming`);
  return data || [];
}

export async function getLeaveRequestHistoryApi(employeeId, year = null) {
  const { data } = await employeeHttp.get(`/api/leave-request/${employeeId}/history`, {
    params: year ? { year } : undefined,
  });
  return data || [];
}

export async function cancelLeaveRequestApi(leaveId) {
  const { data } = await employeeHttp.patch(`/api/leave-request/${leaveId}/cancel`);
  return data;
}

export async function getOnLeaveTodayApi() {
  const { data } = await employeeHttp.get('/api/leave-request/on-leave-today');
  return Array.isArray(data) ? data : [];
}
