"use client";

import React, { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { DocumentPreviewCard } from "@/components/DocumentPreviewCard";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/context/AuthContext";
import type { PublicBooking, PublicUser } from "@/types/models";

function AdminCustomerDetailContent({
  params,
}: {
  params: Promise<{ customerId: string }>;
}) {
  const { customerId } = use(params);
  const { authFetch, profile } = useAuth();
  const [customer, setCustomer] = useState<PublicUser | null>(null);
  const [bookings, setBookings] = useState<PublicBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.role !== "ADMIN") return;
    let active = true;
    authFetch(`/api/admin/customers/${customerId}`)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok || !data.customer) {
          setError(data.error || "Customer not found.");
          return;
        }
        setCustomer(data.customer);
        setBookings(data.bookings || []);
      })
      .catch(() => {
        if (active) setError("Could not load customer.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authFetch, customerId, profile]);

  return (
    <AdminShell
      title={customer ? customer.name : "Customer Details"}
      actions={
        <Link
          href="/admin/customers"
          className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-[#111111] px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-200 transition hover:border-[#39FF14]/60 hover:text-[#39FF14]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Customers
        </Link>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-[#39FF14]" />
        </div>
      ) : !customer ? (
        <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-6 text-sm text-rose-300">
          {error || "Customer not found."}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="space-y-3 rounded-lg border border-zinc-800 bg-[#111111] p-5 text-xs text-zinc-300 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-white">
                Profile Information
              </h2>
              <StatusBadge status={customer.accountStatus} />
            </div>
            <p>
              <strong className="text-white">Email:</strong> {customer.email}
            </p>
            <p>
              <strong className="text-white">Phone:</strong> {customer.phone || "—"}
            </p>
            <p>
              <strong className="text-white">Address:</strong>{" "}
              {customer.address?.street
                ? `${customer.address.street}, ${customer.address.city}, ${customer.address.state} ${customer.address.pincode}`
                : "Not provided"}
            </p>
            <p>
              <strong className="text-white">Aadhaar Card:</strong>{" "}
              <span className="font-mono text-[#39FF14]">
                {customer.aadhaar?.aadhaarNumber || "Not provided"}
              </span>
            </p>
            <p>
              <strong className="text-white">Driving Licence:</strong>{" "}
              <span className="font-mono text-[#39FF14]">
                {customer.drivingLicense?.licenseNumber || "Not provided"}
              </span>
            </p>
            <p>
              <strong className="text-white">Registered:</strong>{" "}
              {new Date(customer.createdAt).toLocaleString()}
            </p>
            {customer.aadhaar?.documentUrl && (
              <DocumentPreviewCard
                url={customer.aadhaar.documentUrl}
                label="Aadhaar Proof"
                className="mt-3"
              />
            )}
            {customer.drivingLicense?.documentUrl && (
              <DocumentPreviewCard
                url={customer.drivingLicense.documentUrl}
                label="Driving Licence Proof"
                className="mt-3"
              />
            )}
          </section>

          <section className="rounded-lg border border-zinc-800 bg-[#111111] p-5 lg:col-span-7">
            <h2 className="mb-4 font-display text-sm font-bold uppercase tracking-wider text-white">
              Booking &amp; Rental History ({bookings.length})
            </h2>
            {bookings.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#A0A0A0]">
                This customer has no bookings yet.
              </p>
            ) : (
              <div className="space-y-3">
                {bookings.map((b) => (
                  <Link
                    key={b._id}
                    href={`/admin/bookings/${b._id}`}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-zinc-800 bg-[#050505] p-3.5 text-xs transition hover:border-[#39FF14]/50"
                  >
                    <div>
                      <p className="font-mono font-semibold text-[#39FF14]">
                        {b.bookingNumber}
                      </p>
                      <p className="mt-0.5 font-semibold text-white">
                        {b.car ? `${b.car.brand} ${b.car.name}` : "Vehicle"}
                      </p>
                      <p className="text-[#A0A0A0]">
                        {new Date(
                          b.requestedSchedule.pickupDateTime
                        ).toLocaleDateString()}{" "}
                        →{" "}
                        {new Date(
                          b.requestedSchedule.returnDateTime
                        ).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <StatusBadge status={b.status} />
                      <p className="mt-1 font-semibold text-white">
                        ₹
                        {(
                          b.returnDetails?.finalAmount ?? b.pricing.totalAmount
                        ).toLocaleString("en-IN")}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </AdminShell>
  );
}

export default function AdminCustomerDetailPage({
  params,
}: {
  params: Promise<{ customerId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#050505]">
          <Loader2 className="h-6 w-6 animate-spin text-[#39FF14]" />
        </div>
      }
    >
      <AdminCustomerDetailContent params={params} />
    </Suspense>
  );
}
