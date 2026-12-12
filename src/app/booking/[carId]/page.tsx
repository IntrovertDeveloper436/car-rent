"use client";

import React, { Suspense, use, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Car,
  CheckCircle2,
  Edit3,
  FileUp,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { DocumentPreviewCard } from "@/components/DocumentPreviewCard";
import { Navbar } from "@/components/Navbar";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useAuth } from "@/context/AuthContext";
import { uploadDocumentToImageKit } from "@/lib/upload-client";
import type { PublicCar, PublicUser } from "@/types/models";

function hasCompleteSavedKyc(profile: PublicUser | null): boolean {
  if (!profile) return false;
  const cleanAadhaar = (profile.aadhaar?.aadhaarNumber || "").replace(/[\s-]+/g, "");
  return Boolean(
    profile.name?.trim() &&
      profile.email?.trim() &&
      profile.phone?.trim() &&
      profile.address?.street?.trim() &&
      profile.address?.city?.trim() &&
      profile.address?.state?.trim() &&
      profile.address?.pincode?.trim() &&
      /^\d{12}$/.test(cleanAadhaar) &&
      profile.aadhaar?.documentUrl?.trim() &&
      profile.drivingLicense?.licenseNumber?.trim() &&
      profile.drivingLicense?.documentUrl?.trim()
  );
}

