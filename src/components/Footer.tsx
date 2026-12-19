import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { InstagramIcon } from "@/components/InstagramIcon";
import {
  TURBO_CONTACT_EMAIL,
  TURBO_INSTAGRAM_URL,
} from "@/lib/brand-constants";

export function Footer() {
  return (
    <footer className="border-t border-zinc-800/80 bg-[#050505] py-12 text-xs text-[#A0A0A0]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="space-y-3 md:col-span-5">
            <BrandLogo href="/" size="lg" />
            <p className="text-xs text-[#A0A0A0]">
              Premium Self-Drive Car Rentals | Balasore, Odisha.
            </p>
            <p className="text-xs text-zinc-400">
              <a
                href="tel:+918249363248"
                className="font-semibold text-white hover:text-[#39FF14]"
              >
                +91 82493 63248
              </a>{" "}
              ·{" "}
              <a
                href={`mailto:${TURBO_CONTACT_EMAIL}`}
                className="font-semibold text-white hover:text-[#39FF14]"
              >
                {TURBO_CONTACT_EMAIL}
              </a>
            </p>
            <p className="text-xs text-[#A0A0A0]">Balasore, Odisha, India.</p>
            <div className="pt-1">
              <a
                href={TURBO_INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md border border-[#39FF14]/40 bg-[#111111] px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-[#39FF14] transition hover:bg-[#39FF14] hover:text-black"
              >
                <InstagramIcon className="h-4 w-4" />
                Follow @turbodrivebls
              </a>
            </div>
          </div>

          <div className="md:col-span-4">
            <h3 className="font-display text-[11px] font-bold uppercase tracking-[0.2em] text-white">
              Navigation
            </h3>
            <ul className="mt-3 grid grid-cols-2 gap-2.5">
              <li>
                <Link href="/" className="hover:text-[#39FF14]">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/cars" className="hover:text-[#39FF14]">
                  Browse
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="hover:text-[#39FF14]">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[#39FF14]">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#39FF14]">
                  Contact
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-[#39FF14]">
                  Login
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="font-display text-[11px] font-bold uppercase tracking-[0.2em] text-white">
              Legal
            </h3>
            <ul className="mt-3 space-y-2.5">
              <li>
                <Link href="/terms" className="hover:text-[#39FF14]">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-[#39FF14]">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/rental-policy" className="hover:text-[#39FF14]">
                  Rental Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-900 pt-6 text-[11px] text-zinc-500">
          <p>© 2026 Turboselfdrive. All Rights Reserved.</p>
          <p>Balasore, Odisha, India.</p>
        </div>
      </div>
    </footer>
  );
}
