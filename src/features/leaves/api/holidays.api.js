import { employeeHttp } from '@/shared/api/employeeHttp';

export async function getHolidayListApi({
  year = null,
  search = '',
  pageNumber = 1,
  pageSize = 50,
} = {}) {
  const { data } = await employeeHttp.post('/api/holiday/list', {
    year: year || null,
    search: (search ?? '').trim(),
    pageNumber,
    pageSize,
    sortBy: null,
    sortDirection: 1,
  });
  return data;
}

export async function createHolidaysApi(holidays) {
  const { data } = await employeeHttp.post('/api/holiday', { holidays });
  return data;
}

export async function updateHolidayApi({ id, name, date, description = null, type = 1, isRecurring = false }) {
  const { data } = await employeeHttp.put('/api/holiday', {
    id,
    name: name.trim(),
    date,
    description: description?.trim() || null,
    type: Number(type),
    isRecurring: Boolean(isRecurring),
  });
  return data;
}

export async function deleteHolidayApi(id) {
  const { data } = await employeeHttp.delete(`/api/holiday/${id}`);
  return data;
}

export async function initializeHolidaysApi(year = null) {
  const { data } = await employeeHttp.post('/api/holiday/initialize', year ? { year: Number(year) } : {});
  return data;
}
