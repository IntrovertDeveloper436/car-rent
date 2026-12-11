"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useAuth } from "@/context/AuthContext";

export function CustomerLoginCard({
  nextPath,
  compact = false,
}: {
  nextPath?: string | null;
  compact?: boolean;
}) {
  const { configured, signInWithEmail, signInWithGoogle, sendPasswordReset } =
    useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const navigateAfterLogin = (role?: string) => {
    if (role === "ADMIN") {
      router.push("/admin/dashboard");
      return;
    }
    const safeNext =
      nextPath && nextPath.startsWith("/") && !nextPath.startsWith("/admin")
        ? nextPath
        : "/dashboard";
    router.push(safeNext);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);

    try {
      if (resetMode) {
        await sendPasswordReset(email);
        setInfo(
          "If an account exists for that email, a password reset link has been sent."
        );
        setResetMode(false);
      } else {
        const synced = await signInWithEmail(email.trim(), password);
        navigateAfterLogin(synced?.role);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setInfo(null);
    setGoogleSubmitting(true);
    try {
      const synced = await signInWithGoogle();
      navigateAfterLogin(synced?.role);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Google authentication failed."
      );
    } finally {
      setGoogleSubmitting(false);
    }
  };

  return (
    <div
      className={`w-full rounded-xl border border-[#39FF14]/25 bg-[#111111] shadow-[0_0_40px_rgba(57,255,20,0.08)] ${
        compact ? "p-6" : "mx-auto max-w-md p-6 sm:p-8"
      }`}
    >
      <div className={compact ? "mb-4" : "mb-6 text-center"}>
        <div className={compact ? "mb-2 flex justify-start" : "mb-3 flex justify-center"}>
          <BrandLogo href="/" size="md" />
        </div>
        <span className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#39FF14]">
          Turboselfdrive Member Access
        </span>
        <h2
          className={`mt-1 font-display font-bold tracking-wider text-white uppercase ${
            compact ? "text-xl" : "text-2xl"
          }`}
        >
          {resetMode ? "Reset Password" : "Customer Sign In"}
        </h2>
        <p className="mt-1 text-xs text-zinc-400">
          {resetMode
            ? "Enter your email to receive a password reset link."
            : "Sign in with your User ID (Email) & Password or Google."}
        </p>
      </div>

      {!configured && (
        <div className="mb-4 rounded-xl border border-amber-500/40 bg-amber-950/40 p-3 text-xs text-amber-200">
          Firebase environment variables are not configured in{" "}
          <code className="font-mono">.env.local</code>.
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-950/50 p-3 text-xs font-medium text-rose-200">
          {error}
        </div>
      )}

      {info && (
        <div className="mb-4 rounded-xl border border-lime-400/40 bg-lime-950/40 p-3 text-xs font-medium text-lime-200">
          {info}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label
            htmlFor={compact ? "home-login-email" : "login-email"}
            className="mb-1.5 block text-xs font-medium text-zinc-300"
          >
            User ID (Email Address)
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              id={compact ? "home-login-email" : "login-email"}
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-zinc-800 bg-[#050706] py-2.5 pl-10 pr-3 text-sm text-white placeholder:text-zinc-600 outline-none transition focus:border-lime-400 focus:ring-2 focus:ring-lime-400/20"
            />
          </div>
        </div>

        {!resetMode && (
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor={compact ? "home-login-password" : "login-password"}
                className="block text-xs font-medium text-zinc-300"
              >
                Password
              </label>
              <button
                type="button"
                onClick={() => {
                  setResetMode(true);
                  setError(null);
                }}
                className="text-xs font-medium text-lime-400 hover:text-lime-300"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                id={compact ? "home-login-password" : "login-password"}
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-zinc-800 bg-[#050706] py-2.5 pl-10 pr-10 text-sm text-white placeholder:text-zinc-600 outline-none transition focus:border-lime-400 focus:ring-2 focus:ring-lime-400/20"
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
        )}

        <button
          type="submit"
          disabled={!configured || submitting || googleSubmitting}
          className="flex w-full items-center justify-center gap-2 rounded-md bg-[#39FF14] px-4 py-2.5 text-sm font-bold uppercase tracking-wider text-black shadow-[0_0_20px_rgba(57,255,20,0.25)] transition hover:bg-[#57ff38] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {resetMode ? "Send Reset Link" : "Sign In"}
        </button>

        {resetMode && (
          <button
            type="button"
            onClick={() => {
              setResetMode(false);
              setError(null);
            }}
            className="w-full text-center text-xs font-medium text-zinc-400 hover:text-white"
          >
            Back to Sign In
          </button>
        )}
      </form>

      {!resetMode && (
        <>
          <div className="my-4 flex items-center gap-3">
            <div className="h-px flex-1 bg-zinc-800" />
            <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              or
            </span>
            <div className="h-px flex-1 bg-zinc-800" />
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={!configured || submitting || googleSubmitting}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-zinc-800 bg-[#050706] px-4 py-2.5 text-sm font-semibold text-zinc-100 transition hover:border-lime-400/50 hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-50"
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
            Continue with Google
          </button>
        </>
      )}

      <p className="mt-5 text-center text-xs text-zinc-400">
        New to Turboselfdrive?{" "}
        <Link
          href="/register"
          className="font-semibold text-lime-400 hover:text-lime-300"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
