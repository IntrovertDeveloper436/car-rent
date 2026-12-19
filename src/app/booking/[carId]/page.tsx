"use client";

import React, { Suspense, use, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Car,
  CheckCircle2,
  Clock,
  Edit3,
  FileUp,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { DocumentPreviewCard } from "@/components/DocumentPreviewCard";
import { Navbar } from "@/components/Navbar";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import {
  AgreementDisplayData,
  RentalAgreementCard,
} from "@/components/RentalAgreementCard";
import { useAuth } from "@/context/AuthContext";
import { toDateTimeLocalValue } from "@/lib/date-utils";
import { getDefault12HourPrice } from "@/lib/rental-fines";
import { uploadDocumentToImageKit } from "@/lib/upload-client";
import type { PublicCar, PublicUser, RentalDurationType } from "@/types/models";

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

function addHoursToLocalValue(localValue: string, hours: number): string {
  if (!localValue) return "";
  const parsed = new Date(localValue);
  if (Number.isNaN(parsed.getTime())) return "";
  return toDateTimeLocalValue(new Date(parsed.getTime() + hours * 60 * 60 * 1000));
}

function formatHumanDateTime(localValue: string): string {
  if (!localValue) return "";
  const parsed = new Date(localValue);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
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
  const [fatherName, setFatherName] = useState(
    initialProfile?.fatherName || ""
  );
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

  const [durationType, setDurationType] =
    useState<RentalDurationType>("12_HOURS");
  const [pickupDateTime, setPickupDateTime] = useState("");
  const [returnDateTime, setReturnDateTime] = useState("");
  const [pickupLocation, setPickupLocation] = useState("Balasore");
  const [additionalRequirements, setAdditionalRequirements] = useState("");
  const [agreementAccepted, setAgreementAccepted] = useState(false);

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

  const effectiveReturnDateTime = useMemo(() => {
    if (durationType === "12_HOURS" && pickupDateTime) {
      return addHoursToLocalValue(pickupDateTime, 12);
    }
    return returnDateTime;
  }, [durationType, pickupDateTime, returnDateTime]);

  const pricePer12Hours = useMemo(() => {
    if (!car) return 0;
    return (
      car.pricing.pricePer12Hours ||
      getDefault12HourPrice(car.pricing.pricePerDay)
    );
  }, [car]);

  const estimate = useMemo(() => {
    if (!car || !pickupDateTime || !effectiveReturnDateTime) return null;
    const start = new Date(pickupDateTime);
    const end = new Date(effectiveReturnDateTime);
    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      end <= start
    ) {
      return null;
    }

    const diffMs = end.getTime() - start.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    const is12Hours = durationType === "12_HOURS" && diffHours <= 12.1;

    const days = is12Hours
      ? 1
      : Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
    const base = is12Hours ? pricePer12Hours : days * car.pricing.pricePerDay;
    const deposit = car.pricing.securityDeposit;
    return {
      is12Hours,
      days,
      base,
      deposit,
      total: base + deposit,
    };
  }, [car, pickupDateTime, effectiveReturnDateTime, durationType, pricePer12Hours]);

  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }),
    []
  );

  const agreementData: AgreementDisplayData = useMemo(() => {
    const activeName =
      useSavedDetails && initialProfile ? initialProfile.name : name;
    const activeStreet =
      useSavedDetails && initialProfile
        ? initialProfile.address.street
        : street;
    const activeCity =
      useSavedDetails && initialProfile ? initialProfile.address.city : city;
    const activeState =
      useSavedDetails && initialProfile
        ? initialProfile.address.state
        : stateName;
    const activePincode =
      useSavedDetails && initialProfile
        ? initialProfile.address.pincode
        : pincode;
    const activeDl =
      useSavedDetails && initialProfile
        ? initialProfile.drivingLicense.licenseNumber
        : licenseNumber;
    const activeAadhaar =
      useSavedDetails && initialProfile
        ? initialProfile.aadhaar?.aadhaarNumber || ""
        : aadhaarNumber;
    const activePhone =
      useSavedDetails && initialProfile ? initialProfile.phone : phone;

    const addressParts = [activeStreet, activeCity, activeState]
      .map((s) => s?.trim())
      .filter(Boolean)
      .join(", ");
    const fullAddress =
      addressParts && activePincode?.trim()
        ? `${addressParts} - ${activePincode.trim()}`
        : addressParts;

    return {
      date: todayFormatted,
      customerName: activeName,
      fatherName: fatherName.trim(),
      addressAsPerDl: fullAddress,
      dlNumber: activeDl.trim().toUpperCase(),
      aadhaarNumber: activeAadhaar.replace(/[\s-]+/g, "").trim(),
      contactNumber: activePhone,
      vehicleName: car
        ? `${car.brand} ${car.name} (${car.model}, ${car.year})`
        : "",
      fromDateTime: formatHumanDateTime(pickupDateTime),
      toDateTime: formatHumanDateTime(effectiveReturnDateTime),
      registrationNumber: car?.registrationNumber || "",
      pickupLocation,
    };
  }, [
    useSavedDetails,
    initialProfile,
    name,
    fatherName,
    street,
    city,
    stateName,
    pincode,
    licenseNumber,
    aadhaarNumber,
    phone,
    car,
    pickupDateTime,
    effectiveReturnDateTime,
    pickupLocation,
    todayFormatted,
  ]);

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

    if (!fatherName.trim()) {
      setError("Please enter S/o (Father's / Guardian's Name) for the rental agreement.");
      return;
    }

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

    if (!pickupDateTime || !effectiveReturnDateTime) {
      setError("Please select your pickup and return schedule.");
      return;
    }

    if (!agreementAccepted) {
      setError(
        "Please read and check 'I agree' on the Turbo Drive Yourself Hire Agreement before submitting."
      );
      return;
    }

    setSubmitting(true);

    try {
      const pickupIso = new Date(pickupDateTime).toISOString();
      const returnIso = new Date(effectiveReturnDateTime).toISOString();

      const res = await authFetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          carId,
          useSavedDetails,
          agreementAccepted,
          customerDetails: {
            name,
            fatherName: fatherName.trim(),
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
            pickupDateTime: pickupIso,
            returnDateTime: returnIso,
            pickupLocation,
            durationType,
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
                    Your address (as per DL), Aadhaar proof, and Driving Licence
                    proof are ready to reuse and autofill the agreement.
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
              <div className="mt-4 space-y-4 rounded-md border border-zinc-800 bg-[#050505] p-4 text-xs">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                      {initialProfile.address.street},{" "}
                      {initialProfile.address.city},{" "}
                      {initialProfile.address.state}{" "}
                      {initialProfile.address.pincode}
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
                </div>

                {!initialProfile.fatherName?.trim() && (
                  <div className="border-t border-zinc-800 pt-3">
                    <label className={labelClass}>
                      S/o (Father&apos;s / Guardian&apos;s Name for Agreement) *
                    </label>
                    <input
                      required
                      value={fatherName}
                      onChange={(e) => setFatherName(e.target.value)}
                      placeholder="Enter father's or guardian's full name"
                      className={inputClass}
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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

        {/* Full Customer & KYC Form */}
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
                  <label className={labelClass}>
                    Father / Guardian Name (S/o) *
                  </label>
                  <input
                    required
                    value={fatherName}
                    onChange={(e) => setFatherName(e.target.value)}
                    placeholder="S/o name as on agreement"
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
                  <label className={labelClass}>Contact No. *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>
                    Street Address (As Per DL) *
                  </label>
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
                    placeholder="756001"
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
                  Both Aadhaar Card and Driving Licence numbers with PDF or
                  Image proofs are required and saved for your future bookings.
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
                        {aadhaarDocUrl
                          ? "Replace Proof"
                          : "Upload Aadhaar PDF/Image"}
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

        {/* Rental Plan (12 Hours vs Daily) & Schedule */}
        <section className="rounded-lg border border-zinc-800 bg-[#111111] p-5 sm:p-6">
          <h2 className="mb-4 font-display text-sm font-bold uppercase tracking-wider text-white">
            Rental Plan &amp; Schedule
          </h2>

          <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setDurationType("12_HOURS")}
              className={`flex items-start justify-between gap-3 rounded-lg border p-4 text-left transition ${
                durationType === "12_HOURS"
                  ? "border-[#39FF14] bg-[#39FF14]/10"
                  : "border-zinc-800 bg-[#050505] hover:border-zinc-600"
              }`}
            >
              <div>
                <p className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#39FF14]">
                  <Clock className="h-3.5 w-3.5" />
                  12 Hours Rent
                </p>
                <p className="mt-1 text-xs text-[#A0A0A0]">
                  Short trip package (Return auto-set to +12 hrs)
                </p>
              </div>
              <p className="font-display text-base font-bold text-white">
                ₹{pricePer12Hours.toLocaleString("en-IN")}
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setDurationType("DAILY");
                if (!returnDateTime && pickupDateTime) {
                  setReturnDateTime(addHoursToLocalValue(pickupDateTime, 24));
                }
              }}
              className={`flex items-start justify-between gap-3 rounded-lg border p-4 text-left transition ${
                durationType === "DAILY"
                  ? "border-[#39FF14] bg-[#39FF14]/10"
                  : "border-zinc-800 bg-[#050505] hover:border-zinc-600"
              }`}
            >
              <div>
                <p className="font-display text-xs font-bold uppercase tracking-wider text-white">
                  24 Hours / Multi-Day
                </p>
                <p className="mt-1 text-xs text-[#A0A0A0]">
                  Full-day &amp; outstation custom return date/time
                </p>
              </div>
              <p className="font-display text-base font-bold text-white">
                ₹{car.pricing.pricePerDay.toLocaleString("en-IN")}
                <span className="text-[11px] font-normal text-[#A0A0A0]">
                  /day
                </span>
              </p>
            </button>
          </div>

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
              <label className={labelClass}>
                Return Date &amp; Time *
                {durationType === "12_HOURS" ? " (Auto +12 Hours)" : ""}
              </label>
              <input
                type="datetime-local"
                required
                readOnly={durationType === "12_HOURS"}
                value={effectiveReturnDateTime}
                onChange={(e) => {
                  if (durationType === "DAILY") {
                    setReturnDateTime(e.target.value);
                  }
                }}
                className={`${inputClass} ${
                  durationType === "12_HOURS"
                    ? "cursor-not-allowed border-zinc-800/70 bg-zinc-900/70 text-[#39FF14]"
                    : ""
                }`}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>For Location (Travel Destination) *</label>
              <input
                required
                value={pickupLocation}
                onChange={(e) => setPickupLocation(e.target.value)}
                placeholder="e.g., Balasore / Puri / Bhubaneswar"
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

        {/* Turbo Drive Yourself Hire Agreement Preset (Autofilled) */}
        <section>
          <RentalAgreementCard
            data={agreementData}
            accepted={agreementAccepted}
            onAcceptedChange={setAgreementAccepted}
          />
        </section>

        <button
          type="submit"
          disabled={
            submitting ||
            uploadingAadhaar ||
            uploadingLicense ||
            !agreementAccepted
          }
          className="flex w-full items-center justify-center gap-2 rounded-md bg-[#39FF14] px-5 py-3 text-sm font-bold uppercase tracking-wider text-black shadow-[0_0_20px_rgba(57,255,20,0.25)] transition hover:bg-[#57ff38] disabled:cursor-not-allowed disabled:opacity-50"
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
              <p className="font-mono text-[11px] text-zinc-400">
                {car.registrationNumber}
              </p>
              <p className="text-xs text-[#A0A0A0]">
                {durationType === "12_HOURS"
                  ? `₹${pricePer12Hours.toLocaleString("en-IN")} / 12 hrs`
                  : `₹${car.pricing.pricePerDay.toLocaleString("en-IN")} / day`}
              </p>
            </div>
          </div>

          <dl className="mt-4 space-y-2 border-t border-zinc-800 pt-4 text-xs">
            <div className="flex justify-between">
              <dt className="text-[#A0A0A0]">Selected Plan</dt>
              <dd className="font-semibold text-[#39FF14]">
                {durationType === "12_HOURS"
                  ? "12 Hours Package"
                  : estimate
                    ? `${estimate.days} Day(s) Rental`
                    : "Daily (24 Hrs+)"}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#A0A0A0]">Estimated Rental</dt>
              <dd className="font-semibold text-white">
                {estimate ? `₹${estimate.base.toLocaleString("en-IN")}` : "—"}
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
                {estimate ? `₹${estimate.total.toLocaleString("en-IN")}` : "—"}
              </dd>
            </div>
          </dl>

          <div className="mt-4 rounded-md border border-zinc-800 bg-[#050505] p-3 text-[11px] leading-relaxed text-[#A0A0A0]">
            <p className="font-semibold text-zinc-200">Late Delay Schedule:</p>
            <p className="mt-1">
              1st hour: <strong className="text-white">₹400</strong> · 2nd hour:{" "}
              <strong className="text-white">₹300</strong> · 3rd+ hour:{" "}
              <strong className="text-white">₹200/hr</strong>. Same-day
              cancellation charges full rental amount.
            </p>
          </div>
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
