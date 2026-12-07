const PILL_CLASSES = {
  success: 'status-pill-success',
  warning: 'status-pill-warning',
  danger: 'status-pill-danger',
  info: 'status-pill-info',
  neutral: 'status-pill-neutral',
};

export function StatusBadge({ children, variant = 'neutral', className = '' }) {
  const pillClass = PILL_CLASSES[variant] || PILL_CLASSES.neutral;
  return <span className={`${pillClass} ${className}`}>{children}</span>;
}
