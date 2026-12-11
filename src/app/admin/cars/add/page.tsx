"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { CarForm } from "@/components/CarForm";

export default function AddCarPage() {
  return (
    <AdminShell
      title="Add New Vehicle"
      description="Create a vehicle record and upload its photos to ImageKit."
      actions={
        <Link
          href="/admin/cars"
          className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-[#111111] px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-200 hover:border-[#39FF14] hover:text-[#39FF14]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Vehicles
        </Link>
      }
    >
      <CarForm />
    </AdminShell>
  );
}
