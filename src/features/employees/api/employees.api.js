import { employeeHttp } from '@/shared/api/employeeHttp';

export async function getEmployeeDetailsApi(employeeId) {
  const { data } = await employeeHttp.get(`/api/employee/${employeeId}`);
  return data;
}

export async function updateEmployeeApi(payload) {
  const { data } = await employeeHttp.put('/api/employee', payload);
  return data;
}

export async function getEmployeeBankApi(employeeId) {
  try {
    const { data } = await employeeHttp.get(`/api/bank/${employeeId}`);
    return data || null;
  } catch (err) {
    if (err?.status === 404) return null;
    throw err;
  }
}

export async function createEmployeeBankApi(payload) {
  const { data } = await employeeHttp.post('/api/bank', payload);
  return data;
}

export async function updateEmployeeBankApi(payload) {
  const { data } = await employeeHttp.put('/api/bank', payload);
  return data;
}

export async function getEmployeeEducationApi(employeeId) {
  const { data } = await employeeHttp.get(`/api/education/${employeeId}`);
  return Array.isArray(data) ? data : [];
}

export async function createEmployeeEducationApi(items) {
  const { data } = await employeeHttp.post('/api/education', { education: items });
  return data;
}

export async function updateEmployeeEducationApi(item) {
  const { data } = await employeeHttp.put('/api/education', item);
  return data;
}

export async function getEmployeeWorkHistoryApi(employeeId) {
  const { data } = await employeeHttp.get(`/api/employee-work-history/${employeeId}`);
  return Array.isArray(data) ? data : [];
}

export async function createEmployeeWorkHistoryApi(items) {
  const { data } = await employeeHttp.post('/api/employee-work-history', {
    workHistory: items,
  });
  return data;
}

export async function updateEmployeeWorkHistoryApi(item) {
  const { data } = await employeeHttp.put('/api/employee-work-history', item);
  return data;
}

export async function listBranchesApi(params = {}) {
  const { data } = await employeeHttp.post('/api/branch/list', {
    search: '',
    sortBy: '',
    sortDirection: 1,
    pageNumber: 1,
    pageSize: 100,
    ...params,
  });
  return data?.collection || [];
}

export async function listDepartmentsApi(params = {}) {
  const { data } = await employeeHttp.post('/api/department/list', {
    search: '',
    sortBy: '',
    sortDirection: 1,
    pageNumber: 1,
    pageSize: 100,
    ...params,
  });
  return data?.collection || [];
}

export async function listDesignationsApi(params = {}) {
  const { data } = await employeeHttp.post('/api/designation/list', {
    search: '',
    sortBy: '',
    sortDirection: 1,
    pageNumber: 1,
    pageSize: 100,
    ...params,
  });
  return data?.collection || [];
}

export async function getCelebrationsApi(days = 30) {
  const { data } = await employeeHttp.get('/api/employee/celebrations', {
    params: { days },
  });
  return Array.isArray(data) ? data : [];
}

export async function getEmployeesByManagerApi(managerId) {
  const { data } = await employeeHttp.get(`/api/employee/manager/${managerId}`);
  return Array.isArray(data) ? data : [];
}

export async function listEmployeesApi({
  search = '',
  departmentId = null,
  branchId = null,
  designationId = null,
  isActive = null,
  sortBy = '',
  sortDirection = 1,
  pageNumber = 1,
  pageSize = 15,
} = {}) {
  const { data } = await employeeHttp.post('/api/employee/list', {
    search,
    departmentId,
    branchId,
    designationId,
    isActive,
    sortBy,
    sortDirection,
    pageNumber,
    pageSize,
  });
  return data;
}

export async function createEmployeeApi(payload) {
  const { data } = await employeeHttp.post('/api/employee', payload);
  return data;
}

export async function updateEmployeeStatusApi({ employeeId, isActive }) {
  await employeeHttp.patch(`/api/employee/${employeeId}/status`, { isActive });
  return { employeeId, isActive };
}
