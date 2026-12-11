"use client";

import { AdminShell } from "@/components/AdminShell";
import { NotificationsFeed } from "@/components/NotificationsFeed";

export default function AdminNotificationsPage() {
  return (
    <AdminShell
      title="Admin Notifications"
      description="New customer booking requests and cancellation alerts."
    >
      <NotificationsFeed baseBookingHref="/admin/bookings" />
    </AdminShell>
  );
}
