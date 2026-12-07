import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { SkeletonTable } from '@/shared/ui/SkeletonLoader';

export function DataTable({
  columns,
  data = [],
  mode = 'client',
  isLoading = false,
  pageNumber = 1,
  pageSize = 15,
  totalRecords,
  onPageChange,
  renderMobileCard = null,
  emptyTitle = 'No records found',
  emptyDescription = '',
  getRowId,
}) {
  const isMobile = useMediaQuery('(max-width: 767px)');
  const resolvedTotal = mode === 'server' ? (totalRecords ?? data.length) : data.length;
  const totalPages = Math.max(1, Math.ceil(resolvedTotal / Math.max(1, pageSize)));

  const table = useReactTable({
    data,
    columns,
    getRowId,
    getCoreRowModel: getCoreRowModel(),
    ...(mode === 'client' ? { getPaginationRowModel: getPaginationRowModel() } : {}),
    manualPagination: mode === 'server',
    pageCount: totalPages,
    state: {
      pagination: {
        pageIndex: Math.max(0, pageNumber - 1),
        pageSize,
      },
    },
    onPaginationChange: (updater) => {
      if (!onPageChange) return;
      const current = { pageIndex: Math.max(0, pageNumber - 1), pageSize };
      const next = typeof updater === 'function' ? updater(current) : updater;
      onPageChange(next.pageIndex + 1);
    },
  });

  if (isLoading) return <SkeletonTable rows={5} />;

  if (!data || data.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  const rows = table.getRowModel().rows;

  return (
    <div className="overflow-hidden rounded-xl border border-hairline bg-surface">
      {isMobile ? (
        <div className="divide-y divide-hairline">
          {rows.map((row) =>
            renderMobileCard ? (
              <div key={row.id} className="p-4">
                {renderMobileCard(row.original)}
              </div>
            ) : (
              <div key={row.id} className="space-y-1.5 p-4 text-sm">
                {row.getVisibleCells().map((cell) => (
                  <div key={cell.id} className="flex items-start justify-between gap-3">
                    <span className="text-xs font-medium text-slate-500">
                      {typeof cell.column.columnDef.header === 'string'
                        ? cell.column.columnDef.header
                        : ''}
                    </span>
                    <span className="text-right text-slate-800">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </span>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-hairline bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th key={header.id} className="whitespace-nowrap px-4 py-3">
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-hairline">
              {rows.map((row) => (
                <tr key={row.id} className="hover:bg-aqua-50/40">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3 text-slate-700">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && onPageChange && (
        <div className="flex items-center justify-between border-t border-hairline px-4 py-2.5 text-xs text-slate-600">
          <span className="tabular-nums">
            Page {pageNumber} of {totalPages} ({resolvedTotal} total)
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant="secondary"
              disabled={pageNumber <= 1}
              onClick={() => onPageChange(pageNumber - 1)}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={pageNumber >= totalPages}
              onClick={() => onPageChange(pageNumber + 1)}
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
