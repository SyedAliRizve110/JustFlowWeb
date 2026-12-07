import { createHttpClient, EMPLOYEE_API_BASE_URL } from '@/shared/api/createHttpClient';

export const employeeHttp = createHttpClient(EMPLOYEE_API_BASE_URL);
