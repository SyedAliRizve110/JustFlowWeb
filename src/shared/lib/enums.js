// TODO (Track 2B Sync): Remove EmployeeRoleEnum once EmployeeRole column is dropped alongside HolidayEntity migration.
export const EmployeeRoleEnum = Object.freeze({
  Admin: 1,
  Manager: 2,
  Employee: 3,
});

export const EMPLOYEE_ROLE_LABELS = Object.freeze({
  [EmployeeRoleEnum.Admin]: 'Admin',
  [EmployeeRoleEnum.Manager]: 'Manager',
  [EmployeeRoleEnum.Employee]: 'Employee',
});

export const AttendanceSessionStatus = Object.freeze({
  Active: 0,
  InActive: 1,
});

export const LeaveRequestStatus = Object.freeze({
  Pending: 1,
  Approved: 2,
  Rejected: 3,
  Cancelled: 4,
});

export const LEAVE_STATUS_META = Object.freeze({
  [LeaveRequestStatus.Pending]: { label: 'Pending', variant: 'warning' },
  [LeaveRequestStatus.Approved]: { label: 'Approved', variant: 'success' },
  [LeaveRequestStatus.Rejected]: { label: 'Rejected', variant: 'danger' },
  [LeaveRequestStatus.Cancelled]: { label: 'Cancelled', variant: 'neutral' },
});

export const SortDirection = Object.freeze({
  Asc: 1,
  Desc: 2,
});

export const MediaType = Object.freeze({
  Image: 'Image',
  Video: 'Video',
  Document: 'Document',
});

export const DocumentType = Object.freeze({
  AadharCard: 'AadharCard',
  PanCard: 'PanCard',
  Resume: 'Resume',
  OfferLetter: 'OfferLetter',
  EducationCertificate: 'EducationCertificate',
  ExperienceLetter: 'ExperienceLetter',
  BankProof: 'BankProof',
  PaySlip: 'PaySlip',
  Other: 'Other',
});

export const DOCUMENT_TYPE_OPTIONS = Object.freeze([
  { value: DocumentType.AadharCard, label: 'Aadhaar Card' },
  { value: DocumentType.PanCard, label: 'PAN Card' },
  { value: DocumentType.Resume, label: 'Resume / CV' },
  { value: DocumentType.OfferLetter, label: 'Offer Letter' },
  { value: DocumentType.EducationCertificate, label: 'Education Certificate' },
  { value: DocumentType.ExperienceLetter, label: 'Experience Letter' },
  { value: DocumentType.BankProof, label: 'Bank Proof' },
  { value: DocumentType.PaySlip, label: 'Pay Slip' },
  { value: DocumentType.Other, label: 'Other' },
]);

export const HolidayType = Object.freeze({
  Public: 1,
  Company: 2,
  Cultural: 3,
  Celebration: 4,
  Other: 5,
});

export const HOLIDAY_TYPE_OPTIONS = Object.freeze([
  { value: HolidayType.Public, label: 'Public Holiday' },
  { value: HolidayType.Company, label: 'Company Holiday' },
  { value: HolidayType.Cultural, label: 'Cultural' },
  { value: HolidayType.Celebration, label: 'Celebration' },
  { value: HolidayType.Other, label: 'Other' },
]);
