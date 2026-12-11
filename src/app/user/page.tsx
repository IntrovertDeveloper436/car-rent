"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { CustomerLoginCard } from "@/components/CustomerLoginCard";
import { Navbar } from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";

export default function UserPortalPage() {
  const { user, profile, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading || !user || !profile) return;
    router.replace(
      profile.role === "ADMIN" ? "/admin/dashboard" : "/dashboard"
    );
  }, [loading, user, profile, router]);

  return (
    <div className="flex min-h-screen flex-col bg-[#050505]">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <CustomerLoginCard />
      </main>
    </div>
  );
}
