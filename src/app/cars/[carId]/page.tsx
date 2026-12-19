"use client";

import React, { Suspense, use, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Car,
  Check,
  Fuel,
  Gauge,
  Loader2,
  Settings2,
  Snowflake,
  Users,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { StatusBadge } from "@/components/StatusBadge";
import { getDefault12HourPrice } from "@/lib/rental-fines";
import type { PublicCar } from "@/types/models";

interface BookedRange {
  status: string;
  start: string;
  end: string;
}

function CarDetailsContent({
  params,
}: {
  params: Promise<{ carId: string }>;
}) {
  const { carId } = use(params);
  const [car, setCar] = useState<PublicCar | null>(null);
  const [bookedRanges, setBookedRanges] = useState<BookedRange[]>([]);
  const [activeImage, setActiveImage] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/cars/${carId}`)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok || !data.car) {
          setError(data.error || "Vehicle not found.");
          return;
        }
        setCar(data.car);
        setBookedRanges(data.bookedRanges || []);
        const primary =
          data.car.images?.find((img: { isPrimary: boolean }) => img.isPrimary)
            ?.url || data.car.images?.[0]?.url;
        setActiveImage(primary || "");
      })
      .catch(() => {
        if (active) setError("Could not load vehicle details.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [carId]);

  return (
    <div className="flex min-h-screen flex-col bg-[#050505] text-white">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Link
          href="/cars"
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#A0A0A0] hover:text-[#39FF14]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Browse
        </Link>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-24">
            <Loader2 className="h-7 w-7 animate-spin text-[#39FF14]" />
          </div>
        ) : error || !car ? (
          <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-8 text-center text-sm text-rose-200">
            {error || "Vehicle not found."}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Gallery & Info */}
            <div className="space-y-6 lg:col-span-7">
              <div className="overflow-hidden rounded-lg border border-zinc-800 bg-[#111111]">
                <div className="relative aspect-[16/10] w-full bg-[#050505]">
                  {activeImage ? (
                    <Image
                      src={activeImage}
                      alt={car.name}
                      fill
                      sizes="(max-width: 1024px) 100vw, 650px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-zinc-600">
                      <Car className="h-14 w-14" />
                    </div>
                  )}
                </div>

                {car.images.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto p-3">
                    {car.images.map((img, idx) => (
                      <button
                        key={`${img.url}-${idx}`}
                        type="button"
                        onClick={() => setActiveImage(img.url)}
                        className={`relative h-16 w-24 shrink-0 overflow-hidden rounded border-2 transition ${
                          activeImage === img.url
                            ? "border-[#39FF14]"
                            : "border-transparent opacity-70 hover:opacity-100"
                        }`}
                      >
                        <Image
                          src={img.url}
                          alt={`${car.name} ${idx + 1}`}
                          fill
                          sizes="100px"
                          className="object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <section className="rounded-lg border border-zinc-800 bg-[#111111] p-6">
                <h2 className="font-display text-base font-bold uppercase tracking-wider text-white">
                  Specifications
                </h2>
                <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {[
                    {
                      icon: Fuel,
                      label: "Fuel",
                      val: car.specifications.fuelType,
                    },
                    {
                      icon: Settings2,
                      label: "Transmission",
                      val: car.specifications.transmission,
                    },
                    {
                      icon: Users,
                      label: "Seating",
                      val: `${car.specifications.seatingCapacity} Persons`,
                    },
                    {
                      icon: Gauge,
                      label: "Mileage",
                      val: car.specifications.mileage
                        ? `${car.specifications.mileage} km/l`
                        : "Standard",
                    },
                    {
                      icon: Snowflake,
                      label: "Climate",
                      val: car.specifications.airConditioning
                        ? "Air Conditioned"
                        : "Non-AC",
                    },
                    {
                      icon: Car,
                      label: "Engine",
                      val: car.specifications.engine || car.model,
                    },
                  ].map((spec) => {
                    const Icon = spec.icon;
                    return (
                      <div
                        key={spec.label}
                        className="rounded-md border border-zinc-800 bg-[#050505] p-3"
                      >
                        <div className="flex items-center gap-1.5 text-xs text-[#A0A0A0]">
                          <Icon className="h-3.5 w-3.5 text-[#39FF14]" />
                          {spec.label}
                        </div>
                        <p className="mt-1 text-sm font-semibold text-white">
                          {spec.val}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {car.description && (
                  <p className="mt-5 text-sm leading-relaxed text-zinc-300">
                    {car.description}
                  </p>
                )}

                {car.features.length > 0 && (
                  <div className="mt-5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#A0A0A0]">
                      Included Features
                    </h3>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {car.features.map((feat) => (
                        <span
                          key={feat}
                          className="inline-flex items-center gap-1 rounded-full border border-[#39FF14]/30 bg-[#39FF14]/10 px-3 py-1 text-xs font-medium text-[#39FF14]"
                        >
                          <Check className="h-3 w-3" />
                          {feat}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            </div>

            {/* Pricing & Booking CTA */}
            <div className="space-y-6 lg:col-span-5">
              <section className="rounded-lg border border-zinc-800 bg-[#111111] p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#39FF14]">
                      {car.brand} · {car.year} · {car.category}
                    </p>
                    <h1 className="mt-1 font-display text-2xl font-bold text-white">
                      {car.name}
                    </h1>
                    <p className="text-sm text-[#A0A0A0]">
                      {car.model} · Reg: {car.registrationNumber}
                    </p>
                  </div>
                  <StatusBadge status={car.availabilityStatus} />
                </div>

                <div className="mt-6 rounded-md border border-zinc-800 bg-[#050505] p-4">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-[#A0A0A0]">Daily Rate (24 Hrs)</span>
                    <span className="font-display text-2xl font-bold text-white">
                      ₹{car.pricing.pricePerDay.toLocaleString("en-IN")}
                      <span className="text-xs font-normal text-[#A0A0A0]">
                        {" "}
                        / day
                      </span>
                    </span>
                  </div>
                  <div className="mt-2 flex items-baseline justify-between border-t border-zinc-800/70 pt-2">
                    <span className="text-xs text-[#A0A0A0]">12 Hours Package</span>
                    <span className="font-display text-base font-bold text-[#39FF14]">
                      ₹
                      {(
                        car.pricing.pricePer12Hours ||
                        getDefault12HourPrice(car.pricing.pricePerDay)
                      ).toLocaleString("en-IN")}
                      <span className="text-[11px] font-normal text-[#A0A0A0]">
                        {" "}
                        / 12 hrs
                      </span>
                    </span>
                  </div>
                  <div className="mt-3 space-y-1.5 border-t border-zinc-800 pt-3 text-xs text-[#A0A0A0]">
                    <div className="flex justify-between">
                      <span>Refundable Security Deposit</span>
                      <span className="font-semibold text-white">
                        ₹{car.pricing.securityDeposit.toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Late Return (1st / 2nd / 3rd+ Hr)</span>
                      <span className="text-amber-300">
                        ₹400 / ₹300 / ₹200 per hr
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Same-Day Cancellation</span>
                      <span className="text-rose-300">
                        Full rental amount payable
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-6">
                  {car.availabilityStatus === "AVAILABLE" ? (
                    <Link
                      href={`/booking/${car._id}`}
                      className="block w-full rounded-md bg-[#39FF14] px-4 py-3 text-center text-sm font-bold uppercase tracking-wider text-black shadow-[0_0_20px_rgba(57,255,20,0.25)] transition hover:bg-[#57ff38]"
                    >
                      Book This Car
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="w-full cursor-not-allowed rounded-md bg-zinc-900 px-4 py-3 text-sm font-semibold text-zinc-500"
                    >
                      Currently {car.availabilityStatus}
                    </button>
                  )}
                  <p className="mt-2.5 text-center text-[11px] text-[#A0A0A0]">
                    Submitting a request reserves your review slot; admin
                    approval confirms the vehicle schedule.
                  </p>
                </div>
              </section>

              {bookedRanges.length > 0 && (
                <section className="rounded-lg border border-zinc-800 bg-[#111111] p-5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                    <Calendar className="h-4 w-4 text-amber-400" />
                    Reserved / Active Periods
                  </h3>
                  <ul className="mt-3 space-y-2 text-xs text-zinc-300">
                    {bookedRanges.map((range, idx) => (
                      <li
                        key={idx}
                        className="flex items-center justify-between rounded-md border border-zinc-800 bg-[#050505] px-3 py-2"
                      >
                        <span>
                          {new Date(range.start).toLocaleDateString()} →{" "}
                          {new Date(range.end).toLocaleDateString()}
                        </span>
                        <StatusBadge status={range.status} />
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function CarDetailsPage({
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
      <CarDetailsContent params={params} />
    </Suspense>
  );
}
