/**
 * Central permission constants mirroring EmpoAPI 1:1:
 * - Empo.BuildingBlocks.Infrastructure/Configuration/Auth/MediaPermissions.cs
 * - Empo.BuildingBlocks.Infrastructure/Configuration/Auth/EmployeePermissions.cs
 * - Empo.EmloyeeService.Api/Authorization/Permissions.cs
 *
 * NOTE: Backend routes & claims intentionally spell Attendance as "Attendence.*"
 * on action permissions while using "Attendance.ManageAny" for the override.
 */
export const PERMISSIONS = Object.freeze({
  // Employee
  EMPLOYEE_CREATE: 'Employee.Create',
  EMPLOYEE_GET: 'Employee.Get',
  EMPLOYEE_UPDATE: 'Employee.Update',
  EMPLOYEE_LIST: 'Employee.List',
  EMPLOYEE_MANAGE_ANY: 'Employee.ManageAny',

  // Attendance
  ATTENDENCE_CLOCK_IN: 'Attendence.ClockIn',
  ATTENDENCE_CLOCK_OUT: 'Attendence.ClockOut',
  ATTENDENCE_LIST: 'Attendence.List',
  ATTENDENCE_ACTIVE: 'Attendence.Active-Employee',
  ATTENDANCE_MANAGE_ANY: 'Attendance.ManageAny',

  // Branch
  BRANCH_CREATE: 'Branch.Create',
  BRANCH_GET: 'Branch.Get',
  BRANCH_UPDATE: 'Branch.Update',
  BRANCH_LIST: 'Branch.List',
  BRANCH_EMPLOYEE_LIST: 'Branch.Employee-List',
  BRANCH_ASSIGN_EMPLOYEE: 'Branch.Assign-Employee',
  BRANCH_ASSIGN_MANAGER: 'Branch.Assign-Manager',

  // Department
  DEPARTMENT_CREATE: 'Department.Create',
  DEPARTMENT_GET: 'Department.Get',
  DEPARTMENT_UPDATE: 'Department.Update',
  DEPARTMENT_LIST: 'Department.List',
  DEPARTMENT_EMPLOYEE_LIST: 'Department.Employee-List',
  DEPARTMENT_ASSIGN_EMPLOYEE: 'Department.Assign-Employee',
  DEPARTMENT_ASSIGN_MANAGER: 'Department.Assign-Manager',

  // Designation
  DESIGNATION_CREATE: 'Designation.Create',
  DESIGNATION_GET: 'Designation.Get',
  DESIGNATION_UPDATE: 'Designation.Update',
  DESIGNATION_LIST: 'Designation.List',
  DESIGNATION_EMPLOYEE_LIST: 'Designation.Employee-List',
  DESIGNATION_ASSIGN_DESIGNATION: 'Designation.Assign-Designation',

  // Employee Bank, Work History & Education
  EMPLOYEE_BANK_CREATE: 'EmployeeBank.Create',
  EMPLOYEE_BANK_UPDATE: 'EmployeeBank.Update',
  EMPLOYEE_BANK_GET: 'EmployeeBank.Get',
  EMPLOYEE_BANK_MANAGE_ANY: 'EmployeeBank.ManageAny',

  WORK_HISTORY_CREATE: 'WorkHistory.Create',
  WORK_HISTORY_UPDATE: 'WorkHistory.Update',
  WORK_HISTORY_GET: 'WorkHistory.Get',
  EMPLOYEE_WORK_HISTORY_MANAGE_ANY: 'EmployeeWorkHistory.ManageAny',

  EMPLOYEE_EDUCATION_CREATE: 'EmployeeEducation.Create',
  EMPLOYEE_EDUCATION_UPDATE: 'EmployeeEducation.Update',
  EMPLOYEE_EDUCATION_GET: 'EmployeeEducation.Get',
  EMPLOYEE_EDUCATION_MANAGE_ANY: 'EmployeeEducation.ManageAny',

  // Roles, Permissions & Users
  PERMISSION_CREATE: 'Permission.Create',
  PERMISSION_LIST: 'Permission.List',

  ROLE_CREATE: 'Role.Create',
  ROLE_GET: 'Role.Get',
  ROLE_UPDATE: 'Role.Update',
  ROLE_LIST: 'Role.List',
  ROLE_STATUS: 'Role.Status',
  ROLE_ASSIGN_PERMISSION: 'Role.Assign-Permission',
  ROLE_REVOKE_PERMISSION: 'Role.Revoke-Permission',
  ROLE_ASSIGN_USER: 'Role.Assign-User',

  USER_LIST: 'User.List',
  USER_STATUS: 'User.Status',

  // Leave Types, Balances, Requests & Holidays
  LEAVE_TYPE_MANAGE: 'LeaveType.Manage',
  LEAVE_TYPE_GET: 'LeaveType.Get',

  LEAVE_BALANCE_GET: 'LeaveBalance.Get',
  LEAVE_BALANCE_ADD: 'LeaveBalance.Add',
  LEAVE_BALANCE_ADJUST: 'LeaveBalance.Adjust',
  LEAVE_BALANCE_INITIALIZE: 'LeaveBalance.Initialize',
  LEAVE_BALANCE_LIST: 'LeaveBalance.List',
  LEAVE_BALANCE_MANAGE_ANY: 'LeaveBalance.ManageAny',

  LEAVE_REQUEST_APPLY: 'LeaveRequest.Apply',
  LEAVE_REQUEST_GET: 'LeaveRequest.Get',
  LEAVE_REQUEST_HISTORY: 'LeaveRequest.History',
  LEAVE_REQUEST_MANAGER: 'LeaveRequest.Manager',
  LEAVE_REQUEST_LIST: 'LeaveRequest.List',
  LEAVE_REQUEST_APPROVE: 'LeaveRequest.Approve',
  LEAVE_REQUEST_REJECT: 'LeaveRequest.Reject',
  LEAVE_REQUEST_CANCEL: 'LeaveRequest.Cancel',
  LEAVE_REQUEST_MANAGE_ANY: 'LeaveRequest.ManageAny',

  HOLIDAY_CREATE: 'Holiday.Create',
  HOLIDAY_UPDATE: 'Holiday.Update',
  HOLIDAY_DELETE: 'Holiday.Delete',
  HOLIDAY_LIST: 'Holiday.List',

  // Media Posts & Employee Documents
  POST_CREATE: 'Post.Create',
  POST_VIEW: 'Post.View',
  POST_MODERATE: 'Post.Moderate',
  POST_LIKE: 'Post.Like',
  POST_COMMENT: 'Post.Comment',
  POST_DELETE: 'Post.Delete',

  DOCUMENT_MANAGE: 'Document.Manage',
  DOCUMENT_UPLOAD: 'Document.Upload',
  DOCUMENT_GET: 'Document.Get',
  DOCUMENT_DELETE: 'Document.Delete',

  // Profile Picture
  PROFILE_PICTURE_UPLOAD: 'ProfilePicture.Upload',

  // Tenant & Workspace
  TENANT_MANAGE: 'Tenant.Manage',
});
