"use client";

import { AdminLoginCard } from "@/components/AdminLoginCard";
import { Navbar } from "@/components/Navbar";

export default function AdminLoginPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <AdminLoginCard />
      </main>
    </div>
  );
}
