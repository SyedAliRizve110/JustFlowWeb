import { PERMISSIONS } from '@/app/permissions';
import { LeaveRequestStatus } from '@/shared/lib/enums';

/**
 * Checks whether a target employeeId matches the signed-in employee.
 */
export function isSelfEmployee(targetEmployeeId, currentEmployeeId) {
  if (!targetEmployeeId || !currentEmployeeId) return false;
  return String(targetEmployeeId).toLowerCase() === String(currentEmployeeId).toLowerCase();
}

/**
 * Mirrors EmpoAPI OwnershipGuard.EnsureSelfOrPermission:
 * caller must hold `manageAnyPermission` OR (own the record AND hold `actionPermission`).
 */
export function canAccessEmployeeResource({
  targetEmployeeId,
  currentEmployeeId,
  actionPermission,
  manageAnyPermission,
  hasPermission,
}) {
  if (typeof hasPermission !== 'function') return false;

  if (manageAnyPermission && hasPermission(manageAnyPermission)) {
    return true;
  }

  if (actionPermission && !hasPermission(actionPermission)) return false;

  return isSelfEmployee(targetEmployeeId, currentEmployeeId);
}

/**
 * Mirrors EmpoAPI OwnershipGuard.EnsureCanApproveOrReject:
 * - Self-approval / self-rejection is ALWAYS forbidden (even for Admins).
 * - Request must be Pending (status === 1).
 * - Caller must hold Team.Manage (for reportees) or Leave.Manage (any).
 */
export function canActOnLeaveRequest({ leave, currentEmployeeId, hasPermission }) {
  if (!leave || typeof hasPermission !== 'function') return false;
  if (leave.status !== LeaveRequestStatus.Pending) return false;
  if (isSelfEmployee(leave.employeeId, currentEmployeeId)) return false;

  return (
    hasPermission(PERMISSIONS.TEAM_MANAGE) ||
    hasPermission(PERMISSIONS.LEAVE_MANAGE)
  );
}

/**
 * Mirrors MediaService ownership for post/comment moderation:
 * owner or Post.Moderate holder.
 */
export function canModerateOrOwnItem({ authorUserId, currentUserId, hasPermission }) {
  if (typeof hasPermission === 'function' && hasPermission(PERMISSIONS.POST_MODERATE)) {
    return true;
  }
  if (!authorUserId || !currentUserId) return false;
  return String(authorUserId).toLowerCase() === String(currentUserId).toLowerCase();
}
