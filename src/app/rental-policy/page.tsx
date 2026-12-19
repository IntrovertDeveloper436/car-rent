import { LegalPageShell } from "@/components/LegalPageShell";
import { TURBO_CONTACT_EMAIL } from "@/lib/brand-constants";
import {
  AGREEMENT_CLAUSES,
  AGREEMENT_PENALTY_STATEMENTS,
} from "@/lib/rental-fines";

export default function RentalPolicyPage() {
  return (
    <LegalPageShell
      label="Turboselfdrive LEGAL"
      title="Rental Policy"
      subtitle="12-hour & daily packages, hire agreement terms, tiered late delay charges, and violation fines."
    >
      <section className="rounded-lg border border-zinc-800 bg-[#111111] p-6">
        <h2 className="font-display text-base font-bold uppercase tracking-wide text-[#39FF14]">
          1. Rental Plans &amp; Mandatory KYC
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-300">
          Customers may book vehicles on either a <strong>12-Hour Package</strong>{" "}
          or a <strong>24-Hour / Daily Plan</strong>. Original Aadhaar Card and
          Driving Licence numbers with PDF or Image proofs are compulsory at the
          time of booking and verified again at physical handover at Near Station
          Square / Station Road, Balasore, Odisha 756001.
        </p>
      </section>

      <section className="rounded-lg border border-zinc-800 bg-[#111111] p-6">
        <h2 className="font-display text-base font-bold uppercase tracking-wide text-[#39FF14]">
          2. Turbo Drive Yourself Hire Agreement Clauses
        </h2>
        <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-zinc-300">
          {AGREEMENT_CLAUSES.map((clause, idx) => (
            <li key={idx}>• {clause}</li>
          ))}
        </ul>
      </section>

      <section className="rounded-lg border border-zinc-800 bg-[#111111] p-6">
        <h2 className="font-display text-base font-bold uppercase tracking-wide text-[#39FF14]">
          3. Late Return Delay Charges, Cancellations &amp; Fines
        </h2>
        <ul className="mt-3 space-y-2 text-sm leading-relaxed text-zinc-300">
          {AGREEMENT_PENALTY_STATEMENTS.map((stmt, idx) => (
            <li key={idx}>• {stmt}</li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-[#A0A0A0]">
          Rental support email:{" "}
          <a
            href={`mailto:${TURBO_CONTACT_EMAIL}`}
            className="font-semibold text-[#39FF14] hover:underline"
          >
            {TURBO_CONTACT_EMAIL}
          </a>
        </p>
      </section>
    </LegalPageShell>
  );
}
