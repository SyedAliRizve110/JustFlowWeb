import { employeeHttp } from '@/shared/api/employeeHttp';

export async function getHolidayListApi({
  year = null,
  search = '',
  pageNumber = 1,
  pageSize = 50,
} = {}) {
  const { data } = await employeeHttp.post('/api/holiday/list', {
    year,
    search: (search ?? '').trim(),
    pageNumber,
    pageSize,
    sortBy: null,
    sortDirection: 1,
  });
  return data;
}
