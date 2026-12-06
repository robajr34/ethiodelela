import { cn } from "@/utils/cn";
import { EmptyState } from "./EmptyState";
import { Skeleton } from "./Skeleton";

export function DataTable({
  columns = [],
  data = [],
  rowKey = "_id",
  isLoading = false,
  skeletonRows = 5,
  emptyTitle = "No records found",
  emptyDescription,
  onRowClick,
  className,
}) {
  if (isLoading) {
    return (
      <div
        className={cn(
          "overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]",
          className
        )}
      >
        <div className="divide-y divide-[var(--border)]">
          {Array.from({ length: skeletonRows }).map((_, index) => (
            <div key={index} className="flex items-center gap-4 px-5 py-4">
              {columns.map((col, colIdx) => (
                <Skeleton
                  key={col.key || colIdx}
                  className="h-4 flex-1"
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div
      className={cn(
        "overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]",
        className
      )}
    >
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]/60">
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={cn(
                  "px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]",
                  col.headerClassName
                )}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border)]">
          {data.map((row, rowIndex) => {
            const key =
              typeof rowKey === "function"
                ? rowKey(row)
                : row?.[rowKey] ?? rowIndex;

            return (
              <tr
                key={key}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  "transition-colors hover:bg-[var(--surface-muted)]/40",
                  onRowClick && "cursor-pointer"
                )}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn("px-4 py-3.5 text-[var(--text)]", col.cellClassName)}
                  >
                    {col.render ? col.render(row) : row?.[col.key]}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
