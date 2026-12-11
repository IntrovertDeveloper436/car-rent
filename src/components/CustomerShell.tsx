"use client";

import React from "react";
import { Bell, Car, ClipboardList, LayoutDashboard, User } from "lucide-react";
import { PortalShell, type PortalNavItem } from "@/components/PortalShell";

const CUSTOMER_NAV: PortalNavItem[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/bookings", label: "My Bookings", icon: ClipboardList },
  { href: "/dashboard/profile", label: "My Profile", icon: User },
  { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
  { href: "/cars", label: "Browse", icon: Car, exact: true },
];

export function CustomerShell({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <PortalShell
      role="CUSTOMER"
      portalLabel="Customer Portal"
      navItems={CUSTOMER_NAV}
      title={title}
      description={description}
      actions={actions}
    >
      {children}
    </PortalShell>
  );
}
