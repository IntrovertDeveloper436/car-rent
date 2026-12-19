import { LegalPageShell } from "@/components/LegalPageShell";
import { TURBO_CONTACT_EMAIL } from "@/lib/brand-constants";

export default function TermsPage() {
  return (
    <LegalPageShell
      label="Turboselfdrive LEGAL"
      title="Terms & Conditions"
      subtitle="General terms governing the use of the Turboselfdrive self-drive car rental platform."
    >
      <section className="rounded-lg border border-zinc-800 bg-[#111111] p-6">
        <h2 className="font-display text-base font-bold uppercase tracking-wide text-[#39FF14]">
          1. Eligibility &amp; Driver Requirements
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-300">
          Customers must hold a valid driving licence and provide accurate
          contact and address details during registration and booking. Vehicles
          may only be operated by the verified renter listed on the booking.
        </p>
      </section>

      <section className="rounded-lg border border-zinc-800 bg-[#111111] p-6">
        <h2 className="font-display text-base font-bold uppercase tracking-wide text-[#39FF14]">
          2. Booking Requests &amp; Confirmation
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-300">
          Submitting a booking request places the reservation in PENDING state.
          A booking is confirmed only after an administrator verifies vehicle
          availability and sets the official pickup and return schedule.
        </p>
      </section>

      <section className="rounded-lg border border-zinc-800 bg-[#111111] p-6">
        <h2 className="font-display text-base font-bold uppercase tracking-wide text-[#39FF14]">
          3. Vehicle Care &amp; Compliance
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-300">
          Renters are responsible for adhering to traffic laws and returning the
          vehicle in the same operational condition recorded during handover.
          For support or disputes, contact{" "}
          <a
            href={`mailto:${TURBO_CONTACT_EMAIL}`}
            className="font-semibold text-[#39FF14] hover:underline"
          >
            {TURBO_CONTACT_EMAIL}
          </a>
          .
        </p>
      </section>
    </LegalPageShell>
  );
}
