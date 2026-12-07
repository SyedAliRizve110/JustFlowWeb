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

export async function getAttendanceListApi({ employeeId = null, date = null } = {}) {
  const { data } = await employeeHttp.post('/api/attendence/list', {
    employeeId,
    date,
  });
  return data;
}
