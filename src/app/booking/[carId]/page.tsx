"use client";

import React, { Suspense, use, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Car, CheckCircle2, ImagePlus, Loader2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useAuth } from "@/context/AuthContext";
import { uploadImageToImageKit } from "@/lib/upload-client";
import type { PublicCar, PublicUser } from "@/types/models";

function BookingFormInner({
  carId,
  initialProfile,
}: {
  carId: string;
  initialProfile: PublicUser | null;
}) {
  const { authFetch, getIdToken } = useAuth();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [car, setCar] = useState<PublicCar | null>(null);
  const [loadingCar, setLoadingCar] = useState(true);

  const [name, setName] = useState(initialProfile?.name || "");
  const [email, setEmail] = useState(initialProfile?.email || "");
  const [phone, setPhone] = useState(initialProfile?.phone || "");
  const [street, setStreet] = useState(initialProfile?.address?.street || "");
  const [city, setCity] = useState(initialProfile?.address?.city || "");
  const [stateName, setStateName] = useState(
    initialProfile?.address?.state || ""
  );
  const [pincode, setPincode] = useState(
    initialProfile?.address?.pincode || ""
  );
  const [licenseNumber, setLicenseNumber] = useState(
    initialProfile?.drivingLicense?.licenseNumber || ""
  );
  const [licenseDocUrl, setLicenseDocUrl] = useState(
    initialProfile?.drivingLicense?.documentUrl || ""
  );

  const [pickupDateTime, setPickupDateTime] = useState("");
  const [returnDateTime, setReturnDateTime] = useState("");
  const [pickupLocation, setPickupLocation] = useState("Main City Hub");
  const [additionalRequirements, setAdditionalRequirements] = useState("");

  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [submitting, setSubmitting] = useState(false);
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
      })
      .catch(() => {
        if (active) setError("Could not load vehicle details.");
      })
      .finally(() => {
        if (active) setLoadingCar(false);
      });
    return () => {
      active = false;
    };
  }, [carId]);

  const estimate = useMemo(() => {
    if (!car || !pickupDateTime || !returnDateTime) return null;
    const start = new Date(pickupDateTime);
    const end = new Date(returnDateTime);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      return null;
    }
    const days = Math.max(
      1,
      Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
    );
    const base = days * car.pricing.pricePerDay;
    const deposit = car.pricing.securityDeposit;
    return { days, base, deposit, total: base + deposit };
  }, [car, pickupDateTime, returnDateTime]);

  const handleLicenseUpload = async (file: File | null) => {
    if (!file) return;
    setError(null);
    setUploadingDoc(true);
    try {
      const token = await getIdToken();
      if (!token) throw new Error("Missing authentication token.");
      const uploaded = await uploadImageToImageKit(
        file,
        token,
        "/car-rental/licenses"
      );
      setLicenseDocUrl(uploaded.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload licence.");
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await authFetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          carId,
          customerDetails: {
            name,
            email,
            phone,
            address: {
              street,
              city,
              state: stateName,
              pincode,
            },
            drivingLicenseNumber: licenseNumber,
            drivingLicenseDocumentUrl: licenseDocUrl,
          },
          requestedSchedule: {
            pickupDateTime,
            returnDateTime,
            pickupLocation,
          },
          additionalRequirements,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not submit booking request.");
      }

      router.push(`/dashboard/bookings/${data.booking._id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Booking submission failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "w-full rounded-md border border-zinc-800 bg-[#050505] px-3 py-2 text-sm text-white outline-none transition focus:border-[#39FF14]";
  const labelClass = "mb-1 block text-xs font-medium text-zinc-300";

  if (loadingCar) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-7 w-7 animate-spin text-[#39FF14]" />
      </div>
    );
  }

  if (!car) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center text-sm text-rose-700">
        {error || "Vehicle not found."}
      </div>
    );
  }

  const primaryImage =
    car.images.find((i) => i.isPrimary)?.url || car.images[0]?.url;

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <form onSubmit={handleSubmit} className="space-y-6 lg:col-span-8">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
            {error}
          </div>
        )}

        {/* Customer Details */}
        <section className="rounded-lg border border-zinc-800 bg-[#111111] p-5 sm:p-6">
          <h2 className="mb-4 font-display text-sm font-bold uppercase tracking-wider text-white">
            Customer Information
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Full Name *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Phone Number *</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Driving Licence Number *</label>
              <input
                required
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                placeholder="DL-1420110012345"
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Street Address *</label>
              <input
                required
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>City *</label>
              <input
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>State *</label>
              <input
                required
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>PIN Code *</label>
              <input
                required
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>
                Driving Licence Image (Optional)
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploadingDoc}
                  className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-[#050505] px-3 py-2 text-xs font-semibold text-zinc-200 hover:border-[#39FF14]"
                >
                  {uploadingDoc ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ImagePlus className="h-4 w-4 text-[#39FF14]" />
                  )}
                  {licenseDocUrl ? "Replace Document" : "Upload Licence"}
                </button>
                {licenseDocUrl && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#39FF14]">
                    <CheckCircle2 className="h-4 w-4" />
                    Uploaded
                  </span>
                )}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) =>
                  handleLicenseUpload(e.target.files?.[0] ?? null)
                }
              />
            </div>
          </div>
        </section>

        {/* Rental Schedule */}
        <section className="rounded-lg border border-zinc-800 bg-[#111111] p-5 sm:p-6">
          <h2 className="mb-4 font-display text-sm font-bold uppercase tracking-wider text-white">
            Requested Rental Schedule
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Pickup Date &amp; Time *</label>
              <input
                type="datetime-local"
                required
                value={pickupDateTime}
                onChange={(e) => setPickupDateTime(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Return Date &amp; Time *</label>
              <input
                type="datetime-local"
                required
                value={returnDateTime}
                onChange={(e) => setReturnDateTime(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Pickup Location *</label>
              <input
                required
                value={pickupLocation}
                onChange={(e) => setPickupLocation(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Additional Requirements</label>
              <textarea
                rows={2}
                value={additionalRequirements}
                onChange={(e) => setAdditionalRequirements(e.target.value)}
                placeholder="Child seat, roof carrier, or special pickup instructions..."
                className={inputClass}
              />
            </div>
          </div>
        </section>

        <button
          type="submit"
          disabled={submitting || uploadingDoc}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-lime-400 px-5 py-3 text-sm font-bold text-black shadow-[0_0_20px_rgba(163,230,53,0.25)] transition hover:bg-lime-300 disabled:opacity-50"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Submit Booking Request
        </button>
      </form>

      {/* Summary */}
      <aside className="lg:col-span-4">
        <div className="sticky top-24 rounded-lg border border-zinc-800 bg-[#111111] p-5">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-white">
            Booking Summary
          </h2>
          <div className="mt-4 flex items-center gap-3 rounded-md border border-zinc-800 bg-[#050505] p-3">
            <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded bg-zinc-900">
              {primaryImage ? (
                <Image
                  src={primaryImage}
                  alt={car.name}
                  fill
                  sizes="100px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-zinc-600">
                  <Car className="h-5 w-5" />
                </div>
              )}
            </div>
            <div>
              <p className="text-xs font-semibold text-[#39FF14]">
                {car.brand} · {car.year}
              </p>
              <p className="font-display text-sm font-bold text-white">
                {car.name}
              </p>
              <p className="text-xs text-[#A0A0A0]">
                ₹{car.pricing.pricePerDay.toLocaleString("en-IN")} / day
              </p>
            </div>
          </div>

          <dl className="mt-4 space-y-2 border-t border-zinc-800 pt-4 text-xs">
            <div className="flex justify-between">
              <dt className="text-[#A0A0A0]">Requested Duration</dt>
              <dd className="font-semibold text-white">
                {estimate ? `${estimate.days} day(s)` : "Select dates"}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#A0A0A0]">Estimated Rental</dt>
              <dd className="font-semibold text-white">
                {estimate
                  ? `₹${estimate.base.toLocaleString("en-IN")}`
                  : "—"}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#A0A0A0]">Security Deposit</dt>
              <dd className="font-semibold text-white">
                ₹{car.pricing.securityDeposit.toLocaleString("en-IN")}
              </dd>
            </div>
            <div className="flex justify-between border-t border-zinc-800 pt-2 text-sm font-bold">
              <dt>Estimated Total</dt>
              <dd className="font-display text-[#39FF14]">
                {estimate
                  ? `₹${estimate.total.toLocaleString("en-IN")}`
                  : "—"}
              </dd>
            </div>
          </dl>

          <p className="mt-4 text-[11px] leading-relaxed text-[#A0A0A0]">
            Requests start in <strong>PENDING</strong> status. An administrator
            reviews availability and confirms your official schedule.
          </p>
        </div>
      </aside>
    </div>
  );
}

function BookingFormContent({ carId }: { carId: string }) {
  const { profile } = useAuth();
  return (
    <BookingFormInner
      key={profile?._id || "guest"}
      carId={carId}
      initialProfile={profile}
    />
  );
}

function BookingPageContent({
  params,
}: {
  params: Promise<{ carId: string }>;
}) {
  const { carId } = use(params);

  return (
    <div className="flex min-h-screen flex-col bg-[#050505] text-white">
      <Navbar />
      <ProtectedRoute requiredRole="CUSTOMER">
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
          <Link
            href={`/cars/${carId}`}
            className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#A0A0A0] hover:text-[#39FF14]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Vehicle Details
          </Link>
          <h1 className="mb-6 font-display text-2xl font-bold uppercase tracking-wider text-white">
            Request Vehicle Booking
          </h1>
          <BookingFormContent carId={carId} />
        </main>
      </ProtectedRoute>
    </div>
  );
}

export default function BookingRequestPage({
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
      <BookingPageContent params={params} />
    </Suspense>
  );
}
