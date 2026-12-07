import { mediaHttp } from '@/shared/api/mediaHttp';

export async function getEmployeeDocumentsApi(employeeId) {
  const { data } = await mediaHttp.get(`/api/employee/${employeeId}/document`);
  return Array.isArray(data) ? data : [];
}

export async function uploadEmployeeDocumentApi({ employeeId, file, documentType }) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('documentType', documentType);

  const { data } = await mediaHttp.post(
    `/api/employee/${employeeId}/document`,
    formData
  );
  return data;
}

export async function downloadEmployeeDocumentApi({ employeeId, documentId, fileName }) {
  const response = await mediaHttp.get(
    `/api/employee/${employeeId}/document/${documentId}/download`,
    { responseType: 'blob' }
  );

  const blob = response.data instanceof Blob ? response.data : new Blob([response.data]);
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = fileName || `document-${documentId}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

export async function deleteEmployeeDocumentApi({ employeeId, documentId }) {
  await mediaHttp.delete(`/api/employee/${employeeId}/document/${documentId}`);
}

export async function verifyEmployeeDocumentApi({ employeeId, documentId }) {
  const { data } = await mediaHttp.post(
    `/api/employee/${employeeId}/document/${documentId}/verify`
  );
  return data;
}
