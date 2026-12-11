"use client";

import { CustomerShell } from "@/components/CustomerShell";
import { NotificationsFeed } from "@/components/NotificationsFeed";

export default function CustomerNotificationsPage() {
  return (
    <CustomerShell
      title="Notifications"
      description="Updates on your booking approvals, rejections, and rental status."
    >
      <NotificationsFeed baseBookingHref="/dashboard/bookings" />
    </CustomerShell>
  );
}
