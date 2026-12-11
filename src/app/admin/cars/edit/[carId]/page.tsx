"use client";

import React, { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { CarForm } from "@/components/CarForm";
import { useAuth } from "@/context/AuthContext";
import type { PublicCar } from "@/types/models";

function EditCarContent({
  params,
}: {
  params: Promise<{ carId: string }>;
}) {
  const { carId } = use(params);
  const { authFetch, profile } = useAuth();
  const [car, setCar] = useState<PublicCar | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.role !== "ADMIN") return;
    let active = true;
    authFetch(`/api/admin/cars/${carId}`)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok || !data.car) {
          setError(data.error || "Vehicle not found.");
          return;
        }
        setCar(data.car);
      })
      .catch(() => {
        if (active) setError("Could not load vehicle.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authFetch, carId, profile]);

  return (
    <AdminShell
      title="Edit Vehicle"
      description="Update specifications, pricing, availability, or ImageKit gallery."
      actions={
        <Link
          href="/admin/cars"
          className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-[#111111] px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-200 hover:border-[#39FF14] hover:text-[#39FF14]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Vehicles
        </Link>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-[#39FF14]" />
        </div>
      ) : error || !car ? (
        <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-6 text-sm text-rose-300">
          {error || "Vehicle not found."}
        </div>
      ) : (
        <CarForm initialCar={car} />
      )}
    </AdminShell>
  );
}

export default function EditCarPage({
  params,
}: {
  params: Promise<{ carId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#050505]">
          <Loader2 className="h-6 w-6 animate-spin text-[#39FF14]" />
        </div>
      }
    >
      <EditCarContent params={params} />
    </Suspense>
  );
}
