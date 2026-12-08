import { employeeHttp } from '@/shared/api/employeeHttp';

const baseListBody = ({ search = '', pageNumber = 1, pageSize = 50 } = {}) => ({
  search,
  sortBy: '',
  sortDirection: 1,
  pageNumber,
  pageSize,
});

export const ORG_API = {
  branch: {
    list: async (p) => (await employeeHttp.post('/api/branch/list', baseListBody(p))).data,
    get: async (id) => (await employeeHttp.get(`/api/branch/${id}`)).data,
    create: async (body) => (await employeeHttp.post('/api/branch', body)).data,
    update: async (body) => (await employeeHttp.put('/api/branch', body)).data,
    employees: async ({ id, ...p }) =>
      (await employeeHttp.post('/api/branch/employee-list', { branchId: id, ...baseListBody(p) })).data,
    assignEmployees: async ({ id, employeeIds }) =>
      (await employeeHttp.post('/api/branch/assign-employee', { branchId: id, employeeId: employeeIds })).data,
    assignManager: async ({ id, managerId }) =>
      (await employeeHttp.post('/api/branch/assign-manager', { branchId: id, managerId })).data,
  },
  department: {
    list: async (p) => (await employeeHttp.post('/api/department/list', baseListBody(p))).data,
    get: async (id) => (await employeeHttp.get(`/api/department/${id}`)).data,
    create: async (body) => (await employeeHttp.post('/api/department', body)).data,
    update: async (body) => (await employeeHttp.put('/api/department', body)).data,
    employees: async ({ id, ...p }) =>
      (await employeeHttp.post('/api/department/department-employee-list', { departmentId: id, ...baseListBody(p) })).data,
    assignEmployees: async ({ id, employeeIds }) =>
      (await employeeHttp.post('/api/department/assign-employee', { departmentId: id, employeesId: employeeIds })).data,
    assignManager: async ({ id, managerId }) =>
      (await employeeHttp.post('/api/department/assign-manager', { departmentId: id, managerId })).data,
  },
  designation: {
    list: async (p) => (await employeeHttp.post('/api/designation/list', baseListBody(p))).data,
    get: async (id) => (await employeeHttp.get(`/api/designation/${id}`)).data,
    create: async (body) => (await employeeHttp.post('/api/designation', body)).data,
    update: async (body) => (await employeeHttp.put('/api/designation', body)).data,
    employees: async ({ id, ...p }) =>
      (await employeeHttp.post('/api/designation/employee-list', { designationId: id, ...baseListBody(p) })).data,
    assignEmployees: async ({ id, employeeIds }) => {
      for (const empId of employeeIds) {
        await employeeHttp.post('/api/designation/assign-designation', { designationId: id, employeeId: empId });
      }
      return { id };
    },
  },
};
