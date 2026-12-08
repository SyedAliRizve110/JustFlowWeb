import { employeeHttp } from '@/shared/api/employeeHttp';

export async function getPermissionListApi({
  search = '',
  pageNumber = 1,
  pageSize = 200,
} = {}) {
  const { data } = await employeeHttp.post('/api/permission/list', {
    search: (search ?? '').trim(),
    sortBy: null,
    sortDirection: 1,
    pageNumber,
    pageSize,
  });
  return data;
}

export async function getRoleListApi({
  search = '',
  isActive = true,
  pageNumber = 1,
  pageSize = 15,
} = {}) {
  const { data } = await employeeHttp.post('/api/role/list', {
    search: (search ?? '').trim(),
    isActive,
    sortBy: null,
    sortDirection: 1,
    pageNumber,
    pageSize,
  });
  return data;
}

export async function getRoleDetailApi(roleId) {
  const { data } = await employeeHttp.get(`/api/role/${roleId}`);
  return data;
}

export async function createRoleApi({ name, description = '' }) {
  const { data } = await employeeHttp.post('/api/role', {
    name: name.trim(),
    description: (description ?? '').trim(),
  });
  return data;
}

export async function updateRoleApi({ id, name, description = '', isActive = true }) {
  const { data } = await employeeHttp.put('/api/role', {
    id,
    name: name.trim(),
    description: (description ?? '').trim(),
    isActive: Boolean(isActive),
  });
  return data;
}

export async function updateRoleStatusApi({ id, isActive }) {
  const { data } = await employeeHttp.post('/api/role/status', {
    id,
    isActive: Boolean(isActive),
  });
  return data;
}

export async function syncRolePermissionsApi({ roleId, permissionIds }) {
  const { data } = await employeeHttp.put(`/api/role/${roleId}/permissions`, {
    permissionIds,
  });
  return data;
}

export async function assignUserRoleApi({ roleId, userId }) {
  const { data } = await employeeHttp.post('/api/role/assign-user', {
    roleId,
    userId,
  });
  return data;
}

export async function getUserListApi({
  search = '',
  roleId = null,
  isActive = null,
  pageNumber = 1,
  pageSize = 15,
} = {}) {
  const { data } = await employeeHttp.post('/api/user/list', {
    search: (search ?? '').trim() || null,
    roleId: roleId || null,
    isActive: typeof isActive === 'boolean' ? isActive : null,
    sortBy: null,
    sortDirection: 1,
    pageNumber,
    pageSize,
  });
  return data;
}

export async function updateUserStatusApi({ userId, isActive }) {
  const { data } = await employeeHttp.patch(`/api/user/${userId}/status`, {
    isActive: Boolean(isActive),
  });
  return data;
}
