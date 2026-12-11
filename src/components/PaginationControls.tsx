"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PaginationMeta } from "@/lib/pagination";

interface PaginationControlsProps {
  pagination: PaginationMeta;
  onPageChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  limitOptions?: number[];
  loading?: boolean;
  itemLabel?: string;
}

function buildPageNumbers(current: number, totalPages: number): Array<number | "..."> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: Array<number | "..."> = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(totalPages - 1, current + 1);

  if (left > 2) pages.push("...");
  for (let p = left; p <= right; p += 1) {
    pages.push(p);
  }
  if (right < totalPages - 1) pages.push("...");
  pages.push(totalPages);
  return pages;
}

export function PaginationControls({
  pagination,
  onPageChange,
  onLimitChange,
  limitOptions = [10, 12, 20, 50],
  loading = false,
  itemLabel = "records",
}: PaginationControlsProps) {
  const { page, limit, total, totalPages, hasMore, hasPrev } = pagination;
  if (total === 0) return null;

  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);
  const pageNumbers = buildPageNumbers(page, totalPages);

  return (
    <div className="mt-5 flex flex-col gap-3 border-t border-zinc-800/90 pt-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-3 text-xs text-[#A0A0A0]">
        <span>
          Showing{" "}
          <strong className="text-white">
            {start}–{end}
          </strong>{" "}
          of <strong className="text-white">{total}</strong> {itemLabel}
        </span>

        {onLimitChange && (
          <label className="inline-flex items-center gap-1.5">
            <span>Rows:</span>
            <select
              value={limit}
              disabled={loading}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              className="rounded border border-zinc-800 bg-[#050505] px-2 py-1 text-xs text-white outline-none focus:border-[#39FF14]"
            >
              {[...new Set(limitOptions)].map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-1.5 sm:justify-end">
          <button
            type="button"
            disabled={!hasPrev || loading}
            onClick={() => onPageChange(page - 1)}
            className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-[#050505] px-2.5 py-1.5 text-xs font-semibold text-zinc-200 transition hover:border-[#39FF14] hover:text-[#39FF14] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Prev
          </button>

          <span className="text-xs font-semibold text-[#A0A0A0] sm:hidden">
            Page <strong className="text-white">{page}</strong> / {totalPages}
          </span>

          <div className="hidden items-center gap-1 sm:flex">
            {pageNumbers.map((entry, idx) =>
              entry === "..." ? (
                <span key={`ellipsis-${idx}`} className="px-1.5 text-xs text-zinc-600">
                  ...
                </span>
              ) : (
                <button
                  key={entry}
                  type="button"
                  disabled={loading}
                  onClick={() => onPageChange(entry)}
                  className={`min-w-8 rounded-md px-2.5 py-1.5 text-xs font-bold transition ${
                    entry === page
                      ? "bg-[#39FF14] text-black"
                      : "border border-zinc-800 bg-[#050505] text-zinc-300 hover:border-[#39FF14]/60 hover:text-white"
                  }`}
                >
                  {entry}
                </button>
              )
            )}
          </div>

          <button
            type="button"
            disabled={!hasMore || loading}
            onClick={() => onPageChange(page + 1)}
            className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-[#050505] px-2.5 py-1.5 text-xs font-semibold text-zinc-200 transition hover:border-[#39FF14] hover:text-[#39FF14] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
