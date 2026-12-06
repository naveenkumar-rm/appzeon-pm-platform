
"use client";

import {
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export default function Pagination({
  page,
  totalPages,
  total,
  pageSize,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}) {
  const start = total === 0
    ? 0
    : (page - 1) * pageSize + 1;

  const end = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-wrap items-center
      justify-between gap-4 border-t
      border-slate-200 p-4">

      <p className="text-sm text-slate-500">
        Showing {start}–{end} of {total} records
      </p>

      <div className="flex items-center gap-3">
        <button
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
          className="border border-slate-200
            rounded-lg p-2 disabled:opacity-40
            hover:bg-slate-100"
        >
          <ChevronLeft size={18} />
        </button>

        <span className="text-sm">
          Page {page} of {Math.max(totalPages, 1)}
        </span>

        <button
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
          className="border border-slate-200
            rounded-lg p-2 disabled:opacity-40
            hover:bg-slate-100"
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}
