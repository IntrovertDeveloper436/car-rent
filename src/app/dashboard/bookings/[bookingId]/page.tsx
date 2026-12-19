"use client";

import React, { Suspense, use, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Car, CheckCircle2, Circle, Loader2 } from "lucide-react";
import { CustomerShell } from "@/components/CustomerShell";
import { DocumentPreviewCard } from "@/components/DocumentPreviewCard";
import { RentalAgreementCard } from "@/components/RentalAgreementCard";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/context/AuthContext";
import type { PublicBooking } from "@/types/models";

function buildTimeline(booking: PublicBooking) {
  const s = booking.status;
  const approvedOrLater = ["APPROVED", "ACTIVE", "COMPLETED"].includes(s);
  const activeOrLater = ["ACTIVE", "COMPLETED"].includes(s);
  const completed = s === "COMPLETED";

  return [
    { label: "Request Submitted", done: true },
    { label: "Under Admin Review", done: s !== "PENDING" },
    {
      label:
        s === "REJECTED"
          ? "Request Rejected"
          : s === "CANCELLED"
            ? "Booking Cancelled"
            : "Approved by Admin",
      done: approvedOrLater || s === "REJECTED" || s === "CANCELLED",
    },
    { label: "Vehicle Handed Over", done: activeOrLater },
    { label: "Rental Active", done: activeOrLater },
    { label: "Vehicle Returned", done: completed },
    { label: "Booking Completed", done: completed },
  ];
}

