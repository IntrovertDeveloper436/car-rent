"use client";

import React, { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  Edit,
  ExternalLink,
  Loader2,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { PaginationControls } from "@/components/PaginationControls";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/context/AuthContext";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import type { PaginationMeta } from "@/lib/pagination";
import type {
  CarAvailabilityStatus,
  CarCategory,
  PublicCar,
} from "@/types/models";

const INITIAL_PAGINATION: PaginationMeta = {
  page: 1,
  limit: 12,
  total: 0,
  totalPages: 1,
  hasMore: false,
  hasPrev: false,
};

const CATEGORIES: Array<"ALL" | CarCategory> = [
  "ALL",
  "HATCHBACK",
  "SEDAN",
  "SUV",
  "MUV",
  "LUXURY",
  "OTHER",
];

const STATUSES: Array<"ALL" | CarAvailabilityStatus> = [
  "ALL",
  "AVAILABLE",
  "MAINTENANCE",
  "INACTIVE",
];

function AdminCarsContent() {
  const { authFetch, profile } = useAuth();
  const searchParams = useSearchParams();
  const savedParam = searchParams.get("saved");

  const [cars, setCars] = useState<PublicCar[]>([]);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 280);
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | CarCategory>(
    "ALL"
  );
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | CarAvailabilityStatus
  >("ALL");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(12);
  const [pagination, setPagination] =
    useState<PaginationMeta>(INITIAL_PAGINATION);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(() =>
    savedParam === "created"
      ? "Vehicle added to the fleet successfully."
      : savedParam === "updated"
      ? "Vehicle changes saved successfully."
      : null
  );
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [confirmDeleteCar, setConfirmDeleteCar] = useState<PublicCar | null>(
    null
  );
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.role !== "ADMIN") return;
    let active = true;
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", String(limit));
    if (debouncedSearch.trim()) params.set("q", debouncedSearch.trim());
    if (categoryFilter !== "ALL") params.set("category", categoryFilter);
    if (statusFilter !== "ALL") params.set("status", statusFilter);

    authFetch(`/api/admin/cars?${params.toString()}`)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok) {
          setError(data.error || "Failed to load vehicles.");
          return;
        }
        setError(null);
        setCars(data.cars || []);
        if (data.pagination) {
          setPagination(data.pagination);
        }
      })
      .catch(() => {
        if (active) setError("Could not load vehicles.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authFetch, profile, page, limit, debouncedSearch, categoryFilter, statusFilter]);

  const handleStatusChange = async (
    car: PublicCar,
    nextStatus: CarAvailabilityStatus
  ) => {
    if (car.availabilityStatus === nextStatus) return;
    setUpdatingId(car._id);
    setError(null);
    setNotice(null);

    try {
      const res = await authFetch(`/api/admin/cars/${car._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ availabilityStatus: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok || !data.car) {
        setError(data.error || "Failed to update availability status.");
        return;
      }
      setCars((prev) =>
        prev.map((item) => (item._id === car._id ? data.car : item))
      );
      setNotice(
        `${car.brand} ${car.name} status updated to ${nextStatus}.`
      );
    } catch {
      setError("Failed to update availability status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!confirmDeleteCar) return;
    const car = confirmDeleteCar;
    setDeletingId(car._id);
    setError(null);
    setNotice(null);

    try {
      const res = await authFetch(`/api/admin/cars/${car._id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to delete vehicle.");
        setConfirmDeleteCar(null);
        return;
      }
      setCars((prev) => prev.filter((item) => item._id !== car._id));
      setPagination((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));
      setNotice(`${car.brand} ${car.name} (${car.registrationNumber}) removed from active fleet.`);
      setConfirmDeleteCar(null);
    } catch {
      setError("Failed to delete vehicle.");
    } finally {
      setDeletingId(null);
    }
  };

  const selectClass =
    "rounded-md border border-zinc-800 bg-[#050505] px-3 py-2 text-xs font-medium text-white outline-none transition focus:border-[#39FF14]";

  return (
    <AdminShell
      title="Vehicle Management"
      description="Create, inspect, edit, toggle availability, and remove fleet vehicles."
      actions={
        <Link
          href="/admin/cars/add"
          className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#39FF14] px-4 py-2 text-xs font-bold uppercase tracking-wider text-black hover:bg-[#57ff38] sm:w-auto"
        >
          <Plus className="h-4 w-4" />
          Add Vehicle
        </Link>
      }
    >
      <div className="rounded-lg border border-zinc-800 bg-[#111111] p-4 sm:p-5">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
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
                placeholder="Search name, brand, model, reg..."
                className="w-full rounded-md border border-zinc-800 bg-[#050505] py-2 pl-9 pr-3 text-sm text-white outline-none focus:border-[#39FF14]"
              />
            </div>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => {
                setLoading(true);
                setPage(1);
                setCategoryFilter(e.target.value as "ALL" | CarCategory);
              }}
              className={selectClass}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === "ALL" ? "All Categories" : cat}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setLoading(true);
                setPage(1);
                setStatusFilter(
                  e.target.value as "ALL" | CarAvailabilityStatus
                );
              }}
              className={selectClass}
            >
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st === "ALL" ? "All Statuses" : st}
                </option>
              ))}
            </select>
          </div>

          <span className="text-xs text-[#A0A0A0]">
            {pagination.total} total vehicles
          </span>
        </div>

        {notice && (
          <div className="mb-4 flex items-center justify-between gap-2 rounded-md border border-[#39FF14]/40 bg-[#39FF14]/10 p-3 text-xs text-[#39FF14]">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {notice}
            </span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-[11px] font-bold uppercase tracking-wider hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-[#39FF14]" />
          </div>
        ) : cars.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#A0A0A0]">
            No vehicles match your filters. Click &ldquo;Add Vehicle&rdquo; to
            create a new listing.
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="space-y-3 md:hidden">
              {cars.map((car) => {
                const thumb =
                  car.images.find((i) => i.isPrimary)?.url ||
                  car.images[0]?.url;
                return (
                  <div
                    key={car._id}
                    className="rounded-lg border border-zinc-800 bg-[#050505] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded bg-zinc-900">
                          {thumb ? (
                            <Image
                              src={thumb}
                              alt={car.name}
                              fill
                              loading="lazy"
                              sizes="64px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-zinc-600">
                              <Car className="h-4 w-4" />
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-white">
                            {car.brand} {car.name}
                          </p>
                          <p className="font-mono text-[11px] text-[#39FF14]">
                            {car.registrationNumber}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={car.availabilityStatus} />
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs text-[#A0A0A0]">
                      <span>
                        {car.category} · {car.year}
                      </span>
                      <span className="font-semibold text-white">
                        ₹{car.pricing.pricePerDay.toLocaleString("en-IN")}/day
                      </span>
                    </div>

                    <div className="mt-3">
                      <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#A0A0A0]">
                        Quick Status Update
                      </label>
                      <select
                        value={car.availabilityStatus}
                        disabled={updatingId === car._id}
                        onChange={(e) =>
                          handleStatusChange(
                            car,
                            e.target.value as CarAvailabilityStatus
                          )
                        }
                        className="w-full rounded-md border border-zinc-800 bg-[#111111] px-2.5 py-2 text-xs text-white outline-none focus:border-[#39FF14] disabled:opacity-50"
                      >
                        <option value="AVAILABLE">AVAILABLE</option>
                        <option value="MAINTENANCE">MAINTENANCE</option>
                        <option value="INACTIVE">INACTIVE</option>
                      </select>
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-2">
                      <Link
                        href={`/cars/${car._id}`}
                        className="inline-flex items-center justify-center gap-1 rounded-md border border-zinc-800 py-2 text-xs font-semibold text-zinc-300 hover:border-[#39FF14] hover:text-[#39FF14]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        View
                      </Link>
                      <Link
                        href={`/admin/cars/edit/${car._id}`}
                        className="inline-flex items-center justify-center gap-1 rounded-md border border-zinc-700 py-2 text-xs font-semibold text-zinc-200 hover:border-[#39FF14]"
                      >
                        <Edit className="h-3.5 w-3.5" />
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteCar(car)}
                        disabled={deletingId === car._id}
                        className="inline-flex items-center justify-center gap-1 rounded-md border border-rose-500/40 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-950/40 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-800 text-xs uppercase text-[#A0A0A0]">
                  <tr>
                    <th className="py-3 pr-4">Vehicle</th>
                    <th className="py-3 pr-4">Reg. Number</th>
                    <th className="py-3 pr-4">Category</th>
                    <th className="py-3 pr-4">Price/Day</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80">
                  {cars.map((car) => {
                    const thumb =
                      car.images.find((i) => i.isPrimary)?.url ||
                      car.images[0]?.url;
                    return (
                      <tr key={car._id}>
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-3">
                            <div className="relative h-11 w-16 shrink-0 overflow-hidden rounded bg-zinc-900">
                              {thumb ? (
                                <Image
                                  src={thumb}
                                  alt={car.name}
                                  fill
                                  sizes="64px"
                                  className="object-cover"
                                />
                              ) : (
                                <div className="flex h-full items-center justify-center text-zinc-600">
                                  <Car className="h-4 w-4" />
                                </div>
                              )}
                            </div>
                            <div>
                              <p className="font-semibold text-white">
                                {car.brand} {car.name}
                              </p>
                              <p className="text-xs text-[#A0A0A0]">
                                {car.model} · {car.year}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-zinc-300">
                          {car.registrationNumber}
                        </td>
                        <td className="py-3 pr-4 text-xs text-zinc-300">
                          {car.category}
                        </td>
                        <td className="py-3 pr-4 font-medium text-white">
                          ₹{car.pricing.pricePerDay.toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2">
                            <select
                              aria-label={`Change status for ${car.name}`}
                              value={car.availabilityStatus}
                              disabled={updatingId === car._id}
                              onChange={(e) =>
                                handleStatusChange(
                                  car,
                                  e.target.value as CarAvailabilityStatus
                                )
                              }
                              className="rounded border border-zinc-800 bg-[#050505] px-2 py-1 text-xs font-semibold text-white outline-none focus:border-[#39FF14] disabled:opacity-50"
                            >
                              <option value="AVAILABLE">AVAILABLE</option>
                              <option value="MAINTENANCE">MAINTENANCE</option>
                              <option value="INACTIVE">INACTIVE</option>
                            </select>
                            {updatingId === car._id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#39FF14]" />
                            ) : (
                              <StatusBadge status={car.availabilityStatus} />
                            )}
                          </div>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <Link
                              href={`/cars/${car._id}`}
                              className="inline-flex items-center gap-1 rounded-md border border-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-300 hover:border-[#39FF14] hover:text-[#39FF14]"
                              title="View public vehicle page"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              View
                            </Link>
                            <Link
                              href={`/admin/cars/edit/${car._id}`}
                              className="inline-flex items-center gap-1 rounded-md border border-zinc-700 px-2.5 py-1 text-xs font-medium text-zinc-200 hover:border-[#39FF14]"
                            >
                              <Edit className="h-3.5 w-3.5" />
                              Edit
                            </Link>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCar(car)}
                              disabled={deletingId === car._id}
                              className="inline-flex items-center gap-1 rounded-md border border-rose-500/40 px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-950/40 disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <PaginationControls
              pagination={pagination}
              loading={loading}
              itemLabel="vehicles"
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

      {/* Delete Confirmation Modal */}
      {confirmDeleteCar && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-car-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-[#111111] p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-rose-500/40 bg-rose-950/50 text-rose-400">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h2
                  id="delete-car-title"
                  className="font-display text-sm font-bold uppercase tracking-wider text-white"
                >
                  Remove Vehicle From Active Fleet
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[#A0A0A0]">
                  Confirm removing{" "}
                  <strong className="text-white">
                    {confirmDeleteCar.brand} {confirmDeleteCar.name} (
                    {confirmDeleteCar.registrationNumber})
                  </strong>
                  ? Historical bookings are preserved via soft-delete, and removal
                  is blocked if the vehicle has approved or active rentals.
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmDeleteCar(null)}
                disabled={Boolean(deletingId)}
                className="rounded-md border border-zinc-700 bg-[#050505] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-200 hover:border-zinc-500 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={Boolean(deletingId)}
                className="inline-flex items-center justify-center gap-2 rounded-md border border-rose-500/60 bg-rose-600 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {deletingId && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

export default function AdminCarsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#050505]">
          <Loader2 className="h-6 w-6 animate-spin text-[#39FF14]" />
        </div>
      }
    >
      <AdminCarsContent />
    </Suspense>
  );
}
