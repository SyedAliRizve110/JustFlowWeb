import { employeeHttp } from '@/shared/api/employeeHttp';

export async function loginApi({ email, password }) {
  const { data } = await employeeHttp.post('/api/auth/login', { email, password });
  return data;
}

export async function refreshTokenApi({ refreshToken }) {
  const { data } = await employeeHttp.post('/api/auth/refresh-token', { refreshToken });
  return data;
}

export async function logoutApi({ refreshToken } = {}) {
  await employeeHttp.post('/api/auth/logout', refreshToken ? { refreshToken } : {});
}

export async function changePasswordApi({ currentPassword, newPassword }) {
  const { data } = await employeeHttp.post('/api/auth/change-password', {
    currentPassword,
    newPassword,
  });
  return data;
}

export async function requestPasswordResetOtpApi({ email }) {
  const { data } = await employeeHttp.post('/api/auth/forgot-password/request-otp', { email });
  return data;
}

export async function resetPasswordWithOtpApi({ email, otp, newPassword }) {
  const { data } = await employeeHttp.patch('/api/auth/forgot-password', {
    email,
    otp,
    newPassword,
  });
  return data;
}
