"use client";

import React, { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { CustomerLoginCard } from "@/components/CustomerLoginCard";
import { Navbar } from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";

function LoginFormContent() {
  const { user, profile, loading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");

  useEffect(() => {
    if (loading || !user || !profile) return;
    if (profile.role === "ADMIN") {
      router.replace("/admin/dashboard");
      return;
    }
    const safeNext =
      nextPath && nextPath.startsWith("/") && !nextPath.startsWith("/admin")
        ? nextPath
        : "/dashboard";
    router.replace(safeNext);
  }, [loading, user, profile, nextPath, router]);

  return <CustomerLoginCard nextPath={nextPath} />;
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#050505]">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Suspense
          fallback={
            <div className="flex items-center gap-2 text-sm text-[#A0A0A0]">
              <Loader2 className="h-5 w-5 animate-spin text-[#39FF14]" />
              Loading...
            </div>
          }
        >
          <LoginFormContent />
        </Suspense>
      </main>
    </div>
  );
}
