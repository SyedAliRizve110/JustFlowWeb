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

export async function getManagerLeaveRequestsApi(managerId) {
  const { data } = await employeeHttp.get(`/api/leave-request/manager/${managerId}`);
  return Array.isArray(data) ? data : [];
}

export async function approveLeaveRequestApi(leaveId) {
  const { data } = await employeeHttp.patch(`/api/leave-request/${leaveId}/approve`);
  return data;
}

export async function rejectLeaveRequestApi({ leaveId, rejectionReason = '' }) {
  const { data } = await employeeHttp.patch(`/api/leave-request/${leaveId}/reject`, {
    rejectionReason: rejectionReason || null,
  });
  return data;
}

// ── Admin: Leave Types ─────────────────────────────────────────────────────
export async function getLeaveTypeListApi({
  search = '',
  pageNumber = 1,
  pageSize = 15,
} = {}) {
  const { data } = await employeeHttp.post('/api/leave-type/list', {
    search: (search ?? '').trim(),
    sortBy: null,
    sortDirection: 1,
    pageNumber,
    pageSize,
  });
  return data;
}

export async function createLeaveTypeApi({ name, defaultDaysPerYear, isPaid, isActive = true }) {
  const { data } = await employeeHttp.post('/api/leave-type', {
    name: name.trim(),
    defaultDaysPerYear: Number(defaultDaysPerYear),
    isPaid: Boolean(isPaid),
    isActive: Boolean(isActive),
  });
  return data;
}

export async function updateLeaveTypeApi({ id, name, defaultDaysPerYear, isPaid, isActive = true }) {
  const { data } = await employeeHttp.put('/api/leave-type', {
    id,
    name: name.trim(),
    defaultDaysPerYear: Number(defaultDaysPerYear),
    isPaid: Boolean(isPaid),
    isActive: Boolean(isActive),
  });
  return data;
}

export async function updateLeaveTypeStatusApi({ id, isActive }) {
  const { data } = await employeeHttp.patch(`/api/leave-type/${id}/status`, { isActive });
  return data;
}

// ── Admin: Leave Balances ──────────────────────────────────────────────────
export async function getLeaveBalanceListApi({
  year = null,
  employeeId = null,
  departmentId = null,
  branchId = null,
  leaveTypeId = null,
  search = '',
  pageNumber = 1,
  pageSize = 15,
} = {}) {
  const { data } = await employeeHttp.post('/api/leave-balance/list', {
    year: year || null,
    employeeId: employeeId || null,
    departmentId: departmentId || null,
    branchId: branchId || null,
    leaveTypeId: leaveTypeId || null,
    search: (search ?? '').trim() || null,
    sortBy: null,
    sortDirection: 1,
    pageNumber,
    pageSize,
  });
  return data;
}

export async function initializeLeaveBalancesApi({
  year,
  leaveTypeIds = null,
  departmentId = null,
  branchId = null,
}) {
  const { data } = await employeeHttp.post('/api/leave-balance/initialize', {
    year: Number(year),
    leaveTypeIds: leaveTypeIds?.length ? leaveTypeIds : null,
    departmentId: departmentId || null,
    branchId: branchId || null,
  });
  return data;
}

export async function addLeaveBalanceApi({ employeeId, year, leaveBalances }) {
  const { data } = await employeeHttp.post('/api/leave-balance', {
    employeeId,
    year: Number(year),
    leaveBalances,
  });
  return data;
}

export async function adjustLeaveBalanceApi({
  id = null,
  employeeId,
  leaveTypeId,
  year,
  totalAllocated = null,
  used = null,
  adjustmentDays = null,
  reason = null,
}) {
  const { data } = await employeeHttp.put('/api/leave-balance/adjust', {
    id: id || null,
    employeeId,
    leaveTypeId,
    year: Number(year),
    totalAllocated: totalAllocated !== null && totalAllocated !== '' ? Number(totalAllocated) : null,
    used: used !== null && used !== '' ? Number(used) : null,
    adjustmentDays: adjustmentDays !== null && adjustmentDays !== '' ? Number(adjustmentDays) : null,
    reason: reason?.trim() || null,
  });
  return data;
}

// ── Admin: Leave Requests ──────────────────────────────────────────────────
export async function getLeaveRequestListApi({
  status = null,
  employeeId = null,
  departmentId = null,
  branchId = null,
  leaveTypeId = null,
  year = null,
  fromDate = null,
  toDate = null,
  search = '',
  sortBy = null,
  sortDirection = 2,
  pageNumber = 1,
  pageSize = 15,
} = {}) {
  const { data } = await employeeHttp.post('/api/leave-request/list', {
    status: status || null,
    employeeId: employeeId || null,
    departmentId: departmentId || null,
    branchId: branchId || null,
    leaveTypeId: leaveTypeId || null,
    year: year || null,
    fromDate: fromDate || null,
    toDate: toDate || null,
    search: (search ?? '').trim() || null,
    sortBy: sortBy || null,
    sortDirection,
    pageNumber,
    pageSize,
  });
  return data;
}
