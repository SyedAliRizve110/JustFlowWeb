import { employeeHttp } from '@/shared/api/employeeHttp';
import { normalizeGuidOrNull } from '@/features/attendance/lib/attendanceUtils';

export function getClientDeviceLabel() {
  if (typeof navigator === 'undefined') return 'Web Browser';
  const platform = navigator.userAgentData?.platform || navigator.platform || 'Web';
  return `${platform} / Browser`;
}

export async function getTodayAttendanceApi(employeeId) {
  const { data } = await employeeHttp.get(`/api/attendence/${employeeId}/today`);
  if (Array.isArray(data)) return data;
  return data ? [data] : [];
}

export async function clockInApi({
  employeeId,
  clockInIP = null,
  clockInDevice = null,
  latitude = null,
  longitude = null,
}) {
  await employeeHttp.post('/api/attendence/clockIn', {
    employeeId,
    clockInIP,
    clockInDevice: clockInDevice || getClientDeviceLabel(),
    latitude,
    longitude,
  });
  return null;
}

export async function clockOutApi({
  employeeId,
  clockOutIP = null,
  clockOutDevice = null,
  latitude = null,
  longitude = null,
}) {
  await employeeHttp.post('/api/attendence/clockOut', {
    employeeId,
    clockOutIP,
    clockOutDevice: clockOutDevice || getClientDeviceLabel(),
    latitude,
    longitude,
  });
  return null;
}

export async function getAttendanceListApi({
  employeeId = null,
  date = null,
  fromDate = null,
  toDate = null,
  status = null,
  departmentId = null,
  branchId = null,
  sortBy = '',
  sortDirection = 2,
  pageNumber = 1,
  pageSize = 60,
} = {}) {
  const { data } = await employeeHttp.post('/api/attendence/list', {
    employeeId,
    date,
    fromDate,
    toDate,
    status,
    departmentId,
    branchId,
    sortBy,
    sortDirection,
    pageNumber,
    pageSize,
  });
  return data;
}

export async function getAttendanceSummaryApi(employeeId, year, month) {
  const { data } = await employeeHttp.get(`/api/attendence/${employeeId}/summary`, {
    params: { year, month },
  });
  return data;
}

export async function getTeamAttendanceApi(managerId, date = null) {
  const { data } = await employeeHttp.get(`/api/attendence/team/${managerId}`, {
    params: date ? { date } : undefined,
  });
  return Array.isArray(data) ? data : [];
}

export async function getActiveEmployeesApi({
  search = '',
  date = null,
  departmentId = null,
  branchId = null,
  includeUnclosedPriorDays = false,
  sortBy = '',
  sortDirection = 1,
  pageNumber = 1,
  pageSize = 50,
} = {}) {
  const { data } = await employeeHttp.post('/api/attendence/active-employee', {
    search,
    date,
    departmentId,
    branchId,
    includeUnclosedPriorDays,
    sortBy,
    sortDirection,
    pageNumber,
    pageSize,
  });
  return data;
}

export async function submitRegularizationApi({
  employeeId = null,
  attendanceId = null,
  date,
  clockInTime,
  clockOutTime,
  reason,
}) {
  const { data } = await employeeHttp.post('/api/attendence/regularize', {
    employeeId: normalizeGuidOrNull(employeeId),
    attendanceId: normalizeGuidOrNull(attendanceId),
    date,
    clockInTime,
    clockOutTime,
    reason: reason?.trim() || '',
  });
  return data;
}

export async function getPendingRegularizationsApi() {
  const { data } = await employeeHttp.get('/api/attendence/regularize/pending');
  return Array.isArray(data) ? data : [];
}

export async function approveRegularizationApi(requestId) {
  const { data } = await employeeHttp.patch(`/api/attendence/regularize/${requestId}/approve`);
  return data;
}

export async function rejectRegularizationApi({ requestId, rejectionReason = '' }) {
  const { data } = await employeeHttp.patch(`/api/attendence/regularize/${requestId}/reject`, {
    rejectionReason: rejectionReason?.trim() || null,
  });
  return data;
}
