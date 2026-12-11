"use client";

import React from "react";
import {
  Bell,
  CalendarClock,
  Car,
  ClipboardList,
  LayoutDashboard,
  Settings,
  Users,
} from "lucide-react";
import { PortalShell, type PortalNavItem } from "@/components/PortalShell";

const ADMIN_NAV: PortalNavItem[] = [
  {
    href: "/admin/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    exact: true,
  },
  { href: "/admin/cars", label: "Vehicles", icon: Car },
  { href: "/admin/bookings", label: "Bookings", icon: ClipboardList },
  { href: "/admin/rentals", label: "Rentals", icon: CalendarClock },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/notifications", label: "Notifications", icon: Bell },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminShell({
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
      role="ADMIN"
      portalLabel="Admin Panel"
      navItems={ADMIN_NAV}
      title={title}
      description={description}
      actions={actions}
    >
      {children}
    </PortalShell>
  );
}
