import type { ReactNode } from "react";

export type DataTableColumn<T> = {
  id: string;
  header: ReactNode;
  cell: (row: T, index: number) => ReactNode;
  /** Extra classes for each body cell (padding is applied by the table). */
  className?: string;
  headerClassName?: string;
  /** Keep the header for screen readers only (e.g. an actions column). */
  srOnlyHeader?: boolean;
};

type DataTableProps<T> = {
  columns: readonly DataTableColumn<T>[];
  rows: readonly T[];
  rowKey: (row: T, index: number) => string;
  /** Screen-reader caption describing the table. */
  caption?: string;
  /** Extra table classes, e.g. "min-w-[960px] whitespace-nowrap". */
  tableClassName?: string;
  rowClassName?: string | ((row: T, index: number) => string);
  density?: "default" | "compact";
  /** Rendered as a full-width row when `rows` is empty. */
  emptyMessage?: ReactNode;
  /**
   * Pin the header while scrolling. The table must sit inside a parent
   * scroll container with a max height (e.g. `max-h-[34rem] overflow-auto`).
   */
  stickyHeader?: boolean;
};

const densityClass = {
  default: { th: "px-5 py-3", td: "px-5 py-4" },
  compact: { th: "px-4 py-2.5", td: "px-4 py-3" },
};

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  caption,
  tableClassName = "min-w-full",
  rowClassName,
  density = "default",
  emptyMessage,
  stickyHeader = false,
}: DataTableProps<T>) {
  const pad = densityClass[density];
  return (
    <div className={stickyHeader ? undefined : "overflow-x-auto"}>
      <table className={`w-full text-left text-sm ${tableClassName}`}>
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        <thead
          className={`bg-surface text-xs tracking-wide text-muted uppercase ${
            stickyHeader ? "sticky top-0 z-10" : ""
          }`}
        >
          <tr>
            {columns.map((column) => (
              <th
                key={column.id}
                scope="col"
                className={`${pad.th} font-medium ${column.headerClassName ?? ""}`}
              >
                {column.srOnlyHeader ? (
                  <span className="sr-only">{column.header}</span>
                ) : (
                  column.header
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && emptyMessage ? (
            <tr className="border-t border-border">
              <td
                colSpan={columns.length}
                className="px-5 py-10 text-center text-sm text-muted"
              >
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr
                key={rowKey(row, index)}
                className={`border-t border-border align-top ${
                  typeof rowClassName === "function"
                    ? rowClassName(row, index)
                    : (rowClassName ?? "")
                }`}
              >
                {columns.map((column) => (
                  <td
                    key={column.id}
                    className={`${pad.td} ${column.className ?? ""}`}
                  >
                    {column.cell(row, index)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
