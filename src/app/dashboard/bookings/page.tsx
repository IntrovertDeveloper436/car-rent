"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { CustomerShell } from "@/components/CustomerShell";
import { PaginationControls } from "@/components/PaginationControls";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/context/AuthContext";
import type { PaginationMeta } from "@/lib/pagination";
import { isSameDayInIST } from "@/lib/rental-fines";
import type { PublicBooking } from "@/types/models";

const INITIAL_PAGINATION: PaginationMeta = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 1,
  hasMore: false,
  hasPrev: false,
};

const TABS = [
  { key: "ALL", label: "All Bookings" },
  { key: "PENDING", label: "Pending" },
  { key: "APPROVED", label: "Approved" },
  { key: "ACTIVE", label: "Active" },
  { key: "COMPLETED", label: "Completed" },
  { key: "REJECTED_CANCELLED", label: "Rejected / Cancelled" },
];

export default function CustomerBookingsPage() {
  const { authFetch, user } = useAuth();
  const [tab, setTab] = useState("ALL");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [bookings, setBookings] = useState<PublicBooking[]>([]);
  const [pagination, setPagination] =
    useState<PaginationMeta>(INITIAL_PAGINATION);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    authFetch(`/api/bookings/my-bookings?status=${tab}&page=${page}&limit=${limit}`)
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
  }, [authFetch, user, tab, page, limit]);

  const handleCancel = async (booking: PublicBooking) => {
    const pickupDate = new Date(
      booking.approvedSchedule?.pickupDateTime ||
        booking.requestedSchedule.pickupDateTime
    );
    const sameDay = isSameDayInIST(pickupDate);
    const confirmMsg = sameDay
      ? `Cancel booking ${booking.bookingNumber}? Since this is a same-day cancellation, the full rental amount (₹${booking.pricing.baseAmount.toLocaleString("en-IN")}) must be paid per the hire agreement.`
      : `Cancel booking ${booking.bookingNumber}?`;

    if (!window.confirm(confirmMsg)) return;
    setCancellingId(booking._id);
    setError(null);

    try {
      const res = await authFetch(`/api/bookings/${booking._id}/cancel`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Cancelled by customer" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not cancel booking.");
        return;
      }
      setBookings((prev) =>
        prev.map((item) => (item._id === booking._id ? data.booking : item))
      );
    } catch {
      setError("Failed to cancel booking.");
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <CustomerShell
      title="My Bookings"
      description="Filter your booking requests, review approved schedules, or cancel pending requests."
    >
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

      {error && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-[#39FF14]" />
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-lg border border-dashed border-zinc-800 bg-[#111111] p-12 text-center text-sm text-[#A0A0A0]">
          No bookings found in this category.
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <article
              key={b._id}
              className="rounded-lg border border-zinc-800 bg-[#111111] p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#39FF14]">
                      {b.bookingNumber}
                    </span>
                    <StatusBadge status={b.status} />
                  </div>
                  <h2 className="mt-1 font-display text-base font-bold text-white">
                    {b.car
                      ? `${b.car.brand} ${b.car.name} (${b.car.year})`
                      : "Vehicle"}
                  </h2>
                </div>

                <div className="text-left sm:text-right">
                  <p className="font-display text-base font-bold text-white">
                    ₹
                    {(
                      b.returnDetails?.finalAmount ?? b.pricing.totalAmount
                    ).toLocaleString("en-IN")}
                  </p>
                  <p className="text-xs text-[#A0A0A0]">
                    {b.pricing.durationType === "12_HOURS"
                      ? "12 Hours Package"
                      : `${b.pricing.rentalDays} day(s)`}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 rounded-md border border-zinc-800 bg-[#050505] p-3.5 text-xs sm:grid-cols-2">
                <div>
                  <p className="font-semibold uppercase tracking-wider text-[#A0A0A0]">
                    Requested Period
                  </p>
                  <p className="mt-0.5 text-zinc-100">
                    {new Date(b.requestedSchedule.pickupDateTime).toLocaleString()}{" "}
                    →{" "}
                    {new Date(b.requestedSchedule.returnDateTime).toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="font-semibold uppercase tracking-wider text-[#A0A0A0]">
                    Admin-Approved Period
                  </p>
                  <p className="mt-0.5 text-zinc-100">
                    {b.approvedSchedule
                      ? `${new Date(b.approvedSchedule.pickupDateTime).toLocaleString()} → ${new Date(b.approvedSchedule.returnDateTime).toLocaleString()}`
                      : "Awaiting approval"}
                  </p>
                </div>
              </div>

              {b.cancellation?.isSameDayCancellation && (
                <p className="mt-3 text-xs text-amber-300">
                  <strong>Same-Day Cancellation Charge:</strong> Full rental
                  amount ₹
                  {(b.cancellation.cancellationFee || b.pricing.baseAmount).toLocaleString(
                    "en-IN"
                  )}{" "}
                  applicable per agreement.
                </p>
              )}
              {b.adminDecision?.remarks && (
                <p className="mt-3 text-xs text-zinc-300">
                  <strong>Admin Remarks:</strong> {b.adminDecision.remarks}
                </p>
              )}
              {b.adminDecision?.rejectionReason && (
                <p className="mt-3 text-xs text-rose-300">
                  <strong>Rejection Reason:</strong>{" "}
                  {b.adminDecision.rejectionReason}
                </p>
              )}

              <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
                <Link
                  href={`/dashboard/bookings/${b._id}`}
                  className="rounded-md bg-[#39FF14] px-4 py-2 text-center text-xs font-bold uppercase tracking-wider text-black hover:bg-[#57ff38]"
                >
                  View Details
                </Link>
                {(b.status === "PENDING" || b.status === "APPROVED") && (
                  <button
                    type="button"
                    onClick={() => handleCancel(b)}
                    disabled={cancellingId === b._id}
                    className="inline-flex items-center justify-center gap-1 rounded-md border border-rose-500/40 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-rose-300 hover:bg-rose-950/40 disabled:opacity-50"
                  >
                    {cancellingId === b._id && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    Cancel Request
                  </button>
                )}
              </div>
            </article>
          ))}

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
        </div>
      )}
    </CustomerShell>
  );
}
