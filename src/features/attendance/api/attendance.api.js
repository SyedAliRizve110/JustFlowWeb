import { employeeHttp } from '@/shared/api/employeeHttp';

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

export async function clockInApi({ employeeId, clockInIP = null, clockInDevice = null }) {
  await employeeHttp.post('/api/attendence/clockIn', {
    employeeId,
    clockInIP,
    clockInDevice: clockInDevice || getClientDeviceLabel(),
  });
  return null;
}

export async function clockOutApi({ employeeId, clockOutIP = null, clockOutDevice = null }) {
  await employeeHttp.post('/api/attendence/clockOut', {
    employeeId,
    clockOutIP,
    clockOutDevice: clockOutDevice || getClientDeviceLabel(),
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
