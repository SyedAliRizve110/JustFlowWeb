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

export async function listBranchesApi(params = { pageNumber: 1, pageSize: 100 }) {
  const { data } = await employeeHttp.post('/api/branch/list', params);
  return data?.collection || [];
}

export async function listDepartmentsApi(params = { pageNumber: 1, pageSize: 100 }) {
  const { data } = await employeeHttp.post('/api/department/list', params);
  return data?.collection || [];
}

export async function listDesignationsApi(params = { pageNumber: 1, pageSize: 100 }) {
  const { data } = await employeeHttp.post('/api/designation/list', params);
  return data?.collection || [];
}

export async function getCelebrationsApi(days = 30) {
  const { data } = await employeeHttp.get('/api/employee/celebrations', {
    params: { days },
  });
  return Array.isArray(data) ? data : [];
}
