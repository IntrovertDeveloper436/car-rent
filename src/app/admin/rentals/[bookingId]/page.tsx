"use client";

import React, { Suspense, use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/context/AuthContext";
import { toDateTimeLocalValue } from "@/lib/date-utils";
import {
  RENTAL_FINE_RATES,
  calculateTieredLateReturnFee,
} from "@/lib/rental-fines";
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

  // Return form + agreement fines
  const [returnTime, setReturnTime] = useState(toDateTimeLocalValue(new Date()));
  const [returnCondition, setReturnCondition] = useState(
    "Returned clean, no new damage"
  );
  const [lateCharges, setLateCharges] = useState("0");
  const [lateManuallyEdited, setLateManuallyEdited] = useState(false);
  const [smokingViolation, setSmokingViolation] = useState(false);
  const [drinkAndDriveViolation, setDrinkAndDriveViolation] = useState(false);
  const [dirtyInteriorViolation, setDirtyInteriorViolation] = useState(false);
  const [overspeedMinutes, setOverspeedMinutes] = useState("0");
  const [otherDamageCharges, setOtherDamageCharges] = useState("0");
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
        if (data.suggestedLateCharge !== undefined) {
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

  const liveLateBreakdown = useMemo(() => {
    if (!booking) return null;
    const deadlineRaw =
      booking.approvedSchedule?.returnDateTime ||
      booking.requestedSchedule.returnDateTime;
    const deadline = new Date(deadlineRaw);
    const actual = new Date(returnTime);
    return calculateTieredLateReturnFee(deadline, actual);
  }, [booking, returnTime]);

  const computedViolationsTotal = useMemo(() => {
    const smoking = smokingViolation ? RENTAL_FINE_RATES.smokingInsideCar : 0;
    const drinkDrive = drinkAndDriveViolation
      ? RENTAL_FINE_RATES.drinkAndDrive
      : 0;
    const dirty = dirtyInteriorViolation
      ? RENTAL_FINE_RATES.dirtyingInterior
      : 0;
    const overspeed =
      Math.max(0, Math.floor(Number(overspeedMinutes) || 0)) *
      RENTAL_FINE_RATES.overspeedPerMinute;
    const other = Math.max(0, Number(otherDamageCharges) || 0);
    return smoking + drinkDrive + dirty + overspeed + other;
  }, [
    smokingViolation,
    drinkAndDriveViolation,
    dirtyInteriorViolation,
    overspeedMinutes,
    otherDamageCharges,
  ]);

  const liveFinalAmount = useMemo(() => {
    if (!booking) return 0;
    const late = Math.max(0, Number(lateCharges) || 0);
    return booking.pricing.totalAmount + late + computedViolationsTotal;
  }, [booking, lateCharges, computedViolationsTotal]);

  const handleReturnTimeChange = (value: string) => {
    setReturnTime(value);
    if (!booking || lateManuallyEdited) return;
    const deadlineRaw =
      booking.approvedSchedule?.returnDateTime ||
      booking.requestedSchedule.returnDateTime;
    const breakdown = calculateTieredLateReturnFee(
      new Date(deadlineRaw),
      new Date(value)
    );
    setLateCharges(String(breakdown.totalLateFee));
  };

  const handleHandover = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await authFetch(`/api/admin/rentals/${bookingId}/handover`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          actualPickupDateTime: new Date(pickupTime).toISOString(),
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
          actualReturnDateTime: new Date(returnTime).toISOString(),
          vehicleCondition: returnCondition,
          lateCharges: Math.max(0, Number(lateCharges) || 0),
          smokingViolation,
          drinkAndDriveViolation,
          dirtyInteriorViolation,
          overspeedMinutes: Math.max(
            0,
            Math.floor(Number(overspeedMinutes) || 0)
          ),
          otherDamageCharges: Math.max(0, Number(otherDamageCharges) || 0),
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
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
              Rental is OVERDUE by {overdueHours} hour(s). Tiered agreement
              delay fee (1st hr ₹400, 2nd hr ₹300, 3rd+ hr ₹200/hr) has been
              pre-filled below.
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
                <strong className="text-white">Customer:</strong>{" "}
                {booking.customerDetails.name} ({booking.customerDetails.phone})
              </p>
              {booking.customerDetails.aadhaarNumber && (
                <p>
                  <strong className="text-white">Aadhaar:</strong>{" "}
                  <span className="font-mono text-[#39FF14]">
                    {booking.customerDetails.aadhaarNumber}
                  </span>
                </p>
              )}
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
              <p>
                <strong className="text-white">Plan:</strong>{" "}
                {booking.pricing.durationType === "12_HOURS"
                  ? "12 Hours Package"
                  : `${booking.pricing.rentalDays} Day(s) Daily`}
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
                    <label className={labelClass}>
                      Actual Pickup Date &amp; Time
                    </label>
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
                  className="space-y-5 rounded-lg border border-zinc-800 bg-[#111111] p-5"
                >
                  <h2 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-white">
                    <CheckCircle2 className="h-5 w-5 text-[#39FF14]" />
                    Process Vehicle Return &amp; Fines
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
                        onChange={(e) => handleReturnTimeChange(e.target.value)}
                        className={inputClass}
                      />
                    </div>

                    {/* Tiered Delay Fee Breakdown */}
                    <div className="sm:col-span-2 rounded-md border border-zinc-800 bg-[#050505] p-3.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold uppercase tracking-wider text-[#A0A0A0]">
                          Late Return Delay Calculation
                        </span>
                        <span className="font-mono text-[#39FF14]">
                          {liveLateBreakdown?.overdueHours || 0} overdue hr(s)
                        </span>
                      </div>
                      {liveLateBreakdown && liveLateBreakdown.overdueHours > 0 ? (
                        <p className="mt-1.5 text-amber-300">
                          1st hr: ₹{liveLateBreakdown.firstHourFee}
                          {liveLateBreakdown.secondHourFee > 0
                            ? ` + 2nd hr: ₹${liveLateBreakdown.secondHourFee}`
                            : ""}
                          {liveLateBreakdown.thirdAndExtraFee > 0
                            ? ` + ${liveLateBreakdown.thirdAndExtraHours} hr(s) × ₹200: ₹${liveLateBreakdown.thirdAndExtraFee}`
                            : ""}{" "}
                          = <strong>₹{liveLateBreakdown.totalLateFee}</strong>
                        </p>
                      ) : (
                        <p className="mt-1 text-zinc-400">
                          Returned within approved deadline (₹0 delay fee).
                        </p>
                      )}
                    </div>

                    <div>
                      <label className={labelClass}>
                        Late Delay Charges (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={lateCharges}
                        onChange={(e) => {
                          setLateManuallyEdited(true);
                          setLateCharges(e.target.value);
                        }}
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>
                        Overspeeding &gt; 80 km/h (Minutes × ₹200)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={overspeedMinutes}
                        onChange={(e) => setOverspeedMinutes(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  {/* Agreement Violation Checkboxes */}
                  <div className="space-y-2.5 rounded-md border border-zinc-800 bg-[#050505] p-4 text-xs">
                    <p className="font-semibold uppercase tracking-wider text-[#A0A0A0]">
                      Agreement Violation Fines
                    </p>
                    <label className="flex cursor-pointer items-center justify-between gap-3 rounded border border-zinc-800/80 px-3 py-2 hover:border-zinc-700">
                      <span className="flex items-center gap-2 text-zinc-200">
                        <input
                          type="checkbox"
                          checked={smokingViolation}
                          onChange={(e) => setSmokingViolation(e.target.checked)}
                          className="h-4 w-4 accent-[#39FF14]"
                        />
                        Smoking inside car
                      </span>
                      <span className="font-mono font-semibold text-amber-300">
                        +₹{RENTAL_FINE_RATES.smokingInsideCar}
                      </span>
                    </label>

                    <label className="flex cursor-pointer items-center justify-between gap-3 rounded border border-zinc-800/80 px-3 py-2 hover:border-zinc-700">
                      <span className="flex items-center gap-2 text-zinc-200">
                        <input
                          type="checkbox"
                          checked={dirtyInteriorViolation}
                          onChange={(e) =>
                            setDirtyInteriorViolation(e.target.checked)
                          }
                          className="h-4 w-4 accent-[#39FF14]"
                        />
                        Dirtying the inside of the vehicle
                      </span>
                      <span className="font-mono font-semibold text-amber-300">
                        +₹{RENTAL_FINE_RATES.dirtyingInterior.toLocaleString("en-IN")}
                      </span>
                    </label>

                    <label className="flex cursor-pointer items-center justify-between gap-3 rounded border border-zinc-800/80 px-3 py-2 hover:border-zinc-700">
                      <span className="flex items-center gap-2 text-zinc-200">
                        <input
                          type="checkbox"
                          checked={drinkAndDriveViolation}
                          onChange={(e) =>
                            setDrinkAndDriveViolation(e.target.checked)
                          }
                          className="h-4 w-4 accent-[#39FF14]"
                        />
                        Drink and drive
                      </span>
                      <span className="font-mono font-semibold text-rose-400">
                        +₹{RENTAL_FINE_RATES.drinkAndDrive.toLocaleString("en-IN")}
                      </span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>
                        Other Loss / Damage / Traffic Penalty (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={otherDamageCharges}
                        onChange={(e) => setOtherDamageCharges(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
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

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#39FF14]/35 bg-[#39FF14]/10 px-4 py-3 text-xs">
                    <span className="font-semibold uppercase tracking-wider text-zinc-200">
                      Final Settled Total (Rental + Delay + Fines)
                    </span>
                    <span className="font-display text-base font-bold text-[#39FF14]">
                      ₹{liveFinalAmount.toLocaleString("en-IN")}
                    </span>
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
                    · <strong className="text-white">Fines &amp; Damage:</strong>{" "}
                    ₹
                    {booking.returnDetails.damageCharges.toLocaleString("en-IN")}
                  </p>
                  {booking.returnDetails.finesBreakdown && (
                    <div className="rounded-md border border-zinc-800 bg-[#050505] p-3 text-[11px] text-[#A0A0A0]">
                      <p>
                        Delay ({booking.returnDetails.finesBreakdown.overdueHours}h): ₹
                        {booking.returnDetails.finesBreakdown.lateDelayCharges} ·
                        Smoking: ₹
                        {booking.returnDetails.finesBreakdown.smokingFine} ·
                        Dirtying: ₹
                        {booking.returnDetails.finesBreakdown.dirtyingFine} ·
                        Drink &amp; Drive: ₹
                        {booking.returnDetails.finesBreakdown.drinkAndDriveFine} ·
                        Overspeed ({booking.returnDetails.finesBreakdown.overspeedMinutes}m): ₹
                        {booking.returnDetails.finesBreakdown.overspeedFine} ·
                        Other: ₹
                        {booking.returnDetails.finesBreakdown.otherDamageCharges}
                      </p>
                    </div>
                  )}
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
