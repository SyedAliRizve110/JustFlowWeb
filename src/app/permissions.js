/**
 * Central user-driven permission constants mirroring EmpoAPI 1:1:
 * - Empo.BuildingBlocks.Infrastructure/Configuration/Auth/MediaPermissions.cs
 * - Empo.BuildingBlocks.Infrastructure/Configuration/Auth/EmployeePermissions.cs
 * - Empo.EmloyeeService.Api/Authorization/Permissions.cs
 */
export const PERMISSIONS = Object.freeze({
  // Feed & Posts
  POST_POST: 'Post.Post',
  POST_MODERATE: 'Post.Moderate',

  // Documents
  DOCUMENT_SELF: 'Document.Self',
  DOCUMENT_MANAGE: 'Document.Manage',

  // Employees & Profiles
  EMPLOYEE_DIRECTORY: 'Employee.Directory',
  EMPLOYEE_SELF: 'Employee.Self',
  EMPLOYEE_MANAGE: 'Employee.Manage',

  // Attendance
  ATTENDANCE_SELF: 'Attendance.Self',
  ATTENDANCE_MANAGE: 'Attendance.Manage',

  // Team Approvals
  TEAM_MANAGE: 'Team.Manage',

  // Leaves
  LEAVE_SELF: 'Leave.Self',
  LEAVE_MANAGE: 'Leave.Manage',

  // Holidays
  HOLIDAY_VIEW: 'Holiday.View',
  HOLIDAY_MANAGE: 'Holiday.Manage',

  // Organization Structure
  ORGANIZATION_VIEW: 'Organization.View',
  ORGANIZATION_MANAGE: 'Organization.Manage',

  // Security & Workspace
  ROLE_MANAGE: 'Role.Manage',
  USER_MANAGE: 'User.Manage',
  TENANT_MANAGE: 'Tenant.Manage',
});
