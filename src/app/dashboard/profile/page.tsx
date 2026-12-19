"use client";

import React, { useRef, useState } from "react";
import { CheckCircle2, FileUp, Loader2 } from "lucide-react";
import { CustomerShell } from "@/components/CustomerShell";
import { DocumentPreviewCard } from "@/components/DocumentPreviewCard";
import { useAuth } from "@/context/AuthContext";
import { uploadDocumentToImageKit } from "@/lib/upload-client";
import type { PublicUser } from "@/types/models";

function ProfileForm({ initialProfile }: { initialProfile: PublicUser | null }) {
  const { authFetch, getIdToken, refreshProfile } = useAuth();
  const aadhaarFileRef = useRef<HTMLInputElement | null>(null);
  const licenseFileRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(initialProfile?.name || "");
  const [fatherName, setFatherName] = useState(initialProfile?.fatherName || "");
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
  const [aadhaarUrl, setAadhaarUrl] = useState(
    initialProfile?.aadhaar?.documentUrl || ""
  );
  const [aadhaarFileId, setAadhaarFileId] = useState(
    initialProfile?.aadhaar?.imageKitFileId || ""
  );

  const [licenseNumber, setLicenseNumber] = useState(
    initialProfile?.drivingLicense?.licenseNumber || ""
  );
  const [documentUrl, setDocumentUrl] = useState(
    initialProfile?.drivingLicense?.documentUrl || ""
  );
  const [imageKitFileId, setImageKitFileId] = useState(
    initialProfile?.drivingLicense?.imageKitFileId || ""
  );

  const [uploadingAadhaar, setUploadingAadhaar] = useState(false);
  const [uploadingLicense, setUploadingLicense] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const profile = initialProfile;

  const handleUploadAadhaar = async (file: File | null) => {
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
      setAadhaarUrl(uploaded.url);
      setAadhaarFileId(uploaded.fileId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Aadhaar upload failed.");
    } finally {
      setUploadingAadhaar(false);
    }
  };

  const handleUploadLicense = async (file: File | null) => {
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
      setDocumentUrl(uploaded.url);
      setImageKitFileId(uploaded.fileId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploadingLicense(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const cleanAadhaar = aadhaarNumber.replace(/[\s-]+/g, "").trim();
    if (cleanAadhaar && !/^\d{12}$/.test(cleanAadhaar)) {
      setError("Aadhaar number must be exactly 12 digits.");
      return;
    }

    setSaving(true);
    try {
      const res = await authFetch("/api/users/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          fatherName,
          phone,
          address: { street, city, state: stateName, pincode },
          aadhaar: {
            aadhaarNumber: cleanAadhaar,
            documentUrl: aadhaarUrl,
            imageKitFileId: aadhaarFileId,
          },
          drivingLicense: {
            licenseNumber: licenseNumber.trim().toUpperCase(),
            documentUrl,
            imageKitFileId,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update profile.");
      }
      await refreshProfile();
      setMessage("Profile & KYC details saved successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full rounded-md border border-zinc-800 bg-[#050505] px-3 py-2.5 text-sm text-white outline-none transition focus:border-[#39FF14]";
  const labelClass =
    "mb-1.5 block text-xs font-medium text-zinc-300";

  return (
    <CustomerShell
      title="My Profile & KYC"
      description="Manage your contact information, Aadhaar Card, and Driving Licence documents for faster repeat bookings."
    >
      <form
        onSubmit={handleSave}
        className="space-y-6 rounded-lg border border-zinc-800 bg-[#111111] p-5 sm:p-6"
      >
        {error && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}
        {message && (
          <div className="flex items-center gap-2 rounded-lg border border-[#39FF14]/40 bg-[#39FF14]/10 p-3 text-xs text-[#39FF14]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {message}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Email (Primary Firebase Identity)</label>
            <input
              disabled
              value={profile?.email || ""}
              className={`${inputClass} cursor-not-allowed border-zinc-800/60 bg-zinc-900 text-zinc-400`}
            />
          </div>
          <div>
            <label className={labelClass}>Account Created</label>
            <input
              disabled
              value={
                profile?.createdAt
                  ? new Date(profile.createdAt).toLocaleDateString()
                  : ""
              }
              className={`${inputClass} cursor-not-allowed border-zinc-800/60 bg-zinc-900 text-zinc-400`}
            />
          </div>
          <div>
            <label className={labelClass}>Full Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Father / Guardian Name (S/o)</label>
            <input
              value={fatherName}
              onChange={(e) => setFatherName(e.target.value)}
              placeholder="S/o name as per agreement"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Phone Number</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Street Address</label>
            <input
              value={street}
              onChange={(e) => setStreet(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>City</label>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>State</label>
            <input
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>PIN Code</label>
            <input
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Aadhaar Card Number (12 digits)</label>
            <input
              inputMode="numeric"
              value={aadhaarNumber}
              onChange={(e) => setAadhaarNumber(e.target.value)}
              placeholder="1234 5678 9012"
              className={`${inputClass} font-mono`}
            />
          </div>
          <div>
            <label className={labelClass}>Driving Licence Number</label>
            <input
              value={licenseNumber}
              onChange={(e) => setLicenseNumber(e.target.value.toUpperCase())}
              className={`${inputClass} font-mono uppercase`}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 border-t border-zinc-800 pt-5 sm:grid-cols-2">
          {/* Aadhaar Proof */}
          <div className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Aadhaar Card Proof (PDF / Image)
                </h3>
                <p className="text-xs text-[#A0A0A0]">
                  Saved for instant reuse on future bookings.
                </p>
              </div>
              <button
                type="button"
                onClick={() => aadhaarFileRef.current?.click()}
                disabled={uploadingAadhaar}
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-zinc-700 bg-[#050505] px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:border-[#39FF14] hover:text-[#39FF14]"
              >
                {uploadingAadhaar ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileUp className="h-4 w-4 text-[#39FF14]" />
                )}
                {aadhaarUrl ? "Replace Aadhaar" : "Upload Aadhaar"}
              </button>
              <input
                ref={aadhaarFileRef}
                type="file"
                accept="image/*,application/pdf,.pdf"
                className="hidden"
                onChange={(e) =>
                  handleUploadAadhaar(e.target.files?.[0] ?? null)
                }
              />
            </div>

            {aadhaarUrl && (
              <DocumentPreviewCard url={aadhaarUrl} label="Aadhaar Card Proof" />
            )}
          </div>

          {/* Driving Licence Proof */}
          <div className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Driving Licence Proof (PDF / Image)
                </h3>
                <p className="text-xs text-[#A0A0A0]">
                  Saved for instant reuse on future bookings.
                </p>
              </div>
              <button
                type="button"
                onClick={() => licenseFileRef.current?.click()}
                disabled={uploadingLicense}
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-zinc-700 bg-[#050505] px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:border-[#39FF14] hover:text-[#39FF14]"
              >
                {uploadingLicense ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileUp className="h-4 w-4 text-[#39FF14]" />
                )}
                {documentUrl ? "Replace DL" : "Upload DL"}
              </button>
              <input
                ref={licenseFileRef}
                type="file"
                accept="image/*,application/pdf,.pdf"
                className="hidden"
                onChange={(e) =>
                  handleUploadLicense(e.target.files?.[0] ?? null)
                }
              />
            </div>

            {documentUrl && (
              <DocumentPreviewCard
                url={documentUrl}
                label="Driving Licence Proof"
              />
            )}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || uploadingAadhaar || uploadingLicense}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#39FF14] px-5 py-2.5 text-sm font-bold uppercase tracking-wider text-black hover:bg-[#57ff38] disabled:opacity-50 sm:w-auto"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Profile
          </button>
        </div>
      </form>
    </CustomerShell>
  );
}

export default function CustomerProfilePage() {
  const { profile } = useAuth();
  return <ProfileForm key={profile?._id || "init"} initialProfile={profile} />;
}
