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
import type { PublicUser } from "@/types/models";

type CustomerRow = PublicUser & {
  totalBookings: number;
  activeRentals: number;
};

const INITIAL_PAGINATION: PaginationMeta = {
  page: 1,
  limit: 12,
  total: 0,
  totalPages: 1,
  hasMore: false,
  hasPrev: false,
};

export default function AdminCustomersPage() {
  const { authFetch, profile } = useAuth();
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 280);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(12);
  const [pagination, setPagination] =
    useState<PaginationMeta>(INITIAL_PAGINATION);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.role !== "ADMIN") return;
    let active = true;
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (debouncedSearch.trim()) params.set("q", debouncedSearch.trim());

    authFetch(`/api/admin/customers?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : { customers: [] }))
      .then((data) => {
        if (!active) return;
        setCustomers(data.customers || []);
        if (data.pagination) setPagination(data.pagination);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authFetch, profile, page, limit, debouncedSearch]);

  const toggleStatus = async (customer: CustomerRow) => {
    const nextStatus =
      customer.accountStatus === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    setUpdatingId(customer._id);
    try {
      const res = await authFetch(`/api/admin/customers/${customer._id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountStatus: nextStatus }),
      });
      const data = await res.json();
      if (res.ok && data.customer) {
        setCustomers((prev) =>
          prev.map((c) =>
            c._id === customer._id
              ? { ...c, accountStatus: data.customer.accountStatus }
              : c
          )
        );
      }
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <AdminShell
      title="Customer Management"
      description="View registered customers, booking counts, and account status."
    >
      <div className="rounded-lg border border-zinc-800 bg-[#111111] p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setLoading(true);
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search customer name, email, phone..."
              className="w-full rounded-md border border-zinc-800 bg-[#050505] py-2 pl-9 pr-3 text-sm text-white outline-none focus:border-[#39FF14]"
            />
          </div>
          <span className="text-xs text-[#A0A0A0]">
            {pagination.total} customers
          </span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-[#39FF14]" />
          </div>
        ) : customers.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#A0A0A0]">
            No registered customers yet.
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="space-y-3 md:hidden">
              {customers.map((c) => (
                <div
                  key={c._id}
                  className="rounded-lg border border-zinc-800 bg-[#050505] p-4 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {c.name}
                      </p>
                      <p className="text-[#A0A0A0]">{c.email}</p>
                    </div>
                    <StatusBadge status={c.accountStatus} />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-zinc-400">
                    <span>Phone: {c.phone || "—"}</span>
                    <span>Bookings: {c.totalBookings}</span>
                    <span>Active: {c.activeRentals}</span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Link
                      href={`/admin/customers/${c._id}`}
                      className="rounded-md border border-zinc-700 py-2 text-center font-semibold text-zinc-200 hover:border-[#39FF14]"
                    >
                      View
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleStatus(c)}
                      disabled={updatingId === c._id}
                      className="rounded-md border border-zinc-700 py-2 font-semibold text-zinc-200 hover:border-[#39FF14] disabled:opacity-50"
                    >
                      {c.accountStatus === "ACTIVE" ? "Suspend" : "Reactivate"}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-800 text-xs uppercase text-[#A0A0A0]">
                  <tr>
                    <th className="py-3 pr-4">Customer</th>
                    <th className="py-3 pr-4">Phone</th>
                    <th className="py-3 pr-4">Registered</th>
                    <th className="py-3 pr-4">Bookings</th>
                    <th className="py-3 pr-4">Active</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80">
                  {customers.map((c) => (
                    <tr key={c._id}>
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-white">{c.name}</p>
                        <p className="text-xs text-[#A0A0A0]">{c.email}</p>
                      </td>
                      <td className="py-3 pr-4 text-xs text-zinc-300">
                        {c.phone || "—"}
                      </td>
                      <td className="py-3 pr-4 text-xs text-[#A0A0A0]">
                        {new Date(c.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 pr-4 text-xs font-medium">
                        {c.totalBookings}
                      </td>
                      <td className="py-3 pr-4 text-xs font-medium">
                        {c.activeRentals}
                      </td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={c.accountStatus} />
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/admin/customers/${c._id}`}
                            className="rounded-md border border-zinc-700 px-2.5 py-1 text-xs font-medium text-zinc-200 hover:border-[#39FF14]"
                          >
                            View
                          </Link>
                          <button
                            type="button"
                            onClick={() => toggleStatus(c)}
                            disabled={updatingId === c._id}
                            className="rounded-md border border-zinc-700 px-2.5 py-1 text-xs font-medium text-zinc-200 hover:border-[#39FF14] disabled:opacity-50"
                          >
                            {c.accountStatus === "ACTIVE"
                              ? "Suspend"
                              : "Reactivate"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <PaginationControls
              pagination={pagination}
              loading={loading}
              itemLabel="customers"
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
