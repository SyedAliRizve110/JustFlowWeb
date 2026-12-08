import { mediaHttp } from '@/shared/api/mediaHttp';

export async function getProfilePictureApi(employeeId) {
  if (!employeeId) return null;
  try {
    const { data } = await mediaHttp.get(`/api/employee/${employeeId}/profile-picture`);
    return data || null;
  } catch (err) {
    if (err?.response?.status === 404) return null;
    throw err;
  }
}

export async function uploadProfilePictureApi({ employeeId, file }) {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await mediaHttp.post(`/api/employee/${employeeId}/profile-picture`, formData);
  return data;
}

export async function deleteProfilePictureApi(employeeId) {
  await mediaHttp.delete(`/api/employee/${employeeId}/profile-picture`);
}
