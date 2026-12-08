const DISTINCT_PALETTE = [
  '#6366F1', // Indigo (Casual)
  '#10B981', // Emerald (Paid)
  '#F59E0B', // Amber (Sick)
  '#EC4899', // Rose
  '#06B6D4', // Cyan
  '#8B5CF6', // Violet
];

export function getLeaveTypeColor(name = '', index = 0) {
  const lower = String(name || '').toLowerCase();
  if (lower.includes('casual')) return '#6366F1';
  if (lower.includes('paid') || lower.includes('annual') || lower.includes('earned')) return '#10B981';
  if (lower.includes('sick') || lower.includes('medical')) return '#F59E0B';
  return DISTINCT_PALETTE[index % DISTINCT_PALETTE.length];
}
