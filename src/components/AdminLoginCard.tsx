"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useAuth } from "@/context/AuthContext";

export function AdminLoginCard() {
  const {
    profile,
    loading,
    configured,
    signInAdminWithCredentials,
    signInWithGoogle,
    signOut,
  } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loading || !profile) return;
    if (profile.role === "ADMIN") {
      router.replace("/admin/dashboard");
    }
  }, [loading, profile, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const adminUser = await signInAdminWithCredentials(
        email.trim(),
        password
      );
      if (adminUser.role !== "ADMIN") {
        await signOut();
        setError("Access denied. Administrator role is required.");
        return;
      }
      router.push("/admin/dashboard");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Administrator sign-in failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleAdminSignIn = async () => {
    setError(null);
    setGoogleSubmitting(true);
    try {
      const synced = await signInWithGoogle();
      if (synced?.role !== "ADMIN") {
        await signOut();
        setError(
          "Access denied. This Google account does not have ADMIN privileges in MongoDB."
        );
        return;
      }
      router.push("/admin/dashboard");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Google sign-in failed."
      );
    } finally {
      setGoogleSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-[#39FF14]/25 bg-[#111111] p-6 shadow-[0_0_40px_rgba(57,255,20,0.08)] sm:p-8">
      <div className="mb-6 text-center">
        <div className="mb-3 flex justify-center">
          <BrandLogo href="/" size="md" />
        </div>
        <div className="mx-auto mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#39FF14]/40 bg-[#39FF14]/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.25em] text-[#39FF14]">
          <ShieldCheck className="h-3.5 w-3.5" />
          Turboselfdrive Fleet Control
        </div>
        <h1 className="mt-1 font-[var(--font-orbitron)] text-2xl font-bold tracking-wider text-white uppercase">
          Admin Login
        </h1>
        <p className="mt-1.5 text-xs text-[#A0A0A0]">
          Sign in with your administrator ID &amp; password (bcrypt verified) or
          Google account.
        </p>
      </div>

      {profile && profile.role !== "ADMIN" && (
        <div className="mb-4 rounded-xl border border-amber-500/40 bg-amber-950/40 p-3 text-xs text-amber-200">
          Currently signed in as customer <strong>{profile.email}</strong>. Sign
          in with an administrator account below to continue.
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-950/50 p-3 text-xs font-medium text-rose-200">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="admin-email"
            className="mb-1.5 block text-xs font-medium text-zinc-300"
          >
            Admin Email / ID
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              id="admin-email"
              type="text"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@Turboselfdrive"
              className="w-full rounded-xl border border-zinc-800 bg-[#050505] py-2.5 pl-10 pr-3 text-sm text-white placeholder:text-zinc-600 outline-none transition focus:border-[#39FF14] focus:ring-2 focus:ring-[#39FF14]/20"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="admin-password"
            className="mb-1.5 block text-xs font-medium text-zinc-300"
          >
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              id="admin-password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-zinc-800 bg-[#050505] py-2.5 pl-10 pr-10 text-sm text-white placeholder:text-zinc-600 outline-none transition focus:border-[#39FF14] focus:ring-2 focus:ring-[#39FF14]/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || googleSubmitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#39FF14] px-4 py-2.5 text-sm font-bold text-black shadow-[0_0_20px_rgba(57,255,20,0.25)] transition hover:bg-[#57ff38] disabled:opacity-50"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Sign In to Admin Dashboard
        </button>
      </form>

      {configured && (
        <>
          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-zinc-800" />
            <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              or
            </span>
            <div className="h-px flex-1 bg-zinc-800" />
          </div>

          <button
            type="button"
            onClick={handleGoogleAdminSignIn}
            disabled={submitting || googleSubmitting}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-zinc-800 bg-[#050505] px-4 py-2.5 text-sm font-semibold text-zinc-100 transition hover:border-[#39FF14]/50 hover:bg-zinc-900 disabled:opacity-50"
          >
            {googleSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                />
              </svg>
            )}
            Admin Sign In with Google
          </button>
        </>
      )}

      <p className="mt-6 text-center text-xs text-zinc-400">
        <Link href="/" className="hover:text-[#39FF14]">
          ← Return to Turboselfdrive Home
        </Link>
      </p>
    </div>
  );
}
