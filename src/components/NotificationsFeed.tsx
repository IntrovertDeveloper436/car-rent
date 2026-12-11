"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Check, Loader2 } from "lucide-react";
import { LazyLoadMore } from "@/components/LazyLoadMore";
import { useAuth } from "@/context/AuthContext";
import type { PaginationMeta } from "@/lib/pagination";
import type { PublicNotification } from "@/types/models";

const PAGE_LIMIT = 15;
const INITIAL_PAGINATION: PaginationMeta = {
  page: 1,
  limit: PAGE_LIMIT,
  total: 0,
  totalPages: 1,
  hasMore: false,
  hasPrev: false,
};

export function NotificationsFeed({
  baseBookingHref,
}: {
  baseBookingHref: string;
}) {
  const { authFetch, user, profile } = useAuth();
  const [items, setItems] = useState<PublicNotification[]>([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] =
    useState<PaginationMeta>(INITIAL_PAGINATION);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user && !profile) return;
    let active = true;
    authFetch(`/api/notifications?page=${page}&limit=${PAGE_LIMIT}`)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok) {
          setError(data.error || "Failed to load notifications.");
          return;
        }
        const incoming: PublicNotification[] = data.notifications || [];
        setItems((prev) => {
          if (page === 1) return incoming;
          const seen = new Set(prev.map((n) => n._id));
          return [...prev, ...incoming.filter((n) => !seen.has(n._id))];
        });
        if (data.pagination) {
          setPagination(data.pagination);
        }
      })
      .catch(() => {
        if (active) setError("Could not load notifications.");
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          setLoadingMore(false);
        }
      });
    return () => {
      active = false;
    };
  }, [authFetch, user, profile, page]);

  const handleLoadMore = useCallback(() => {
    if (!pagination.hasMore || loading || loadingMore) return;
    setLoadingMore(true);
    setPage((prev) => prev + 1);
  }, [pagination.hasMore, loading, loadingMore]);

  const markRead = async (id: string) => {
    const res = await authFetch(`/api/notifications/${id}/read`, {
      method: "PATCH",
    });
    if (res.ok) {
      setItems((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-[#39FF14]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-4 text-xs text-rose-200">
        {error}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-zinc-800 bg-[#111111] p-12 text-center">
        <Bell className="mx-auto h-8 w-8 text-zinc-600" />
        <p className="mt-3 text-sm font-medium text-[#A0A0A0]">
          No notifications yet
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="space-y-3">
        {items.map((n) => (
          <div
            key={n._id}
            className={`flex flex-wrap items-start justify-between gap-3 rounded-lg border p-4 transition ${
              n.isRead
                ? "border-zinc-800 bg-[#111111]"
                : "border-[#39FF14]/40 bg-[#39FF14]/5"
            }`}
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="rounded bg-zinc-900 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#39FF14]">
                  {n.type}
                </span>
                <h3 className="text-sm font-semibold text-white">{n.title}</h3>
              </div>
              <p className="text-xs text-zinc-300">{n.message}</p>
              <p className="text-[11px] text-zinc-500">
                {new Date(n.createdAt).toLocaleString()}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {n.relatedBookingId && (
                <Link
                  href={`${baseBookingHref}/${n.relatedBookingId}`}
                  className="rounded-md border border-zinc-700 bg-[#050505] px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:border-[#39FF14]"
                >
                  View Booking
                </Link>
              )}
              {!n.isRead && (
                <button
                  type="button"
                  onClick={() => markRead(n._id)}
                  className="inline-flex items-center gap-1 rounded-md bg-[#39FF14] px-2.5 py-1.5 text-xs font-bold text-black hover:bg-[#57ff38]"
                >
                  <Check className="h-3.5 w-3.5" />
                  Mark read
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <LazyLoadMore
        hasMore={pagination.hasMore}
        loadingMore={loadingMore}
        loadedCount={items.length}
        totalCount={pagination.total}
        itemLabel="notifications"
        onLoadMore={handleLoadMore}
      />
    </div>
  );
}
