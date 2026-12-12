"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  User as UserIcon,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { InstagramIcon } from "@/components/InstagramIcon";
import { TURBO_INSTAGRAM_URL } from "@/lib/brand-constants";
import { useAuth } from "@/context/AuthContext";

const CENTER_LINKS = [
  { href: "/", label: "Home" },
  { href: "/cars", label: "Browse" },
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

export function Navbar() {
  const { user, profile, signOut } = useAuth();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const isHome = pathname === "/";
  const isLoggedIn = Boolean(user || profile);
  const isAdmin = profile?.role === "ADMIN";

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const headerSurface =
    isHome && !scrolled && !mobileOpen
      ? "border-transparent bg-gradient-to-b from-[#050505]/85 to-transparent"
      : "border-zinc-800/80 bg-[#050505]/95 backdrop-blur-md";

  return (
    <header
      className={`${
        isHome ? "fixed inset-x-0 top-0" : "sticky top-0"
      } z-40 border-b transition-all duration-300 ${headerSurface}`}
    >
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Left: Turboselfdrive Logo */}
        <BrandLogo href="/" size="md" priority />

        {/* Center: Smooth Scroll Navigation */}
        <nav className="hidden items-center gap-6 lg:flex">
          {CENTER_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="relative py-1 text-xs font-semibold uppercase tracking-[0.16em] text-zinc-300 transition hover:text-[#39FF14] after:absolute after:inset-x-0 after:bottom-0 after:h-[1.5px] after:scale-x-0 after:bg-[#39FF14] after:transition-transform after:duration-200 hover:after:scale-x-100"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right: Auth & Book a Car */}
        <div className="flex items-center gap-2">
          <a
            href={TURBO_INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Follow Turboselfdrive on Instagram"
            title="Follow @turbodrivebls on Instagram"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-zinc-800 bg-[#111111] text-zinc-300 transition hover:border-[#39FF14]/60 hover:text-[#39FF14]"
          >
            <InstagramIcon className="h-4 w-4" />
          </a>
          {isLoggedIn ? (
            <>
              <Link
                href={isAdmin ? "/admin/dashboard" : "/dashboard"}
                className="hidden items-center gap-1.5 rounded-md border border-zinc-800 bg-[#111111] px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-200 transition hover:border-[#39FF14]/50 hover:text-[#39FF14] sm:inline-flex"
              >
                {isAdmin ? (
                  <ShieldCheck className="h-3.5 w-3.5 text-[#39FF14]" />
                ) : (
                  <LayoutDashboard className="h-3.5 w-3.5 text-[#39FF14]" />
                )}
                {isAdmin ? "Admin Panel" : "Dashboard"}
              </Link>

              <Link
                href={
                  isAdmin ? "/admin/notifications" : "/dashboard/notifications"
                }
                aria-label="Notifications"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-zinc-800 bg-[#111111] text-zinc-300 transition hover:border-[#39FF14]/50 hover:text-[#39FF14]"
              >
                <Bell className="h-4 w-4" />
              </Link>

              <Link
                href={isAdmin ? "/admin/dashboard" : "/dashboard/profile"}
                className="hidden items-center gap-2 rounded-md border border-zinc-800 bg-[#111111] px-2.5 py-1.5 transition hover:border-[#39FF14]/50 sm:flex"
              >
                {profile?.profileImage?.url || user?.photoURL ? (
                  <Image
                    src={profile?.profileImage?.url || user?.photoURL || ""}
                    alt={profile?.name || user?.displayName || "User avatar"}
                    width={24}
                    height={24}
                    className="h-6 w-6 rounded-full object-cover"
                  />
                ) : (
                  <UserIcon className="h-4 w-4 text-[#39FF14]" />
                )}
                <span className="max-w-[120px] truncate text-xs font-medium text-white">
                  {profile?.name || user?.displayName || profile?.email}
                </span>
              </Link>

              <button
                type="button"
                onClick={signOut}
                className="hidden items-center gap-1.5 rounded-md border border-zinc-800 bg-[#111111] px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-rose-500/40 hover:text-rose-300 sm:inline-flex"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-[#111111]/90 px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-200 transition hover:border-[#39FF14]/60 hover:text-[#39FF14]"
              >
                <LogIn className="h-3.5 w-3.5" />
                Login
              </Link>
              <Link
                href="/cars"
                className="hidden rounded-md bg-[#39FF14] px-4 py-2 text-xs font-bold uppercase tracking-wider text-black shadow-[0_0_20px_rgba(57,255,20,0.3)] transition hover:bg-[#57ff38] sm:inline-flex"
              >
                Book a Car
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-zinc-800 bg-[#111111] text-zinc-200 lg:hidden"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <div
        className={`overflow-hidden border-t border-zinc-800/80 bg-[#050505] transition-all duration-300 lg:hidden ${
          mobileOpen ? "max-h-96 opacity-100" : "max-h-0 border-t-0 opacity-0"
        }`}
      >
        <div className="flex flex-col gap-1 px-4 py-4">
          {CENTER_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2 text-xs font-semibold uppercase tracking-widest text-zinc-300 transition hover:bg-[#111111] hover:text-[#39FF14]"
            >
              {item.label}
            </Link>
          ))}
          <a
            href={TURBO_INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setMobileOpen(false)}
            className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold uppercase tracking-widest text-[#39FF14] transition hover:bg-[#111111]"
          >
            <InstagramIcon className="h-3.5 w-3.5" />
            Instagram @turbodrivebls
          </a>
          {isLoggedIn ? (
            <div className="mt-2 flex flex-col gap-2 border-t border-zinc-800 pt-3">
              <Link
                href={isAdmin ? "/admin/dashboard" : "/dashboard"}
                onClick={() => setMobileOpen(false)}
                className="rounded-md bg-[#39FF14] px-3 py-2.5 text-center text-xs font-bold uppercase tracking-wider text-black"
              >
                {isAdmin ? "Admin Panel" : "My Dashboard"}
              </Link>
              {!isAdmin && (
                <Link
                  href="/dashboard/profile"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md border border-zinc-700 bg-[#111111] px-3 py-2.5 text-center text-xs font-semibold uppercase tracking-wider text-white"
                >
                  My Profile
                </Link>
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  void signOut();
                }}
                className="rounded-md border border-rose-500/40 bg-rose-950/30 px-3 py-2.5 text-center text-xs font-semibold uppercase tracking-wider text-rose-300"
              >
                Sign out
              </button>
            </div>
          ) : (
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="rounded-md border border-zinc-700 bg-[#111111] px-3 py-2.5 text-center text-xs font-semibold uppercase tracking-wider text-white"
              >
                Login
              </Link>
              <Link
                href="/cars"
                onClick={() => setMobileOpen(false)}
                className="rounded-md bg-[#39FF14] px-3 py-2.5 text-center text-xs font-bold uppercase tracking-wider text-black"
              >
                Book a Car
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
