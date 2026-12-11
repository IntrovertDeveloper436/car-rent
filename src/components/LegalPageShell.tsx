import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";

export function LegalPageShell({
  label,
  title,
  subtitle,
  children,
}: {
  label: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[#050505] text-white">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-14 sm:px-6">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#A0A0A0] hover:text-[#39FF14]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>

        <span className="block text-[11px] font-bold uppercase tracking-[0.3em] text-[#39FF14]">
          {label}
        </span>
        <h1 className="mt-2 font-display text-3xl font-extrabold uppercase tracking-wider text-white sm:text-4xl">
          {title}
        </h1>
        <p className="mt-2 text-sm text-[#A0A0A0]">{subtitle}</p>

        <div className="mt-10 space-y-6">{children}</div>
      </main>
      <Footer />
    </div>
  );
}
