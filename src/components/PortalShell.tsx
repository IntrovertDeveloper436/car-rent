"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import type { UserRole } from "@/types/models";

export interface PortalNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

interface PortalShellProps {
  role: UserRole;
  portalLabel: string;
  navItems: PortalNavItem[];
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function PortalShell({
  role,
  portalLabel,
  navItems,
  title,
  description,
  actions,
  children,
}: PortalShellProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isActive = (item: PortalNavItem) =>
    pathname === item.href ||
    (!item.exact && pathname.startsWith(`${item.href}/`));

  const activeItem = navItems.find(isActive) || navItems[0];
  const ActiveIcon = activeItem?.icon;

  return (
    <div className="flex min-h-screen flex-col bg-[#050505] text-white">
      <Navbar />
      <ProtectedRoute requiredRole={role}>
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-5 px-4 py-5 sm:px-6 lg:flex-row lg:gap-7 lg:py-8">
          {/* Mobile & Tablet Hamburger Navigation Drawer */}
          <div className="lg:hidden">
            <div className="flex items-center justify-between rounded-lg border border-zinc-800 bg-[#111111] px-4 py-3">
              <div className="flex items-center gap-2.5">
                {ActiveIcon && (
                  <ActiveIcon className="h-4 w-4 text-[#39FF14]" />
                )}
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#39FF14]">
                    {portalLabel}
                  </p>
                  <p className="text-sm font-semibold text-white">
                    {activeItem?.label}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setDrawerOpen((prev) => !prev)}
                aria-expanded={drawerOpen}
                aria-label="Toggle section menu"
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-[#050505] px-3 py-2 text-xs font-bold uppercase tracking-wider text-zinc-200 transition hover:border-[#39FF14] hover:text-[#39FF14]"
              >
                {drawerOpen ? (
                  <>
                    <X className="h-4 w-4" />
                    Close
                  </>
                ) : (
                  <>
                    <Menu className="h-4 w-4 text-[#39FF14]" />
                    Menu
                    <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
                  </>
                )}
              </button>
            </div>

            <div
              className={`overflow-hidden transition-all duration-300 ${
                drawerOpen ? "mt-2 max-h-[480px] opacity-100" : "max-h-0 opacity-0"
              }`}
            >
              <nav
                aria-label={`${portalLabel} navigation`}
                className="flex flex-col gap-1 rounded-lg border border-zinc-800 bg-[#111111] p-2"
              >
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setDrawerOpen(false)}
                      className={`inline-flex items-center gap-3 rounded-md px-3.5 py-2.5 text-sm font-semibold transition ${
                        active
                          ? "bg-[#39FF14] text-black"
                          : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>
          </div>

          {/* Desktop Sidebar */}
          <aside className="hidden w-60 shrink-0 lg:block">
            <div className="sticky top-24 rounded-lg border border-zinc-800 bg-[#111111] p-3">
              <p className="mb-3 px-3 pt-1 text-[10px] font-bold uppercase tracking-[0.25em] text-[#39FF14]">
                {portalLabel}
              </p>
              <nav
                aria-label={`${portalLabel} sidebar`}
                className="flex flex-col gap-1"
              >
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`inline-flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium transition ${
                        active
                          ? "bg-[#39FF14] font-bold text-black shadow-[0_0_16px_rgba(57,255,20,0.22)]"
                          : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>
          </aside>

          {/* Main Content */}
          <main className="min-w-0 flex-1 space-y-6">
            <div className="flex flex-col justify-between gap-4 border-b border-zinc-900 pb-5 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <h1 className="font-display text-xl font-bold uppercase tracking-wider text-white sm:text-2xl">
                  {title}
                </h1>
                {description && (
                  <p className="mt-1 text-xs text-[#A0A0A0] sm:text-sm">
                    {description}
                  </p>
                )}
              </div>
              {actions && <div className="shrink-0">{actions}</div>}
            </div>

            {children}
          </main>
        </div>
      </ProtectedRoute>
    </div>
  );
}
