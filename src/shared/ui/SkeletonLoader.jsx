export function SkeletonLine({ className = 'h-4 w-full' }) {
  return <div className={`animate-pulse rounded-md bg-slate-200/80 ${className}`} />;
}

export function SkeletonCard({ lines = 3, className = '' }) {
  return (
    <div className={`rounded-xl border border-hairline bg-surface p-4 sm:p-5 ${className}`}>
      <SkeletonLine className="mb-3 h-5 w-1/3" />
      <div className="space-y-2.5">
        {Array.from({ length: lines }).map((_, idx) => (
          <SkeletonLine
            key={idx}
            className={idx === lines - 1 ? 'h-3.5 w-2/3' : 'h-3.5 w-full'}
          />
        ))}
      </div>
    </div>
  );
}

export function SkeletonTable({ rows = 5 }) {
  return (
    <div className="space-y-2.5 p-4">
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="flex items-center gap-3 rounded-lg border border-hairline/70 bg-white px-4 py-3"
        >
          <SkeletonLine className="h-4 w-1/4" />
          <SkeletonLine className="h-4 w-1/3" />
          <SkeletonLine className="ml-auto h-4 w-16" />
        </div>
      ))}
    </div>
  );
}
