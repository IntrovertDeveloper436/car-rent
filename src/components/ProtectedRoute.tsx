"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AlertTriangle, Loader2, ShieldAlert } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import type { UserRole } from "@/types/models";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: UserRole;
  redirectTo?: string;
}

export function ProtectedRoute({
  children,
  requiredRole,
  redirectTo,
}: ProtectedRouteProps) {
  const { user, profile, syncWarning, loading, signOut, refreshProfile } =
    useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const isAuthenticated = Boolean(user || profile);

  const loginTarget =
    redirectTo ||
    (requiredRole === "ADMIN"
      ? "/admin"
      : `/login?next=${encodeURIComponent(pathname || "/dashboard")}`);

  useEffect(() => {
    if (loading) return;
    if (!isAuthenticated) {
      router.replace(loginTarget);
      return;
    }
    if (requiredRole === "ADMIN" && profile && profile.role !== "ADMIN") {
      router.replace("/dashboard");
      return;
    }
    if (requiredRole === "CUSTOMER" && profile && profile.role === "ADMIN") {
      router.replace("/admin/dashboard");
    }
  }, [loading, isAuthenticated, profile, requiredRole, loginTarget, router]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-zinc-400">
        <Loader2 className="h-7 w-7 animate-spin text-lime-400" />
        <p className="mt-3 text-sm">Verifying session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  if (!profile && syncWarning) {
    return (
      <div className="mx-auto my-16 max-w-md rounded-2xl border border-amber-500/40 bg-[#0b100c] p-8 text-center shadow-xs">
        <AlertTriangle className="mx-auto h-10 w-10 text-amber-400" />
        <h2 className="mt-4 text-lg font-semibold text-white">
          Database Sync Issue
        </h2>
        <p className="mt-2 text-xs text-zinc-400">{syncWarning}</p>
        <div className="mt-5 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => void refreshProfile()}
            className="rounded-xl bg-lime-400 px-4 py-2 text-xs font-bold text-black hover:bg-lime-300"
          >
            Retry
          </button>
          <button
            type="button"
            onClick={signOut}
            className="rounded-xl border border-zinc-700 px-4 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-900"
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  if (profile?.accountStatus === "SUSPENDED") {
    return (
      <div className="mx-auto my-16 max-w-md rounded-2xl border border-rose-500/40 bg-[#0b100c] p-8 text-center shadow-xs">
        <ShieldAlert className="mx-auto h-10 w-10 text-rose-500" />
        <h2 className="mt-4 text-lg font-semibold text-white">
          Account Suspended
        </h2>
        <p className="mt-2 text-sm text-zinc-400">
          Your account has been suspended by an administrator. Please contact
          support for assistance.
        </p>
        <button
          type="button"
          onClick={signOut}
          className="mt-5 rounded-xl bg-lime-400 px-4 py-2 text-sm font-bold text-black hover:bg-lime-300"
        >
          Sign out
        </button>
      </div>
    );
  }

  if (requiredRole === "ADMIN" && (!profile || profile.role !== "ADMIN")) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-zinc-400">
        <Loader2 className="h-6 w-6 animate-spin text-[#39FF14]" />
        <p className="mt-3 text-sm">Checking administrator permissions...</p>
      </div>
    );
  }

  if (requiredRole === "CUSTOMER" && (!profile || profile.role !== "CUSTOMER")) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-zinc-400">
        <Loader2 className="h-6 w-6 animate-spin text-[#39FF14]" />
        <p className="mt-3 text-sm">Verifying customer account...</p>
      </div>
    );
  }

  return <>{children}</>;
}