function BookingFormInner({
  carId,
  initialProfile,
}: {
  carId: string;
  initialProfile: PublicUser | null;
}) {
  const { authFetch, getIdToken, refreshProfile } = useAuth();
  const router = useRouter();
  const aadhaarFileRef = useRef<HTMLInputElement | null>(null);
  const licenseFileRef = useRef<HTMLInputElement | null>(null);

  const savedReady = hasCompleteSavedKyc(initialProfile);
  const [useSavedDetails, setUseSavedDetails] = useState(savedReady);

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

  const [aadhaarNumber, setAadhaarNumber] = useState(
    initialProfile?.aadhaar?.aadhaarNumber || ""
  );
  const [aadhaarDocUrl, setAadhaarDocUrl] = useState(
    initialProfile?.aadhaar?.documentUrl || ""
  );
  const [aadhaarFileId, setAadhaarFileId] = useState(
    initialProfile?.aadhaar?.imageKitFileId || ""
  );

  const [licenseNumber, setLicenseNumber] = useState(
    initialProfile?.drivingLicense?.licenseNumber || ""
  );
  const [licenseDocUrl, setLicenseDocUrl] = useState(
    initialProfile?.drivingLicense?.documentUrl || ""
  );
  const [licenseFileId, setLicenseFileId] = useState(
    initialProfile?.drivingLicense?.imageKitFileId || ""
  );

  const [pickupDateTime, setPickupDateTime] = useState("");
  const [returnDateTime, setReturnDateTime] = useState("");
  const [pickupLocation, setPickupLocation] = useState("Balasore Station Road Hub");
  const [additionalRequirements, setAdditionalRequirements] = useState("");

  const [uploadingAadhaar, setUploadingAadhaar] = useState(false);
  const [uploadingLicense, setUploadingLicense] = useState(false);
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
    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      end <= start
    ) {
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

  const handleAadhaarUpload = async (file: File | null) => {
    if (!file) return;
    setError(null);
    setUploadingAadhaar(true);
    try {
      const token = await getIdToken();
      if (!token) throw new Error("Missing authentication token.");
      const uploaded = await uploadDocumentToImageKit(
        file,
        token,
        "/car-rental/aadhaar",
        true
      );
      setAadhaarDocUrl(uploaded.url);
      setAadhaarFileId(uploaded.fileId);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to upload Aadhaar proof."
      );
    } finally {
      setUploadingAadhaar(false);
    }
  };

  const handleLicenseUpload = async (file: File | null) => {
    if (!file) return;
    setError(null);
    setUploadingLicense(true);
    try {
      const token = await getIdToken();
      if (!token) throw new Error("Missing authentication token.");
      const uploaded = await uploadDocumentToImageKit(
        file,
        token,
        "/car-rental/licenses",
        true
      );
      setLicenseDocUrl(uploaded.url);
      setLicenseFileId(uploaded.fileId);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to upload licence proof."
      );
    } finally {
      setUploadingLicense(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!useSavedDetails) {
      const cleanAadhaar = aadhaarNumber.replace(/[\s-]+/g, "").trim();
      if (!/^\d{12}$/.test(cleanAadhaar)) {
        setError("Please enter a valid 12-digit Aadhaar Card number.");
        return;
      }
      if (!aadhaarDocUrl.trim()) {
        setError("Please upload your Aadhaar Card proof (PDF or Image).");
        return;
      }
      if (!licenseNumber.trim()) {
        setError("Please enter your Driving Licence number.");
        return;
      }
      if (!licenseDocUrl.trim()) {
        setError("Please upload your Driving Licence proof (PDF or Image).");
        return;
      }
    }

    setSubmitting(true);

    try {
      const res = await authFetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          carId,
          useSavedDetails,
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
            aadhaarNumber: aadhaarNumber.replace(/[\s-]+/g, "").trim(),
            aadhaarDocumentUrl: aadhaarDocUrl,
            aadhaarFileId,
            drivingLicenseNumber: licenseNumber.trim().toUpperCase(),
            drivingLicenseDocumentUrl: licenseDocUrl,
            drivingLicenseFileId: licenseFileId,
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

      await refreshProfile().catch(() => {});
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
      <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-8 text-center text-sm text-rose-300">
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
          <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 text-xs font-medium text-rose-200">
            {error}
          </div>
        )}

        {/* Saved Details Option for Repeat Bookings */}
        {savedReady && initialProfile && (
          <section className="rounded-lg border border-[#39FF14]/40 bg-[#111111] p-5 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#39FF14]/40 bg-[#39FF14]/10 text-[#39FF14]">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-sm font-bold uppercase tracking-wider text-white">
                    Saved KYC &amp; Contact Details Found
                  </h2>
                  <p className="mt-0.5 text-xs text-[#A0A0A0]">
                    Your address, Aadhaar proof, and Driving Licence proof from
                    your profile are ready to reuse.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setUseSavedDetails(true)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition ${
                    useSavedDetails
                      ? "bg-[#39FF14] text-black"
                      : "border border-zinc-700 bg-[#050505] text-zinc-300 hover:border-[#39FF14]"
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Proceed with Same Details
                </button>
                <button
                  type="button"
                  onClick={() => setUseSavedDetails(false)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition ${
                    !useSavedDetails
                      ? "bg-[#39FF14] text-black"
                      : "border border-zinc-700 bg-[#050505] text-zinc-300 hover:border-[#39FF14]"
                  }`}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Details
                </button>
              </div>
            </div>

            {useSavedDetails && (
              <div className="mt-4 grid grid-cols-1 gap-4 rounded-md border border-zinc-800 bg-[#050505] p-4 text-xs sm:grid-cols-2">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#A0A0A0]">
                    Customer &amp; Contact
                  </p>
                  <p className="mt-1 font-semibold text-white">
                    {initialProfile.name}
                  </p>
                  <p className="text-zinc-300">
                    {initialProfile.email} · {initialProfile.phone}
                  </p>
                  <p className="mt-1 text-[#A0A0A0]">
                    {initialProfile.address.street}, {initialProfile.address.city},{" "}
                    {initialProfile.address.state} {initialProfile.address.pincode}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#A0A0A0]">
                    Verified Documents
                  </p>
                  <p className="mt-1 text-zinc-200">
                    <strong className="text-white">Aadhaar:</strong>{" "}
                    <span className="font-mono text-[#39FF14]">
                      {initialProfile.aadhaar?.aadhaarNumber}
                    </span>
                  </p>
                  <p className="mt-1 text-zinc-200">
                    <strong className="text-white">Driving Licence:</strong>{" "}
                    <span className="font-mono text-[#39FF14]">
                      {initialProfile.drivingLicense.licenseNumber}
                    </span>
                  </p>
                </div>

                <div className="sm:col-span-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <DocumentPreviewCard
                    url={initialProfile.aadhaar?.documentUrl || ""}
                    label="Saved Aadhaar Proof"
                  />
                  <DocumentPreviewCard
                    url={initialProfile.drivingLicense.documentUrl}
                    label="Saved Driving Licence Proof"
                  />
                </div>
              </div>
            )}
          </section>
        )}

        {/* Full Customer & KYC Form (First-time or when editing details) */}
        {!useSavedDetails && (
          <>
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
                    placeholder="+91 98765 43210"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>PIN Code *</label>
                  <input
                    required
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="756001"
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
              </div>
            </section>

            <section className="rounded-lg border border-zinc-800 bg-[#111111] p-5 sm:p-6">
              <div className="mb-4">
                <h2 className="font-display text-sm font-bold uppercase tracking-wider text-white">
                  Compulsory KYC Verification (Aadhaar &amp; Driving Licence)
                </h2>
                <p className="mt-1 text-xs text-[#A0A0A0]">
                  Both Aadhaar Card and Driving Licence numbers with PDF or Image
                  proofs are required and saved for your future bookings.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                {/* Aadhaar Column */}
                <div className="space-y-3 rounded-md border border-zinc-800 bg-[#050505] p-4">
                  <div>
                    <label className={labelClass}>
                      Aadhaar Card Number (12 digits) *
                    </label>
                    <input
                      required
                      inputMode="numeric"
                      value={aadhaarNumber}
                      onChange={(e) => setAadhaarNumber(e.target.value)}
                      placeholder="1234 5678 9012"
                      className={`${inputClass} font-mono`}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Aadhaar Proof (PDF or Image) *
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => aadhaarFileRef.current?.click()}
                        disabled={uploadingAadhaar}
                        className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-[#111111] px-3 py-2 text-xs font-semibold text-zinc-200 hover:border-[#39FF14]"
                      >
                        {uploadingAadhaar ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <FileUp className="h-4 w-4 text-[#39FF14]" />
                        )}
                        {aadhaarDocUrl ? "Replace Proof" : "Upload Aadhaar PDF/Image"}
                      </button>
                      {aadhaarDocUrl && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#39FF14]">
                          <CheckCircle2 className="h-4 w-4" />
                          Attached
                        </span>
                      )}
                    </div>
                    <input
                      ref={aadhaarFileRef}
                      type="file"
                      accept="image/*,application/pdf,.pdf"
                      className="hidden"
                      onChange={(e) =>
                        handleAadhaarUpload(e.target.files?.[0] ?? null)
                      }
                    />
                  </div>

                  {aadhaarDocUrl && (
                    <DocumentPreviewCard
                      url={aadhaarDocUrl}
                      label="Aadhaar Card Proof"
                    />
                  )}
                </div>

                {/* Driving Licence Column */}
                <div className="space-y-3 rounded-md border border-zinc-800 bg-[#050505] p-4">
                  <div>
                    <label className={labelClass}>
                      Driving Licence Number *
                    </label>
                    <input
                      required
                      value={licenseNumber}
                      onChange={(e) =>
                        setLicenseNumber(e.target.value.toUpperCase())
                      }
                      placeholder="OD01 20200012345"
                      className={`${inputClass} font-mono uppercase`}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Driving Licence Proof (PDF or Image) *
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => licenseFileRef.current?.click()}
                        disabled={uploadingLicense}
                        className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-[#111111] px-3 py-2 text-xs font-semibold text-zinc-200 hover:border-[#39FF14]"
                      >
                        {uploadingLicense ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <FileUp className="h-4 w-4 text-[#39FF14]" />
                        )}
                        {licenseDocUrl ? "Replace Proof" : "Upload DL PDF/Image"}
                      </button>
                      {licenseDocUrl && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#39FF14]">
                          <CheckCircle2 className="h-4 w-4" />
                          Attached
                        </span>
                      )}
                    </div>
                    <input
                      ref={licenseFileRef}
                      type="file"
                      accept="image/*,application/pdf,.pdf"
                      className="hidden"
                      onChange={(e) =>
                        handleLicenseUpload(e.target.files?.[0] ?? null)
                      }
                    />
                  </div>

                  {licenseDocUrl && (
                    <DocumentPreviewCard
                      url={licenseDocUrl}
                      label="Driving Licence Proof"
                    />
                  )}
                </div>
              </div>
            </section>
          </>
        )}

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
          disabled={submitting || uploadingAadhaar || uploadingLicense}
          className="flex w-full items-center justify-center gap-2 rounded-md bg-[#39FF14] px-5 py-3 text-sm font-bold uppercase tracking-wider text-black shadow-[0_0_20px_rgba(57,255,20,0.25)] transition hover:bg-[#57ff38] disabled:opacity-50"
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
            reviews your Aadhaar &amp; Driving Licence verification and confirms
            your official schedule.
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
