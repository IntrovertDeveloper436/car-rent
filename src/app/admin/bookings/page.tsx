"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Search } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { PaginationControls } from "@/components/PaginationControls";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/context/AuthContext";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import type { PaginationMeta } from "@/lib/pagination";
import type { PublicBooking } from "@/types/models";

const INITIAL_PAGINATION: PaginationMeta = {
  page: 1,
  limit: 12,
  total: 0,
  totalPages: 1,
  hasMore: false,
  hasPrev: false,
};

const TABS = [
  { key: "ALL", label: "All Bookings" },
  { key: "PENDING", label: "Pending Requests" },
  { key: "APPROVED", label: "Approved" },
  { key: "ACTIVE", label: "Active Rentals" },
  { key: "COMPLETED", label: "Completed" },
  { key: "REJECTED", label: "Rejected" },
  { key: "CANCELLED", label: "Cancelled" },
];

export default function AdminBookingsPage() {
  const { authFetch, profile } = useAuth();
  const [tab, setTab] = useState("ALL");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 280);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(12);
  const [bookings, setBookings] = useState<PublicBooking[]>([]);
  const [pagination, setPagination] =
    useState<PaginationMeta>(INITIAL_PAGINATION);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.role !== "ADMIN") return;
    let active = true;
    const params = new URLSearchParams({
      status: tab,
      page: String(page),
      limit: String(limit),
    });
    if (debouncedSearch.trim()) {
      params.set("q", debouncedSearch.trim());
    }

    authFetch(`/api/admin/bookings?${params.toString()}`)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok) {
          setError(data.error || "Failed to load bookings.");
          return;
        }
        setError(null);
        setBookings(data.bookings || []);
        if (data.pagination) {
          setPagination(data.pagination);
        }
      })
      .catch(() => {
        if (active) setError("Could not load bookings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authFetch, profile, tab, page, limit, debouncedSearch]);

  return (
    <AdminShell
      title="Booking Management"
      description="Review customer rental requests, assign official schedules, and approve or reject bookings."
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                setLoading(true);
                setPage(1);
                setTab(t.key);
              }}
              className={`rounded-md px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition ${
                tab === t.key
                  ? "bg-[#39FF14] text-black"
                  : "border border-zinc-800 bg-[#111111] text-zinc-300 hover:border-zinc-600 hover:text-white"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setLoading(true);
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search booking #, customer, phone..."
            className="w-full rounded-md border border-zinc-800 bg-[#111111] py-2 pl-9 pr-3 text-sm text-white outline-none focus:border-[#39FF14]"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      <div className="rounded-lg border border-zinc-800 bg-[#111111] p-4 sm:p-5">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-[#39FF14]" />
          </div>
        ) : bookings.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#A0A0A0]">
            No booking requests in this status.
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="space-y-3 md:hidden">
              {bookings.map((b) => (
                <div
                  key={b._id}
                  className="rounded-lg border border-zinc-800 bg-[#050505] p-4 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-[#39FF14]">
                      {b.bookingNumber}
                    </span>
                    <StatusBadge status={b.status} />
                  </div>
                  <p className="mt-2 text-sm font-semibold text-white">
                    {b.car ? `${b.car.brand} ${b.car.name}` : "Vehicle"}
                  </p>
                  <p className="mt-1 text-[#A0A0A0]">
                    {b.customerDetails.name} · {b.customerDetails.phone}
                  </p>
                  <p className="mt-1 text-zinc-400">
                    {new Date(
                      b.requestedSchedule.pickupDateTime
                    ).toLocaleDateString()}{" "}
                    →{" "}
                    {new Date(
                      b.requestedSchedule.returnDateTime
                    ).toLocaleDateString()}
                  </p>
                  <Link
                    href={`/admin/bookings/${b._id}`}
                    className="mt-3 block rounded-md bg-[#39FF14] py-2 text-center text-xs font-bold uppercase tracking-wider text-black"
                  >
                    Review
                  </Link>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-800 text-xs uppercase text-[#A0A0A0]">
                  <tr>
                    <th className="py-3 pr-4">Booking ID</th>
                    <th className="py-3 pr-4">Customer</th>
                    <th className="py-3 pr-4">Vehicle</th>
                    <th className="py-3 pr-4">Requested Dates</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80">
                  {bookings.map((b) => (
                    <tr key={b._id}>
                      <td className="py-3 pr-4 font-mono text-xs font-semibold text-[#39FF14]">
                        {b.bookingNumber}
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-white">
                          {b.customerDetails.name}
                        </p>
                        <p className="text-xs text-[#A0A0A0]">
                          {b.customerDetails.phone}
                        </p>
                      </td>
                      <td className="py-3 pr-4 text-xs text-zinc-300">
                        {b.car ? `${b.car.brand} ${b.car.name}` : "Vehicle"}
                      </td>
                      <td className="py-3 pr-4 text-xs text-[#A0A0A0]">
                        {new Date(
                          b.requestedSchedule.pickupDateTime
                        ).toLocaleDateString()}{" "}
                        →{" "}
                        {new Date(
                          b.requestedSchedule.returnDateTime
                        ).toLocaleDateString()}
                      </td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={b.status} />
                      </td>
                      <td className="py-3 text-right">
                        <Link
                          href={`/admin/bookings/${b._id}`}
                          className="rounded-md bg-[#39FF14] px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-black hover:bg-[#57ff38]"
                        >
                          Review
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <PaginationControls
              pagination={pagination}
              loading={loading}
              itemLabel="bookings"
              onPageChange={(nextPage) => {
                setLoading(true);
                setPage(nextPage);
              }}
              onLimitChange={(nextLimit) => {
                setLoading(true);
                setPage(1);
                setLimit(nextLimit);
              }}
            />
          </>
        )}
      </div>
    </AdminShell>
  );
}
