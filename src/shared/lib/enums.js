export const AttendanceSessionStatus = Object.freeze({
  Active: 0,
  InActive: 1,
});

export const RegularizationRequestStatus = Object.freeze({
  Pending: 0,
  Approved: 1,
  Rejected: 2,
});

export const REGULARIZATION_STATUS_META = Object.freeze({
  [RegularizationRequestStatus.Pending]: { label: 'Reg. Pending', variant: 'warning' },
  [RegularizationRequestStatus.Approved]: { label: 'Regularized', variant: 'info' },
  [RegularizationRequestStatus.Rejected]: { label: 'Reg. Rejected', variant: 'danger' },
});

export const EMPTY_GUID = '00000000-0000-0000-0000-000000000000';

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
