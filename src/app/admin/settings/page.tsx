"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, KeyRound, Loader2, Save } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";

export default function AdminSettingsPage() {
  const { authFetch, profile } = useAuth();

  const [businessName, setBusinessName] = useState("Turboselfdrive");
  const [tagline, setTagline] = useState("DRIVE YOURSELF");
  const [contactPhone, setContactPhone] = useState("+91 82493 63248");
  const [contactEmail, setContactEmail] = useState(
    "turbodrivebalasore@gmail.com"
  );
  const [pickupHubAddress, setPickupHubAddress] = useState(
    "Station Road, near Draupadi Hotel, near the Railway Colony, Balasore, Odisha 756001"
  );
  const [defaultPickupLocation, setDefaultPickupLocation] = useState(
    "Balasore Station Road Hub"
  );
  const [allowNewBookingRequests, setAllowNewBookingRequests] = useState(true);

  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);
  const [settingsErr, setSettingsErr] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPass, setSavingPass] = useState(false);
  const [passMsg, setPassMsg] = useState<string | null>(null);
  const [passErr, setPassErr] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.role !== "ADMIN") return;
    let active = true;
    authFetch("/api/admin/settings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.settings) return;
        const s = data.settings;
        setBusinessName(s.businessName || "Turboselfdrive");
        setTagline(s.tagline || "DRIVE YOURSELF");
        setContactPhone(s.contactPhone || "+91 82493 63248");
        setContactEmail(s.contactEmail || "turbodrivebalasore@gmail.com");
        setPickupHubAddress(s.pickupHubAddress || "");
        setDefaultPickupLocation(s.defaultPickupLocation || "");
        setAllowNewBookingRequests(s.allowNewBookingRequests !== false);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authFetch, profile]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsMsg(null);
    setSettingsErr(null);

    try {
      const res = await authFetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName,
          tagline,
          contactPhone,
          contactEmail,
          pickupHubAddress,
          defaultPickupLocation,
          allowNewBookingRequests,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save settings.");
      setSettingsMsg("Settings saved to MongoDB.");
    } catch (err) {
      setSettingsErr(
        err instanceof Error ? err.message : "Failed to save settings."
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassErr(null);
    setPassMsg(null);

    if (newPassword.length < 8) {
      setPassErr("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassErr("New passwords do not match.");
      return;
    }

    setSavingPass(true);
    try {
      const res = await authFetch("/api/admin/auth/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Password update failed.");
      setPassMsg("Administrator password updated (hashed with bcrypt).");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPassErr(
        err instanceof Error ? err.message : "Failed to update password."
      );
    } finally {
      setSavingPass(false);
    }
  };

  const inputClass =
    "w-full rounded-md border border-zinc-800 bg-[#050505] px-3 py-2.5 text-sm text-white outline-none transition focus:border-[#39FF14]";
  const labelClass =
    "mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#A0A0A0]";

  return (
    <AdminShell
      title="Admin Settings"
      description="Manage Turboselfdrive hub settings and administrator security."
    >
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-[#39FF14]" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveSettings}
            className="space-y-4 rounded-lg border border-zinc-800 bg-[#111111] p-6 lg:col-span-7"
          >
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Business &amp; Hub Configuration
            </h2>

            {settingsErr && (
              <div className="rounded-md border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-300">
                {settingsErr}
              </div>
            )}
            {settingsMsg && (
              <div className="flex items-center gap-2 rounded-md border border-[#39FF14]/40 bg-[#39FF14]/10 p-3 text-xs text-[#39FF14]">
                <CheckCircle2 className="h-4 w-4" />
                {settingsMsg}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Brand Name</label>
                <input
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Tagline</label>
                <input
                  required
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Contact Phone</label>
                <input
                  required
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Support Email</label>
                <input
                  type="email"
                  required
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Default Pickup Location</label>
                <input
                  required
                  value={defaultPickupLocation}
                  onChange={(e) => setDefaultPickupLocation(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Hub Address</label>
                <textarea
                  rows={2}
                  required
                  value={pickupHubAddress}
                  onChange={(e) => setPickupHubAddress(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-300">
                  <input
                    type="checkbox"
                    checked={allowNewBookingRequests}
                    onChange={(e) =>
                      setAllowNewBookingRequests(e.target.checked)
                    }
                    className="h-4 w-4 rounded border-zinc-700 bg-[#050505] accent-[#39FF14]"
                  />
                  Accept new customer booking requests
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#39FF14] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-[#57ff38] disabled:opacity-50 sm:w-auto"
            >
              {savingSettings ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Settings
            </button>
          </form>

          <form
            onSubmit={handleChangePassword}
            className="space-y-4 rounded-lg border border-zinc-800 bg-[#111111] p-6 lg:col-span-5"
          >
            <h2 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-white">
              <KeyRound className="h-4 w-4 text-[#39FF14]" />
              Admin Password (bcrypt)
            </h2>
            <p className="text-xs text-[#A0A0A0]">
              Signed in as <strong className="text-white">{profile?.email}</strong>. Passwords are
              always stored as 12-round bcrypt hashes.
            </p>

            {passErr && (
              <div className="rounded-md border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-300">
                {passErr}
              </div>
            )}
            {passMsg && (
              <div className="flex items-center gap-2 rounded-md border border-[#39FF14]/40 bg-[#39FF14]/10 p-3 text-xs text-[#39FF14]">
                <CheckCircle2 className="h-4 w-4" />
                {passMsg}
              </div>
            )}

            <div>
              <label className={labelClass}>Current Password</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>New Password (min 8 chars)</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Confirm New Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={savingPass}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-[#39FF14]/50 bg-[#050505] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#39FF14] transition hover:bg-[#39FF14] hover:text-black disabled:opacity-50"
            >
              {savingPass && <Loader2 className="h-4 w-4 animate-spin" />}
              Update Admin Password
            </button>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
