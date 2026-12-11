"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Plus } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/context/AuthContext";
import type { PublicBooking } from "@/types/models";

interface DashboardStats {
  totalCars: number;
  availableCars: number;
  unavailableCars: number;
  totalCustomers: number;
  pendingRequests: number;
  approvedBookings: number;
  activeRentals: number;
  completedRentals: number;
  totalRevenue: number;
}

type ActiveRental = PublicBooking & { isOverdue?: boolean };

export default function AdminDashboardPage() {
  const { authFetch, profile } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentBookings, setRecentBookings] = useState<PublicBooking[]>([]);
  const [activeRentals, setActiveRentals] = useState<ActiveRental[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile?.role !== "ADMIN") return;
    let active = true;
    Promise.all([
      authFetch("/api/admin/dashboard/stats").then((r) =>
        r.ok ? r.json() : null
      ),
      authFetch("/api/admin/dashboard/recent-bookings").then((r) =>
        r.ok ? r.json() : null
      ),
      authFetch("/api/admin/dashboard/active-rentals").then((r) =>
        r.ok ? r.json() : null
      ),
    ])
      .then(([s, rb, ar]) => {
        if (!active) return;
        if (s?.stats) setStats(s.stats);
        if (rb?.bookings) setRecentBookings(rb.bookings);
        if (ar?.rentals) setActiveRentals(ar.rentals);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authFetch, profile]);

  const statCards = [
    { label: "Total Cars", value: stats?.totalCars ?? 0 },
    { label: "Available Cars", value: stats?.availableCars ?? 0 },
    { label: "Unavailable Cars", value: stats?.unavailableCars ?? 0 },
    { label: "Total Customers", value: stats?.totalCustomers ?? 0 },
    { label: "Pending Requests", value: stats?.pendingRequests ?? 0 },
    { label: "Approved Bookings", value: stats?.approvedBookings ?? 0 },
    { label: "Active Rentals", value: stats?.activeRentals ?? 0 },
    { label: "Completed Rentals", value: stats?.completedRentals ?? 0 },
  ];

  return (
    <AdminShell
      title="Admin Dashboard"
      description="Monitor fleet availability, booking approvals, active rentals, and revenue."
      actions={
        <Link
          href="/admin/cars/add"
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#39FF14] px-4 py-2 text-xs font-bold uppercase tracking-wider text-black hover:bg-[#57ff38] sm:w-auto"
        >
          <Plus className="h-4 w-4" />
          Add Vehicle
        </Link>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-[#39FF14]" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {statCards.map((card) => (
              <div
                key={card.label}
                className="rounded-lg border border-zinc-800 bg-[#111111] p-4"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A0A0A0]">
                  {card.label}
                </p>
                <p className="mt-1.5 font-display text-2xl font-bold text-white">
                  {card.value}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-[#39FF14]/30 bg-[#39FF14]/10 p-4 text-sm">
            <span className="font-medium text-zinc-200">
              Completed Rental Revenue:
            </span>{" "}
            <span className="font-display font-bold text-[#39FF14]">
              ₹{(stats?.totalRevenue || 0).toLocaleString("en-IN")}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Recent Booking Requests */}
            <section className="rounded-lg border border-zinc-800 bg-[#111111] p-5 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-sm font-bold uppercase tracking-wider text-white">
                  Recent Booking Requests
                </h2>
                <Link
                  href="/admin/bookings"
                  className="text-xs font-semibold text-[#39FF14]"
                >
                  View all →
                </Link>
              </div>

              {recentBookings.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#A0A0A0]">
                  No booking requests yet.
                </p>
              ) : (
                <>
                  <div className="space-y-2.5 md:hidden">
                    {recentBookings.map((b) => (
                      <Link
                        key={b._id}
                        href={`/admin/bookings/${b._id}`}
                        className="block rounded-md border border-zinc-800 bg-[#050505] p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-[#39FF14]">
                            {b.bookingNumber}
                          </span>
                          <StatusBadge status={b.status} />
                        </div>
                        <p className="mt-1 font-semibold text-white">
                          {b.customerDetails.name} ·{" "}
                          {b.car ? `${b.car.brand} ${b.car.name}` : "Car"}
                        </p>
                      </Link>
                    ))}
                  </div>

                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-zinc-800 uppercase text-[#A0A0A0]">
                        <tr>
                          <th className="py-2 pr-3">ID</th>
                          <th className="py-2 pr-3">Customer</th>
                          <th className="py-2 pr-3">Car</th>
                          <th className="py-2 pr-3">Status</th>
                          <th className="py-2 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/80">
                        {recentBookings.map((b) => (
                          <tr key={b._id}>
                            <td className="py-2.5 pr-3 font-mono font-semibold text-[#39FF14]">
                              {b.bookingNumber}
                            </td>
                            <td className="py-2.5 pr-3 text-white">
                              {b.customerDetails.name}
                            </td>
                            <td className="py-2.5 pr-3 text-zinc-300">
                              {b.car ? `${b.car.brand} ${b.car.name}` : "Car"}
                            </td>
                            <td className="py-2.5 pr-3">
                              <StatusBadge status={b.status} />
                            </td>
                            <td className="py-2.5 text-right">
                              <Link
                                href={`/admin/bookings/${b._id}`}
                                className="font-semibold text-[#39FF14] hover:underline"
                              >
                                View
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>

            {/* Active Rentals */}
            <section className="rounded-lg border border-zinc-800 bg-[#111111] p-5 lg:col-span-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-sm font-bold uppercase tracking-wider text-white">
                  Active Rentals
                </h2>
                <Link
                  href="/admin/rentals"
                  className="text-xs font-semibold text-[#39FF14]"
                >
                  Manage →
                </Link>
              </div>

              {activeRentals.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#A0A0A0]">
                  No vehicles currently on rent.
                </p>
              ) : (
                <div className="space-y-3">
                  {activeRentals.map((r) => (
                    <Link
                      key={r._id}
                      href={`/admin/rentals/${r._id}`}
                      className="block rounded-md border border-zinc-800 bg-[#050505] p-3 text-xs transition hover:border-[#39FF14]/50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-white">
                          {r.car ? `${r.car.brand} ${r.car.name}` : "Vehicle"}
                        </span>
                        <div className="flex items-center gap-1">
                          <StatusBadge status="ACTIVE" />
                          {r.isOverdue && <StatusBadge status="OVERDUE" />}
                        </div>
                      </div>
                      <p className="mt-1 text-[#A0A0A0]">
                        Customer: {r.customerDetails.name}
                      </p>
                      <p className="mt-0.5 text-[#A0A0A0]">
                        Expected Return:{" "}
                        {r.approvedSchedule
                          ? new Date(
                              r.approvedSchedule.returnDateTime
                            ).toLocaleString()
                          : "—"}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </AdminShell>
  );
}