function CustomerBookingDetailContent({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = use(params);
  const { authFetch, user } = useAuth();
  const [booking, setBooking] = useState<PublicBooking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    authFetch(`/api/bookings/${bookingId}`)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok || !data.booking) {
          setError(data.error || "Booking not found.");
          return;
        }
        setBooking(data.booking);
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
  }, [authFetch, bookingId, user]);

  return (
    <CustomerShell
      title={booking ? `Booking ${booking.bookingNumber}` : "Booking Details"}
      actions={
        <Link
          href="/dashboard/bookings"
          className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-[#111111] px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-200 hover:border-[#39FF14] hover:text-[#39FF14]"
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
      ) : error || !booking ? (
        <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-6 text-sm text-rose-200">
          {error || "Booking not found."}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            {/* Vehicle */}
            <section className="rounded-lg border border-zinc-800 bg-[#111111] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-sm font-bold uppercase tracking-wider text-white">
                  Vehicle Details
                </h2>
                <StatusBadge status={booking.status} />
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-4">
                <div className="relative h-20 w-32 shrink-0 overflow-hidden rounded-md bg-zinc-900">
                  {booking.car?.images?.[0]?.url ? (
                    <Image
                      src={booking.car.images[0].url}
                      alt={booking.car.name}
                      fill
                      sizes="128px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-zinc-600">
                      <Car className="h-6 w-6" />
                    </div>
                  )}
                </div>
                <div>
                  <p className="font-display text-base font-bold text-white">
                    {booking.car
                      ? `${booking.car.brand} ${booking.car.name}`
                      : "Vehicle"}
                  </p>
                  <p className="text-xs text-[#A0A0A0]">
                    {booking.car?.model} · {booking.car?.year} · Reg:{" "}
                    {booking.car?.registrationNumber}
                  </p>
                </div>
              </div>
            </section>

            {/* Schedules & Pricing */}
            <section className="rounded-lg border border-zinc-800 bg-[#111111] p-5">
              <h2 className="mb-4 font-display text-sm font-bold uppercase tracking-wider text-white">
                Rental Schedule &amp; Pricing
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-md border border-zinc-800 bg-[#050505] p-4 text-xs">
                  <p className="font-semibold uppercase tracking-wider text-[#A0A0A0]">
                    Requested Schedule
                  </p>
                  <p className="mt-2">
                    <strong>Pickup:</strong>{" "}
                    {new Date(
                      booking.requestedSchedule.pickupDateTime
                    ).toLocaleString()}
                  </p>
                  <p className="mt-1">
                    <strong>Return:</strong>{" "}
                    {new Date(
                      booking.requestedSchedule.returnDateTime
                    ).toLocaleString()}
                  </p>
                  <p className="mt-1">
                    <strong>Location:</strong>{" "}
                    {booking.requestedSchedule.pickupLocation}
                  </p>
                </div>

                <div className="rounded-md border border-[#39FF14]/35 bg-[#39FF14]/5 p-4 text-xs">
                  <p className="font-semibold uppercase tracking-wider text-[#39FF14]">
                    Admin-Approved Schedule
                  </p>
                  {booking.approvedSchedule ? (
                    <>
                      <p className="mt-2">
                        <strong>Pickup:</strong>{" "}
                        {new Date(
                          booking.approvedSchedule.pickupDateTime
                        ).toLocaleString()}
                      </p>
                      <p className="mt-1">
                        <strong>Return Deadline:</strong>{" "}
                        {new Date(
                          booking.approvedSchedule.returnDateTime
                        ).toLocaleString()}
                      </p>
                      <p className="mt-1">
                        <strong>Location:</strong>{" "}
                        {booking.approvedSchedule.pickupLocation}
                      </p>
                    </>
                  ) : (
                    <p className="mt-2 text-[#A0A0A0]">
                      Not confirmed yet. Once approved, your official return
                      deadline appears here.
                    </p>
                  )}
                </div>
              </div>

              <dl className="mt-4 space-y-1.5 border-t border-zinc-800 pt-4 text-xs">
                <div className="flex justify-between">
                  <dt className="text-[#A0A0A0]">
                    {booking.pricing.durationType === "12_HOURS"
                      ? `Base Rental (12 Hours Package)`
                      : `Base Rental (${booking.pricing.rentalDays} day(s) × ₹${booking.pricing.pricePerDay.toLocaleString("en-IN")})`}
                  </dt>
                  <dd className="font-medium">
                    ₹{booking.pricing.baseAmount.toLocaleString("en-IN")}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#A0A0A0]">Security Deposit</dt>
                  <dd className="font-medium">
                    ₹{booking.pricing.securityDeposit.toLocaleString("en-IN")}
                  </dd>
                </div>
                {booking.returnDetails && (
                  <>
                    <div className="flex justify-between">
                      <dt className="text-[#A0A0A0]">
                        Late Delay Charges
                        {booking.returnDetails.finesBreakdown?.overdueHours
                          ? ` (${booking.returnDetails.finesBreakdown.overdueHours} hr)`
                          : ""}
                      </dt>
                      <dd className="font-medium text-amber-400">
                        ₹
                        {booking.returnDetails.lateCharges.toLocaleString(
                          "en-IN"
                        )}
                      </dd>
                    </div>
                    {booking.returnDetails.finesBreakdown ? (
                      <>
                        {booking.returnDetails.finesBreakdown.smokingFine > 0 && (
                          <div className="flex justify-between text-rose-300">
                            <dt>Smoking Inside Car Fine</dt>
                            <dd>
                              ₹
                              {booking.returnDetails.finesBreakdown.smokingFine.toLocaleString(
                                "en-IN"
                              )}
                            </dd>
                          </div>
                        )}
                        {booking.returnDetails.finesBreakdown.drinkAndDriveFine >
                          0 && (
                          <div className="flex justify-between text-rose-300">
                            <dt>Drink &amp; Drive Fine</dt>
                            <dd>
                              ₹
                              {booking.returnDetails.finesBreakdown.drinkAndDriveFine.toLocaleString(
                                "en-IN"
                              )}
                            </dd>
                          </div>
                        )}
                        {booking.returnDetails.finesBreakdown.dirtyingFine >
                          0 && (
                          <div className="flex justify-between text-rose-300">
                            <dt>Dirtying Inside Vehicle Fine</dt>
                            <dd>
                              ₹
                              {booking.returnDetails.finesBreakdown.dirtyingFine.toLocaleString(
                                "en-IN"
                              )}
                            </dd>
                          </div>
                        )}
                        {booking.returnDetails.finesBreakdown.overspeedFine >
                          0 && (
                          <div className="flex justify-between text-rose-300">
                            <dt>
                              Overspeeding &gt; 80 km/h (
                              {
                                booking.returnDetails.finesBreakdown
                                  .overspeedMinutes
                              }{" "}
                              min × ₹200)
                            </dt>
                            <dd>
                              ₹
                              {booking.returnDetails.finesBreakdown.overspeedFine.toLocaleString(
                                "en-IN"
                              )}
                            </dd>
                          </div>
                        )}
                        {booking.returnDetails.finesBreakdown
                          .otherDamageCharges > 0 && (
                          <div className="flex justify-between text-amber-300">
                            <dt>Damage / Traffic Fine</dt>
                            <dd>
                              ₹
                              {booking.returnDetails.finesBreakdown.otherDamageCharges.toLocaleString(
                                "en-IN"
                              )}
                            </dd>
                          </div>
                        )}
                      </>
                    ) : (
                      booking.returnDetails.damageCharges > 0 && (
                        <div className="flex justify-between">
                          <dt className="text-[#A0A0A0]">Damage / Fines</dt>
                          <dd className="font-medium text-amber-400">
                            ₹
                            {booking.returnDetails.damageCharges.toLocaleString(
                              "en-IN"
                            )}
                          </dd>
                        </div>
                      )
                    )}
                  </>
                )}
                {booking.cancellation?.isSameDayCancellation && (
                  <div className="flex justify-between text-amber-300">
                    <dt>Same-Day Cancellation Payable</dt>
                    <dd className="font-semibold">
                      ₹
                      {(
                        booking.cancellation.cancellationFee ||
                        booking.pricing.baseAmount
                      ).toLocaleString("en-IN")}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between border-t border-zinc-800 pt-2 text-sm font-bold">
                  <dt>Total Amount</dt>
                  <dd className="font-display text-[#39FF14]">
                    ₹
                    {(
                      booking.returnDetails?.finalAmount ??
                      booking.pricing.totalAmount
                    ).toLocaleString("en-IN")}
                  </dd>
                </div>
              </dl>

              {booking.adminDecision?.remarks && (
                <p className="mt-3 rounded-md border border-zinc-800 bg-[#050505] p-3 text-xs text-zinc-300">
                  <strong>Admin Remarks:</strong>{" "}
                  {booking.adminDecision.remarks}
                </p>
              )}
              {booking.adminDecision?.rejectionReason && (
                <p className="mt-3 rounded-md border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200">
                  <strong>Rejection Reason:</strong>{" "}
                  {booking.adminDecision.rejectionReason}
                </p>
              )}
            </section>

            {/* Customer Snapshot */}
            <section className="rounded-lg border border-zinc-800 bg-[#111111] p-5 text-xs">
              <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-wider text-white">
                Customer Information (Snapshot)
              </h2>
              <p>
                <strong>Name:</strong> {booking.customerDetails.name}
                {booking.customerDetails.fatherName
                  ? ` (S/o ${booking.customerDetails.fatherName})`
                  : ""}
              </p>
              <p className="mt-1">
                <strong>Contact:</strong> {booking.customerDetails.email} ·{" "}
                {booking.customerDetails.phone}
              </p>
              <p className="mt-1">
                <strong>Address:</strong>{" "}
                {booking.customerDetails.address.street},{" "}
                {booking.customerDetails.address.city},{" "}
                {booking.customerDetails.address.state}{" "}
                {booking.customerDetails.address.pincode}
              </p>
              {booking.customerDetails.aadhaarNumber && (
                <p className="mt-1">
                  <strong>Aadhaar Card:</strong>{" "}
                  <span className="font-mono text-[#39FF14]">
                    {booking.customerDetails.aadhaarNumber}
                  </span>
                </p>
              )}
              <p className="mt-1">
                <strong>Driving Licence:</strong>{" "}
                <span className="font-mono text-[#39FF14]">
                  {booking.customerDetails.drivingLicenseNumber}
                </span>
              </p>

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

          {/* Timeline */}
          <aside className="lg:col-span-4">
            <section className="rounded-lg border border-zinc-800 bg-[#111111] p-5">
              <h2 className="mb-4 font-display text-sm font-bold uppercase tracking-wider text-white">
                Booking Timeline
              </h2>
              <ol className="space-y-4">
                {buildTimeline(booking).map((step, i) => (
                  <li key={i} className="flex items-center gap-3 text-sm">
                    {step.done ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-[#39FF14]" />
                    ) : (
                      <Circle className="h-5 w-5 shrink-0 text-zinc-700" />
                    )}
                    <span
                      className={
                        step.done
                          ? "font-semibold text-white"
                          : "text-zinc-500"
                      }
                    >
                      {step.label}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          </aside>
        </div>
      )}
    </CustomerShell>
  );
}

export default function CustomerBookingDetailPage({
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
      <CustomerBookingDetailContent params={params} />
    </Suspense>
  );
}
