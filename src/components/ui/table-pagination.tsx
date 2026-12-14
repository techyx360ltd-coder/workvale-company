"use client";

import { CustomSelect } from "@/components/ui/custom-select";

type TablePaginationProps = {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: number[];
  itemLabel?: string;
};

export function TablePagination({
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [5, 10, 25, 50],
  itemLabel = "items",
}: TablePaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(page, 1), totalPages);
  const start = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const end = Math.min(currentPage * pageSize, totalItems);

  const pageNumbers = buildPageNumbers(currentPage, totalPages);

  return (
    <div className="flex flex-col gap-3 border-t border-border px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
        <p>
          Showing{" "}
          <span className="font-semibold text-navy">
            {start}-{end}
          </span>{" "}
          of <span className="font-semibold text-navy">{totalItems}</span>{" "}
          {itemLabel}
        </p>
        {onPageSizeChange ? (
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted">Rows</span>
            <CustomSelect
              value={String(pageSize)}
              onChange={(value) => onPageSizeChange(Number(value))}
              className="w-[88px]"
              placement="top"
              options={pageSizeOptions.map((size) => ({
                value: String(size),
                label: String(size),
              }))}
            />
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <PaginationButton
          label="Previous"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
        />
        {pageNumbers.map((item, index) =>
          item === "…" ? (
            <span
              key={`ellipsis-${index}`}
              className="px-1.5 text-sm text-muted"
            >
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              className={`min-w-9 rounded-lg px-2.5 py-1.5 text-sm font-semibold transition ${
                item === currentPage
                  ? "bg-navy text-white"
                  : "border border-border bg-white text-navy hover:bg-surface"
              }`}
            >
              {item}
            </button>
          ),
        )}
        <PaginationButton
          label="Next"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
        />
      </div>
    </div>
  );
}

function PaginationButton({
  label,
  disabled,
  onClick,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="rounded-lg border border-border bg-white px-3 py-1.5 text-sm font-semibold text-navy transition hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40"
    >
      {label}
    </button>
  );
}

function buildPageNumbers(
  currentPage: number,
  totalPages: number,
): Array<number | "…"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  if (currentPage <= 3) {
    return [1, 2, 3, 4, "…", totalPages];
  }

  if (currentPage >= totalPages - 2) {
    return [
      1,
      "…",
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }

  return [
    1,
    "…",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "…",
    totalPages,
  ];
}
