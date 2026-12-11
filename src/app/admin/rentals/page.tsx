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

type RentalRow = PublicBooking & { isOverdue?: boolean };

const INITIAL_PAGINATION: PaginationMeta = {
  page: 1,
  limit: 12,
  total: 0,
  totalPages: 1,
  hasMore: false,
  hasPrev: false,
};

export default function AdminRentalsPage() {
  const { authFetch, profile } = useAuth();
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 280);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(12);
  const [rentals, setRentals] = useState<RentalRow[]>([]);
  const [pagination, setPagination] =
    useState<PaginationMeta>(INITIAL_PAGINATION);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile?.role !== "ADMIN") return;
    let active = true;
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (filter !== "ALL") params.set("status", filter);
    if (debouncedSearch.trim()) params.set("q", debouncedSearch.trim());

    authFetch(`/api/admin/rentals?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : { rentals: [] }))
      .then((data) => {
        if (!active) return;
        setRentals(data.rentals || []);
        if (data.pagination) setPagination(data.pagination);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authFetch, profile, filter, page, limit, debouncedSearch]);

  return (
    <AdminShell
      title="Rental Handover & Returns"
      description="Track approved pickups, monitor active/overdue rentals, and record vehicle returns."
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {[
            { key: "ALL", label: "All Rentals" },
            { key: "APPROVED", label: "Awaiting Handover" },
            { key: "ACTIVE", label: "Active" },
            { key: "COMPLETED", label: "Completed" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setLoading(true);
                setPage(1);
                setFilter(tab.key);
              }}
              className={`rounded-md px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition ${
                filter === tab.key
                  ? "bg-[#39FF14] text-black"
                  : "border border-zinc-800 bg-[#111111] text-zinc-300 hover:border-zinc-600 hover:text-white"
              }`}
            >
              {tab.label}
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

      <div className="rounded-lg border border-zinc-800 bg-[#111111] p-4 sm:p-5">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-[#39FF14]" />
          </div>
        ) : rentals.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#A0A0A0]">
            No rentals in this category.
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="space-y-3 md:hidden">
              {rentals.map((r) => (
                <div
                  key={r._id}
                  className="rounded-lg border border-zinc-800 bg-[#050505] p-4 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-[#39FF14]">
                      {r.bookingNumber}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <StatusBadge status={r.status} />
                      {r.isOverdue && <StatusBadge status="OVERDUE" />}
                    </div>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-white">
                    {r.car ? `${r.car.brand} ${r.car.name}` : "Vehicle"}
                  </p>
                  <p className="mt-1 text-[#A0A0A0]">
                    {r.customerDetails.name} · {r.customerDetails.phone}
                  </p>
                  <p className="mt-1 text-zinc-400">
                    Deadline:{" "}
                    {r.approvedSchedule
                      ? new Date(
                          r.approvedSchedule.returnDateTime
                        ).toLocaleString()
                      : "—"}
                  </p>
                  <Link
                    href={`/admin/rentals/${r._id}`}
                    className="mt-3 block rounded-md bg-[#39FF14] py-2 text-center text-xs font-bold uppercase tracking-wider text-black"
                  >
                    {r.status === "APPROVED"
                      ? "Handover"
                      : r.status === "ACTIVE"
                        ? "Process Return"
                        : "View"}
                  </Link>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-800 text-xs uppercase text-[#A0A0A0]">
                  <tr>
                    <th className="py-3 pr-4">Booking</th>
                    <th className="py-3 pr-4">Customer</th>
                    <th className="py-3 pr-4">Vehicle</th>
                    <th className="py-3 pr-4">Return Deadline</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80">
                  {rentals.map((r) => (
                    <tr key={r._id}>
                      <td className="py-3 pr-4 font-mono text-xs font-semibold text-[#39FF14]">
                        {r.bookingNumber}
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        <p className="font-semibold text-white">
                          {r.customerDetails.name}
                        </p>
                        <p className="text-[#A0A0A0]">
                          {r.customerDetails.phone}
                        </p>
                      </td>
                      <td className="py-3 pr-4 text-xs text-zinc-300">
                        {r.car ? `${r.car.brand} ${r.car.name}` : "Vehicle"}
                      </td>
                      <td className="py-3 pr-4 text-xs text-zinc-300">
                        {r.approvedSchedule
                          ? new Date(
                              r.approvedSchedule.returnDateTime
                            ).toLocaleString()
                          : "—"}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-1.5">
                          <StatusBadge status={r.status} />
                          {r.isOverdue && <StatusBadge status="OVERDUE" />}
                        </div>
                      </td>
                      <td className="py-3 text-right">
                        <Link
                          href={`/admin/rentals/${r._id}`}
                          className="rounded-md bg-[#39FF14] px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-black hover:bg-[#57ff38]"
                        >
                          {r.status === "APPROVED"
                            ? "Handover"
                            : r.status === "ACTIVE"
                              ? "Process Return"
                              : "View"}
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
              itemLabel="rentals"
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
