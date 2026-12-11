import { LegalPageShell } from "@/components/LegalPageShell";

export default function RentalPolicyPage() {
  return (
    <LegalPageShell
      label="Turboselfdrive LEGAL"
      title="Rental Policy"
      subtitle="Pickup, handover, extension, late return, and cancellation rules."
    >
      <section className="rounded-lg border border-zinc-800 bg-[#111111] p-6">
        <h2 className="font-display text-base font-bold uppercase tracking-wide text-[#39FF14]">
          1. Pickup &amp; Vehicle Handover
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-300">
          Present your original driving licence at our Balasore hub (Station
          Road, near Draupadi Hotel, Railway Colony, Balasore, Odisha 756001).
          The rental becomes ACTIVE only once physical handover is recorded.
        </p>
      </section>

      <section className="rounded-lg border border-zinc-800 bg-[#111111] p-6">
        <h2 className="font-display text-base font-bold uppercase tracking-wide text-[#39FF14]">
          2. Return Deadlines &amp; Late Charges
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-300">
          Vehicles must be returned on or before the admin-approved return
          deadline. Returns after the deadline are flagged as overdue and
          incur per-hour late return charges as listed on the vehicle page.
        </p>
      </section>

      <section className="rounded-lg border border-zinc-800 bg-[#111111] p-6">
        <h2 className="font-display text-base font-bold uppercase tracking-wide text-[#39FF14]">
          3. Cancellations &amp; Security Deposit
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-300">
          Customers may cancel PENDING or approved pre-pickup bookings from the
          dashboard. Active rentals cannot be cancelled online and must be
          completed through a return inspection.
        </p>
      </section>
    </LegalPageShell>
  );
}
