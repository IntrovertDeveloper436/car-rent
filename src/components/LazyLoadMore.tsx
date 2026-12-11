"use client";

import { useEffect, useRef } from "react";
import { Loader2 } from "lucide-react";

interface LazyLoadMoreProps {
  hasMore: boolean;
  loadingMore: boolean;
  loadedCount: number;
  totalCount: number;
  itemLabel?: string;
  onLoadMore: () => void;
}

/**
 * Observes a bottom sentinel with IntersectionObserver to lazily fetch the next
 * page as the user scrolls, alongside a manual "Load More" button fallback.
 */
export function LazyLoadMore({
  hasMore,
  loadingMore,
  loadedCount,
  totalCount,
  itemLabel = "items",
  onLoadMore,
}: LazyLoadMoreProps) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const onLoadMoreRef = useRef(onLoadMore);

  useEffect(() => {
    onLoadMoreRef.current = onLoadMore;
  }, [onLoadMore]);

  useEffect(() => {
    if (!hasMore || loadingMore) return;
    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onLoadMoreRef.current();
        }
      },
      { rootMargin: "260px 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loadingMore]);

  if (totalCount === 0) return null;

  return (
    <div ref={sentinelRef} className="mt-8 flex flex-col items-center gap-3">
      <p className="text-xs text-[#A0A0A0]">
        Showing <strong className="text-white">{loadedCount}</strong> of{" "}
        <strong className="text-white">{totalCount}</strong> {itemLabel}
      </p>

      {hasMore && (
        <button
          type="button"
          onClick={onLoadMore}
          disabled={loadingMore}
          className="inline-flex items-center gap-2 rounded-md border border-[#39FF14]/50 bg-[#111111] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#39FF14] transition hover:bg-[#39FF14] hover:text-black disabled:opacity-50"
        >
          {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
          {loadingMore ? "Loading More..." : `Load More ${itemLabel}`}
        </button>
      )}
    </div>
  );
}
