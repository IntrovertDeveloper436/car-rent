"use client";

import React, { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/context/AuthContext";
import { toDateTimeLocalValue } from "@/lib/date-utils";
import type { PublicBooking } from "@/types/models";

function AdminRentalDetailContent({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = use(params);
  const { authFetch, profile } = useAuth();

  const [booking, setBooking] = useState<PublicBooking | null>(null);
  const [isOverdue, setIsOverdue] = useState(false);
  const [overdueHours, setOverdueHours] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Handover form
  const [pickupTime, setPickupTime] = useState(toDateTimeLocalValue(new Date()));
  const [handoverCondition, setHandoverCondition] = useState(
    "Clean, full tank, no dents"
  );
  const [handoverRemarks, setHandoverRemarks] = useState("");

  // Return form
  const [returnTime, setReturnTime] = useState(toDateTimeLocalValue(new Date()));
  const [returnCondition, setReturnCondition] = useState(
    "Returned clean, no new damage"
  );
  const [lateCharges, setLateCharges] = useState("0");
  const [damageCharges, setDamageCharges] = useState("0");
  const [returnRemarks, setReturnRemarks] = useState("");

  useEffect(() => {
    if (profile?.role !== "ADMIN") return;
    let active = true;
    authFetch(`/api/admin/rentals/${bookingId}`)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok || !data.booking) {
          setError(data.error || "Rental record not found.");
          return;
        }
        setBooking(data.booking);
        setIsOverdue(Boolean(data.isOverdue));
        setOverdueHours(Number(data.overdueHours || 0));
        if (data.suggestedLateCharge) {
          setLateCharges(String(data.suggestedLateCharge));
        }
      })
      .catch(() => {
        if (active) setError("Could not load rental record.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authFetch, bookingId, profile]);

  const handleHandover = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await authFetch(`/api/admin/rentals/${bookingId}/handover`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          actualPickupDateTime: pickupTime,
          vehicleCondition: handoverCondition,
          remarks: handoverRemarks,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Handover failed.");
      setBooking(data.booking);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Handover failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await authFetch(`/api/admin/rentals/${bookingId}/return`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          actualReturnDateTime: returnTime,
          vehicleCondition: returnCondition,
          lateCharges: Number(lateCharges) || 0,
          damageCharges: Number(damageCharges) || 0,
          remarks: returnRemarks,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Return failed.");
      setBooking(data.booking);
      setIsOverdue(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Return failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "w-full rounded-md border border-zinc-800 bg-[#050505] px-3 py-2.5 text-sm text-white outline-none transition focus:border-[#39FF14]";
  const labelClass =
    "mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#A0A0A0]";

  return (
    <AdminShell
      title={booking ? `Rental ${booking.bookingNumber}` : "Rental Details"}
      actions={
        <Link
          href="/admin/rentals"
          className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-[#111111] px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-200 transition hover:border-[#39FF14]/60 hover:text-[#39FF14]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Rentals
        </Link>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-[#39FF14]" />
        </div>
      ) : !booking ? (
        <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-6 text-sm text-rose-300">
          {error || "Rental not found."}
        </div>
      ) : (
        <div className="space-y-6">
          {error && (
            <div className="rounded-md border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-300">
              {error}
            </div>
          )}

          {isOverdue && (
            <div className="flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-950/40 p-4 text-xs font-semibold text-rose-200">
              <AlertTriangle className="h-4 w-4 text-rose-400" />
              Rental is OVERDUE by {overdueHours} hour(s). Suggested late
              charge has been pre-filled below.
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="space-y-3 rounded-lg border border-zinc-800 bg-[#111111] p-5 text-xs text-zinc-300 lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-bold uppercase tracking-wider text-white">
                  Summary
                </h2>
                <StatusBadge status={booking.status} />
              </div>
              <p>
                <strong className="text-white">Customer:</strong> {booking.customerDetails.name} (
                {booking.customerDetails.phone})
              </p>
              <p>
                <strong className="text-white">Driving Licence:</strong>{" "}
                <span className="font-mono text-[#39FF14]">
                  {booking.customerDetails.drivingLicenseNumber}
                </span>
              </p>
              <p>
                <strong className="text-white">Vehicle:</strong>{" "}
                {booking.car
                  ? `${booking.car.brand} ${booking.car.name} (${booking.car.registrationNumber})`
                  : "Vehicle"}
              </p>
              {booking.approvedSchedule && (
                <div className="rounded-md border border-zinc-800 bg-[#050505] p-3.5">
                  <p>
                    <strong className="text-white">Approved Pickup:</strong>{" "}
                    {new Date(
                      booking.approvedSchedule.pickupDateTime
                    ).toLocaleString()}
                  </p>
                  <p className="mt-1.5">
                    <strong className="text-white">Return Deadline:</strong>{" "}
                    {new Date(
                      booking.approvedSchedule.returnDateTime
                    ).toLocaleString()}
                  </p>
                </div>
              )}
              <p className="text-sm font-bold text-[#39FF14]">
                Expected Rental Total: ₹
                {booking.pricing.totalAmount.toLocaleString("en-IN")}
              </p>
            </section>

            <section className="lg:col-span-7">
              {booking.status === "APPROVED" && (
                <form
                  onSubmit={handleHandover}
                  className="space-y-4 rounded-lg border border-zinc-800 bg-[#111111] p-5"
                >
                  <h2 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-white">
                    <KeyRound className="h-5 w-5 text-[#39FF14]" />
                    Vehicle Handover
                  </h2>
                  <div>
                    <label className={labelClass}>Actual Pickup Date &amp; Time</label>
                    <input
                      type="datetime-local"
                      required
                      value={pickupTime}
                      onChange={(e) => setPickupTime(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Vehicle Condition</label>
                    <input
                      required
                      value={handoverCondition}
                      onChange={(e) => setHandoverCondition(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Handover Remarks</label>
                    <textarea
                      rows={2}
                      value={handoverRemarks}
                      onChange={(e) => setHandoverRemarks(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#39FF14] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-[#57ff38] disabled:opacity-50 sm:w-auto"
                  >
                    {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    Mark as Picked Up
                  </button>
                </form>
              )}

              {booking.status === "ACTIVE" && (
                <form
                  onSubmit={handleReturn}
                  className="space-y-4 rounded-lg border border-zinc-800 bg-[#111111] p-5"
                >
                  <h2 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-white">
                    <CheckCircle2 className="h-5 w-5 text-[#39FF14]" />
                    Process Vehicle Return
                  </h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className={labelClass}>
                        Actual Return Date &amp; Time
                      </label>
                      <input
                        type="datetime-local"
                        required
                        value={returnTime}
                        onChange={(e) => setReturnTime(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Late Charges (₹)</label>
                      <input
                        type="number"
                        min={0}
                        value={lateCharges}
                        onChange={(e) => setLateCharges(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Damage Charges (₹)</label>
                      <input
                        type="number"
                        min={0}
                        value={damageCharges}
                        onChange={(e) => setDamageCharges(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelClass}>Return Condition</label>
                      <input
                        required
                        value={returnCondition}
                        onChange={(e) => setReturnCondition(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelClass}>Return Remarks</label>
                      <textarea
                        rows={2}
                        value={returnRemarks}
                        onChange={(e) => setReturnRemarks(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#39FF14] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-[#57ff38] disabled:opacity-50 sm:w-auto"
                  >
                    {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    Mark as Returned &amp; Complete
                  </button>
                </form>
              )}

              {booking.status === "COMPLETED" && booking.returnDetails && (
                <div className="space-y-3 rounded-lg border border-[#39FF14]/30 bg-[#111111] p-5 text-xs text-zinc-300">
                  <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#39FF14]">
                    Rental Completed
                  </h2>
                  <p>
                    <strong className="text-white">Actual Pickup:</strong>{" "}
                    {booking.handover
                      ? new Date(
                          booking.handover.actualPickupDateTime
                        ).toLocaleString()
                      : "—"}
                  </p>
                  <p>
                    <strong className="text-white">Actual Return:</strong>{" "}
                    {new Date(
                      booking.returnDetails.actualReturnDateTime
                    ).toLocaleString()}
                  </p>
                  <p>
                    <strong className="text-white">Vehicle Condition:</strong>{" "}
                    {booking.returnDetails.vehicleCondition}
                  </p>
                  <p>
                    <strong className="text-white">Late Charges:</strong> ₹
                    {booking.returnDetails.lateCharges.toLocaleString("en-IN")}{" "}
                    · <strong className="text-white">Damage Charges:</strong> ₹
                    {booking.returnDetails.damageCharges.toLocaleString("en-IN")}
                  </p>
                  <p className="text-sm font-bold text-[#39FF14]">
                    Final Settled Amount: ₹
                    {booking.returnDetails.finalAmount.toLocaleString("en-IN")}
                  </p>
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

export default function AdminRentalDetailPage({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#050505]">
          <Loader2 className="h-6 w-6 animate-spin text-[#39FF14]" />
        </div>
      }
    >
      <AdminRentalDetailContent params={params} />
    </Suspense>
  );
}
