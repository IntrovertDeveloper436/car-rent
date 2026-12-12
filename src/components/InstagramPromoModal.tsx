"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ExternalLink, X } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { InstagramIcon } from "@/components/InstagramIcon";
import { TURBO_INSTAGRAM_URL } from "@/lib/brand-constants";

const STORAGE_KEY = "turbo_instagram_popup_dismissed";

export function InstagramPromoModal() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isAdminRoute = pathname?.startsWith("/admin");

  useEffect(() => {
    if (isAdminRoute) return;

    let alreadySeen = false;
    try {
      alreadySeen = Boolean(window.sessionStorage.getItem(STORAGE_KEY));
    } catch {
      alreadySeen = false;
    }

    if (alreadySeen) return;

    const timer = window.setTimeout(() => {
      setOpen(true);
    }, 900);

    return () => window.clearTimeout(timer);
  }, [isAdminRoute]);

  const dismiss = () => {
    setOpen(false);
    try {
      window.sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Ignore storage failures in restricted contexts.
    }
  };

  if (!open || isAdminRoute) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="instagram-promo-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) dismiss();
      }}
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-[#39FF14]/40 bg-[#111111] p-6 text-center shadow-[0_0_50px_rgba(57,255,20,0.16)] sm:p-8">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-[#39FF14] to-transparent" />

        <button
          type="button"
          onClick={dismiss}
          aria-label="Close Instagram popup"
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-800 bg-[#050505] text-zinc-400 transition hover:border-[#39FF14] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-4 flex justify-center">
          <BrandLogo size="sm" />
        </div>

        <div className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full border border-[#39FF14]/35 bg-[#39FF14]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-[#39FF14]">
          <InstagramIcon className="h-3.5 w-3.5" />
          @turbodrivebls
        </div>

        <h2
          id="instagram-promo-title"
          className="font-display text-xl font-black uppercase tracking-wider text-white sm:text-2xl"
        >
          FOLLOW US ON INSTAGRAM
        </h2>

        <p className="mt-2.5 text-xs leading-relaxed text-[#A0A0A0] sm:text-sm">
          Stay updated on newly added vehicles, self-drive deals, customer
          deliveries, and road-trip reels from Balasore.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <a
            href={TURBO_INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={dismiss}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#39FF14] px-5 py-3 text-xs font-extrabold uppercase tracking-[0.16em] text-black shadow-[0_0_24px_rgba(57,255,20,0.3)] transition hover:bg-[#57ff38]"
          >
            <InstagramIcon className="h-4 w-4" />
            Follow @turbodrivebls
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          <button
            type="button"
            onClick={dismiss}
            className="w-full rounded-md border border-zinc-800 bg-[#050505] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-400 transition hover:border-zinc-600 hover:text-white"
          >
            Continue to Website
          </button>
        </div>
      </div>
    </div>
  );
}
