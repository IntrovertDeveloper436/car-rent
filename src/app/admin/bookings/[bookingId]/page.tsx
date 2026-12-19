"use client";

import React, { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, CheckCircle2, Loader2, XCircle } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { DocumentPreviewCard } from "@/components/DocumentPreviewCard";
import { RentalAgreementCard } from "@/components/RentalAgreementCard";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/context/AuthContext";
import { toDateTimeLocalValue } from "@/lib/date-utils";
import type { PublicBooking, PublicCar } from "@/types/models";

interface ConflictSummary {
  _id: string;
  bookingNumber: string;
  status: string;
  pickupDateTime: string;
  returnDateTime: string;
}

function AdminBookingDetailContent({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = use(params);
  const { authFetch, profile } = useAuth();
  const router = useRouter();

  const [booking, setBooking] = useState<PublicBooking | null>(null);
  const [car, setCar] = useState<PublicCar | null>(null);
  const [conflicts, setConflicts] = useState<ConflictSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [pickupDateTime, setPickupDateTime] = useState("");
  const [returnDateTime, setReturnDateTime] = useState("");
  const [pickupLocation, setPickupLocation] = useState("");
  const [additionalCharges, setAdditionalCharges] = useState("0");
  const [discount, setDiscount] = useState("0");
  const [remarks, setRemarks] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (profile?.role !== "ADMIN") return;
    let active = true;
    authFetch(`/api/admin/bookings/${bookingId}`)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok || !data.booking) {
          setError(data.error || "Booking not found.");
          return;
        }
        setBooking(data.booking);
        setCar(data.car || null);
        setConflicts(data.conflicts || []);
        const sched =
          data.booking.approvedSchedule || data.booking.requestedSchedule;
        setPickupDateTime(toDateTimeLocalValue(sched.pickupDateTime));
        setReturnDateTime(toDateTimeLocalValue(sched.returnDateTime));
        setPickupLocation(sched.pickupLocation || "");
      })
      .catch(() => {
        if (active) setError("Could not load booking details.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authFetch, bookingId, profile]);

  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await authFetch(`/api/admin/bookings/${bookingId}/approve`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pickupDateTime: new Date(pickupDateTime).toISOString(),
          returnDateTime: new Date(returnDateTime).toISOString(),
          pickupLocation,
          additionalCharges: Number(additionalCharges) || 0,
          discount: Number(discount) || 0,
          remarks,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Approval failed.");
      }
      setBooking(data.booking);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Approval failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectionReason.trim()) {
      setError("Please enter a rejection reason.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await authFetch(`/api/admin/bookings/${bookingId}/reject`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rejectionReason,
          remarks,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Rejection failed.");
      }
      setBooking(data.booking);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Rejection failed.");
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
      title={booking ? `Review ${booking.bookingNumber}` : "Review Booking"}
      actions={
        <Link
          href="/admin/bookings"
          className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-[#111111] px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-200 transition hover:border-[#39FF14]/60 hover:text-[#39FF14]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Bookings
        </Link>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-[#39FF14]" />
        </div>
      ) : !booking ? (
        <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-6 text-sm text-rose-300">
          {error || "Booking not found."}
        </div>
      ) : (
        <div className="space-y-6">
          {error && (
            <div className="rounded-md border border-rose-500/40 bg-rose-950/40 p-3 text-xs font-medium text-rose-300">
              {error}
            </div>
          )}

          {conflicts.length > 0 && booking.status === "PENDING" && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-950/40 p-4 text-xs text-amber-200">
              <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-amber-300">
                <AlertTriangle className="h-4 w-4" />
                Schedule Conflict Detected
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {conflicts.map((c) => (
                  <li key={c._id}>
                    {c.bookingNumber} ({c.status}):{" "}
                    {new Date(c.pickupDateTime).toLocaleString()} →{" "}
                    {new Date(c.returnDateTime).toLocaleString()}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Customer & Vehicle Info */}
            <div className="space-y-6 lg:col-span-6">
              <section className="rounded-lg border border-zinc-800 bg-[#111111] p-5 text-xs text-zinc-300">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="font-display text-sm font-bold uppercase tracking-wider text-white">
                    Customer Details
                  </h2>
                  <StatusBadge status={booking.status} />
                </div>
                <dl className="space-y-2.5">
                  <div>
                    <dt className="text-[11px] uppercase tracking-wider text-[#A0A0A0]">
                      Full Name &amp; S/o
                    </dt>
                    <dd className="font-semibold text-white">
                      {booking.customerDetails.name}
                      {booking.customerDetails.fatherName
                        ? ` · S/o ${booking.customerDetails.fatherName}`
                        : ""}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] uppercase tracking-wider text-[#A0A0A0]">
                      Email &amp; Phone
                    </dt>
                    <dd>
                      {booking.customerDetails.email} ·{" "}
                      {booking.customerDetails.phone}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] uppercase tracking-wider text-[#A0A0A0]">
                      Address
                    </dt>
                    <dd>
                      {booking.customerDetails.address.street},{" "}
                      {booking.customerDetails.address.city},{" "}
                      {booking.customerDetails.address.state}{" "}
                      {booking.customerDetails.address.pincode}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] uppercase tracking-wider text-[#A0A0A0]">
                      Aadhaar Card
                    </dt>
                    <dd className="font-mono font-semibold text-[#39FF14]">
                      {booking.customerDetails.aadhaarNumber || "Not provided"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] uppercase tracking-wider text-[#A0A0A0]">
                      Driving Licence
                    </dt>
                    <dd className="font-mono font-semibold text-[#39FF14]">
                      {booking.customerDetails.drivingLicenseNumber}
                    </dd>
                  </div>
                </dl>

                {(booking.customerDetails.aadhaarDocumentUrl ||
                  booking.customerDetails.drivingLicenseDocumentUrl) && (
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {booking.customerDetails.aadhaarDocumentUrl && (
                      <DocumentPreviewCard
                        url={booking.customerDetails.aadhaarDocumentUrl}
                        label="Aadhaar Proof"
                      />
                    )}
                    {booking.customerDetails.drivingLicenseDocumentUrl && (
                      <DocumentPreviewCard
                        url={booking.customerDetails.drivingLicenseDocumentUrl}
                        label="Driving Licence Proof"
                      />
                    )}
                  </div>
                )}
              </section>

              <section className="rounded-lg border border-zinc-800 bg-[#111111] p-5 text-xs text-zinc-300">
                <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-wider text-white">
                  Vehicle &amp; Customer Request
                </h2>
                <p className="font-semibold text-white">
                  {car ? `${car.brand} ${car.name} (${car.registrationNumber})` : "Vehicle"}
                </p>
                {car && (
                  <p className="mt-1 text-[#A0A0A0]">
                    Status: {car.availabilityStatus} · Rate: ₹
                    {car.pricing.pricePerDay.toLocaleString("en-IN")}/day
                  </p>
                )}
                <div className="mt-3 rounded-md border border-zinc-800 bg-[#050505] p-3.5">
                  <p>
                    <strong className="text-white">Requested Pickup:</strong>{" "}
                    {new Date(
                      booking.requestedSchedule.pickupDateTime
                    ).toLocaleString()}
                  </p>
                  <p className="mt-1.5">
                    <strong className="text-white">Requested Return:</strong>{" "}
                    {new Date(
                      booking.requestedSchedule.returnDateTime
                    ).toLocaleString()}
                  </p>
                  <p className="mt-1.5">
                    <strong className="text-white">Requested Plan:</strong>{" "}
                    <span className="text-[#39FF14]">
                      {booking.pricing.durationType === "12_HOURS"
                        ? "12 Hours Package"
                        : `${booking.pricing.rentalDays} Day(s) Daily Rental`}
                    </span>
                  </p>
                  <p className="mt-1.5">
                    <strong className="text-white">Pickup Location:</strong>{" "}
                    {booking.requestedSchedule.pickupLocation}
                  </p>
                  {booking.additionalRequirements && (
                    <p className="mt-1.5">
                      <strong className="text-white">Notes:</strong>{" "}
                      {booking.additionalRequirements}
                    </p>
                  )}
                </div>
              </section>
            </div>

            {/* Admin Decision Panel */}
            <div className="space-y-6 lg:col-span-6">
              {booking.status === "PENDING" ? (
                <>
                  <form
                    onSubmit={handleApprove}
                    className="space-y-4 rounded-lg border border-zinc-800 bg-[#111111] p-5"
                  >
                    <h2 className="font-display text-sm font-bold uppercase tracking-wider text-white">
                      Approve &amp; Set Official Schedule
                    </h2>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className={labelClass}>
                          Approved Pickup Date &amp; Time
                        </label>
                        <input
                          type="datetime-local"
                          required
                          value={pickupDateTime}
                          onChange={(e) => setPickupDateTime(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>
                          Official Return Deadline
                        </label>
                        <input
                          type="datetime-local"
                          required
                          value={returnDateTime}
                          onChange={(e) => setReturnDateTime(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className={labelClass}>Pickup Location</label>
                        <input
                          required
                          value={pickupLocation}
                          onChange={(e) => setPickupLocation(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>
                          Additional Charges (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={additionalCharges}
                          onChange={(e) => setAdditionalCharges(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Discount (₹)</label>
                        <input
                          type="number"
                          min={0}
                          value={discount}
                          onChange={(e) => setDiscount(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className={labelClass}>Admin Remarks</label>
                        <input
                          value={remarks}
                          onChange={(e) => setRemarks(e.target.value)}
                          placeholder="Carry original driving licence at pickup."
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex w-full items-center justify-center gap-2 rounded-md bg-[#39FF14] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-[#57ff38] disabled:opacity-50"
                    >
                      {submitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" />
                      )}
                      Approve Booking
                    </button>
                  </form>

                  <form
                    onSubmit={handleReject}
                    className="space-y-4 rounded-lg border border-rose-500/30 bg-[#111111] p-5"
                  >
                    <h2 className="font-display text-sm font-bold uppercase tracking-wider text-rose-400">
                      Reject Request
                    </h2>
                    <div>
                      <label className={labelClass}>Rejection Reason *</label>
                      <textarea
                        rows={2}
                        required
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        placeholder="Vehicle scheduled for maintenance / invalid licence document..."
                        className={inputClass}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex w-full items-center justify-center gap-2 rounded-md border border-rose-500/50 bg-rose-950/60 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-rose-300 transition hover:bg-rose-600 hover:text-white disabled:opacity-50"
                    >
                      <XCircle className="h-4 w-4" />
                      Reject Booking
                    </button>
                  </form>
                </>
              ) : (
                <section className="rounded-lg border border-zinc-800 bg-[#111111] p-5 text-xs text-zinc-300">
                  <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-wider text-white">
                    Decision Summary
                  </h2>
                  <p>
                    <strong className="text-white">Status:</strong> {booking.status}
                  </p>
                  {booking.approvedSchedule && (
                    <div className="mt-3 rounded-md border border-zinc-800 bg-[#050505] p-3.5">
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
                      <p className="mt-1.5">
                        <strong className="text-white">Calculated Total:</strong>{" "}
                        <span className="font-semibold text-[#39FF14]">
                          ₹{booking.pricing.totalAmount.toLocaleString("en-IN")}
                        </span>
                      </p>
                    </div>
                  )}
                  {(booking.status === "APPROVED" ||
                    booking.status === "ACTIVE") && (
                    <Link
                      href={`/admin/rentals/${booking._id}`}
                      className="mt-4 inline-block rounded-md bg-[#39FF14] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-[#57ff38]"
                    >
                      Go to Handover / Return →
                    </Link>
                  )}
                </section>
              )}
            </div>
          </div>
          {booking.agreement && (
            <RentalAgreementCard
              readOnly
              accepted={booking.agreement.accepted}
              acceptedAt={booking.agreement.acceptedAt}
              data={{
                date: booking.agreement.agreementDate,
                customerName: booking.agreement.signedName,
                fatherName: booking.agreement.fatherName,
                addressAsPerDl: booking.agreement.addressAsPerDl,
                dlNumber: booking.agreement.dlNumber,
                aadhaarNumber: booking.agreement.aadhaarNumber,
                contactNumber: booking.agreement.contactNumber,
                vehicleName: booking.agreement.vehicleName,
                fromDateTime: booking.agreement.fromDateTime,
                toDateTime: booking.agreement.toDateTime,
                registrationNumber: booking.agreement.registrationNumber,
                pickupLocation: booking.agreement.pickupLocation,
              }}
            />
          )}
        </div>
      )}
    </AdminShell>
  );
}

export default function AdminBookingDetailPage({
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
      <AdminBookingDetailContent params={params} />
    </Suspense>
  );
}
