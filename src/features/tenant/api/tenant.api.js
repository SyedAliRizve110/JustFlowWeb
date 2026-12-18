import { employeeHttp } from '@/shared/api/employeeHttp';

export async function requestTenantRegistrationOtpApi({
  companyName,
  slug = '',
  adminFirstName,
  email,
}) {
  const { data } = await employeeHttp.post('/api/tenant/register/request-otp', {
    companyName: companyName.trim(),
    slug: slug.trim() || null,
    adminFirstName: adminFirstName.trim(),
    email: email.trim(),
  });
  return data;
}

export async function registerTenantApi({
  companyName,
  slug = '',
  adminFirstName,
  adminLastName = '',
  email,
  password,
  otp,
  phone = '',
  industry = '',
  timeZoneId = 'UTC',
}) {
  const { data } = await employeeHttp.post('/api/tenant/register', {
    companyName: companyName.trim(),
    slug: slug.trim() || null,
    adminFirstName: adminFirstName.trim(),
    adminLastName: adminLastName.trim(),
    email: email.trim(),
    password,
    otp: otp.trim(),
    phone: phone.trim() || null,
    industry: industry.trim() || null,
    timeZoneId: timeZoneId?.trim() || 'UTC',
  });
  return data;
}

export async function getCurrentTenantApi() {
  const { data } = await employeeHttp.get('/api/tenant/current');
  return data;
}

export async function updateCurrentTenantApi({
  name,
  industry = '',
  timeZoneId = 'UTC',
  isSetupCompleted = false,
}) {
  const { data } = await employeeHttp.put('/api/tenant/current', {
    name: name.trim(),
    industry: industry?.trim() || null,
    timeZoneId: timeZoneId?.trim() || 'UTC',
    isSetupCompleted: Boolean(isSetupCompleted),
  });
  return data;
}
