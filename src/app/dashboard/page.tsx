"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Car, Loader2 } from "lucide-react";
import { CustomerShell } from "@/components/CustomerShell";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/context/AuthContext";
import type { PublicBooking } from "@/types/models";

export default function CustomerDashboardPage() {
  const { authFetch, user, profile } = useAuth();
  const [bookings, setBookings] = useState<PublicBooking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let active = true;
    authFetch("/api/bookings/my-bookings")
      .then((res) => (res.ok ? res.json() : { bookings: [] }))
      .then((data) => {
        if (active) setBookings(data.bookings || []);
      })
      .catch(() => {
        if (active) setBookings([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authFetch, user]);

  const counts = {
    total: bookings.length,
    pending: bookings.filter((b) => b.status === "PENDING").length,
    approved: bookings.filter((b) => b.status === "APPROVED").length,
    active: bookings.filter((b) => b.status === "ACTIVE").length,
    completed: bookings.filter((b) => b.status === "COMPLETED").length,
  };

  return (
    <CustomerShell
      title={`Welcome, ${profile?.name || "Customer"}`}
      description="Track your booking requests, approved pickup schedules, and rental history."
      actions={
        <Link
          href="/cars"
          className="inline-flex w-full justify-center rounded-md bg-[#39FF14] px-4 py-2 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-[#57ff38] sm:w-auto"
        >
          Book a Car
        </Link>
      }
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          { label: "Total Bookings", value: counts.total },
          { label: "Pending", value: counts.pending },
          { label: "Approved", value: counts.approved },
          { label: "Active Rentals", value: counts.active },
          { label: "Completed", value: counts.completed },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-lg border border-zinc-800 bg-[#111111] p-4"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A0A0A0]">
              {stat.label}
            </p>
            <p className="mt-1.5 font-display text-2xl font-bold text-white">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <section className="rounded-lg border border-zinc-800 bg-[#111111] p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-white">
            Recent Bookings
          </h2>
          <Link
            href="/dashboard/bookings"
            className="text-xs font-semibold text-[#39FF14] hover:text-[#57ff38]"
          >
            View all →
          </Link>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-[#39FF14]" />
          </div>
        ) : bookings.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#A0A0A0]">
            You haven&apos;t submitted any rental requests yet.{" "}
            <Link
              href="/cars"
              className="font-semibold text-[#39FF14] underline"
            >
              Browse available cars
            </Link>
            .
          </div>
        ) : (
          <div className="space-y-3">
            {bookings.slice(0, 5).map((b) => {
              const thumb =
                b.car?.images.find((i) => i.isPrimary)?.url ||
                b.car?.images[0]?.url;
              return (
                <Link
                  key={b._id}
                  href={`/dashboard/bookings/${b._id}`}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-zinc-800 bg-[#050505] p-3.5 transition hover:border-[#39FF14]/50"
                >
                  <div className="flex items-center gap-3">
                    <div className="relative h-12 w-18 shrink-0 overflow-hidden rounded bg-zinc-900">
                      {thumb ? (
                        <Image
                          src={thumb}
                          alt={b.car?.name || "Car"}
                          fill
                          sizes="72px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-zinc-600">
                          <Car className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="font-mono text-xs text-[#39FF14]">
                        {b.bookingNumber}
                      </p>
                      <p className="text-sm font-semibold text-white">
                        {b.car ? `${b.car.brand} ${b.car.name}` : "Vehicle"}
                      </p>
                      <p className="text-xs text-[#A0A0A0]">
                        {new Date(
                          b.requestedSchedule.pickupDateTime
                        ).toLocaleDateString()}{" "}
                        →{" "}
                        {new Date(
                          b.requestedSchedule.returnDateTime
                        ).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={b.status} />
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </CustomerShell>
  );
}
