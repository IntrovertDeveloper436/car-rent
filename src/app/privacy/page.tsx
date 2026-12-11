import { LegalPageShell } from "@/components/LegalPageShell";

export default function PrivacyPage() {
  return (
    <LegalPageShell
      label="Turboselfdrive LEGAL"
      title="Privacy Policy"
      subtitle="How Turboselfdrive collects, verifies, and stores customer authentication and booking data."
    >
      <section className="rounded-lg border border-zinc-800 bg-[#111111] p-6">
        <h2 className="font-display text-base font-bold uppercase tracking-wide text-[#39FF14]">
          1. Account &amp; Identity Data
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-300">
          Customer authentication is handled via Firebase Authentication.
          Passwords are never stored in plain text in MongoDB. Your profile,
          address, and booking history are linked to your unique account ID.
        </p>
      </section>

      <section className="rounded-lg border border-zinc-800 bg-[#111111] p-6">
        <h2 className="font-display text-base font-bold uppercase tracking-wide text-[#39FF14]">
          2. Driving Licence &amp; Document Storage
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-300">
          Uploaded driving licence images are stored securely using ImageKit and
          referenced solely for customer verification by authorized
          Turboselfdrive administrators.
        </p>
      </section>

      <section className="rounded-lg border border-zinc-800 bg-[#111111] p-6">
        <h2 className="font-display text-base font-bold uppercase tracking-wide text-[#39FF14]">
          3. Data Access &amp; Protection
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-300">
          Customers can view and update their own profile and bookings;
          administrative access is protected by role-based server authorization.
        </p>
      </section>
    </LegalPageShell>
  );
}
