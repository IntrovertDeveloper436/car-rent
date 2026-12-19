"use client";

import { CheckCircle2, FileSignature, ShieldAlert } from "lucide-react";
import { TURBO_CONTACT_EMAIL } from "@/lib/brand-constants";
import {
  AGREEMENT_CLAUSES,
  AGREEMENT_HEADER,
  AGREEMENT_PENALTY_STATEMENTS,
} from "@/lib/rental-fines";

export interface AgreementDisplayData {
  date: string;
  customerName: string;
  fatherName: string;
  addressAsPerDl: string;
  dlNumber: string;
  aadhaarNumber: string;
  contactNumber: string;
  vehicleName: string;
  fromDateTime: string;
  toDateTime: string;
  registrationNumber: string;
  pickupLocation: string;
}

interface RentalAgreementCardProps {
  data: AgreementDisplayData;
  accepted?: boolean;
  onAcceptedChange?: (checked: boolean) => void;
  readOnly?: boolean;
  acceptedAt?: string;
}

function BlankValue({
  value,
  placeholder,
}: {
  value?: string;
  placeholder: string;
}) {
  const clean = value?.trim();
  return (
    <span
      className={`inline-block border-b border-dashed px-1.5 font-semibold ${
        clean
          ? "border-[#39FF14]/70 text-[#39FF14]"
          : "border-zinc-600 text-zinc-500 italic"
      }`}
    >
      {clean || placeholder}
    </span>
  );
}

export function RentalAgreementCard({
  data,
  accepted = false,
  onAcceptedChange,
  readOnly = false,
  acceptedAt,
}: RentalAgreementCardProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-zinc-800 bg-[#0d0d0d] text-xs leading-relaxed text-zinc-200">
      {/* Form Header Strip */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-800 bg-[#111111] px-5 py-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.25em] text-[#39FF14]">
            <FileSignature className="h-3.5 w-3.5" />
            Official Self-Drive Hire Agreement
          </span>
          <div className="mt-2 text-xs text-zinc-300">
            <p className="font-semibold text-white">
              {AGREEMENT_HEADER.recipientTitle}
            </p>
            <p className="font-display text-sm font-bold text-[#39FF14]">
              {AGREEMENT_HEADER.agencyName}
            </p>
            <p className="text-[#A0A0A0]">{AGREEMENT_HEADER.agencyAddress}</p>
            <p className="text-[#A0A0A0]">Email: {TURBO_CONTACT_EMAIL}</p>
          </div>
        </div>

        <div className="rounded-md border border-zinc-800 bg-[#050505] px-3 py-2 text-right">
          <p className="text-[10px] uppercase tracking-wider text-[#A0A0A0]">
            Date
          </p>
          <p className="font-mono text-xs font-bold text-white">
            {data.date || "— / — / —"}
          </p>
        </div>
      </div>

      {/* Autofilled Blanks Body */}
      <div className="space-y-4 p-5 sm:p-6">
        <div className="space-y-2.5 rounded-md border border-zinc-800 bg-[#050505] p-4 text-xs leading-7 text-zinc-200">
          <p>
            I <BlankValue value={data.customerName} placeholder="Customer Full Name" />
            , S/o <BlankValue value={data.fatherName} placeholder="Father / Guardian Name" />
          </p>
          <p>
            Address (As Per DL){" "}
            <BlankValue
              value={data.addressAsPerDl}
              placeholder="Street, City, State - PIN Code"
            />
          </p>
          <p className="flex flex-wrap gap-x-6 gap-y-1">
            <span>
              DL No.{" "}
              <BlankValue value={data.dlNumber} placeholder="Driving Licence No." />
            </span>
            <span>
              AADHAR No.{" "}
              <BlankValue value={data.aadhaarNumber} placeholder="12-Digit Aadhaar No." />
            </span>
          </p>
          <p>
            Contact No.{" "}
            <BlankValue value={data.contactNumber} placeholder="+91 XXXXX XXXXX" />
          </p>
          <p>
            I am taking a vehicle (vehicle name){" "}
            <BlankValue value={data.vehicleName} placeholder="Vehicle Name & Model" />
          </p>
          <p className="flex flex-wrap gap-x-4 gap-y-1">
            <span>
              from (Date/Time){" "}
              <BlankValue value={data.fromDateTime} placeholder="Pickup Date & Time" />
            </span>
            <span>
              to (Date/Time){" "}
              <BlankValue value={data.toDateTime} placeholder="Return Date & Time" />
            </span>
          </p>
          <p className="flex flex-wrap gap-x-4 gap-y-1">
            <span>
              bearing registration No{" "}
              <BlankValue
                value={data.registrationNumber}
                placeholder="Registration Number"
              />
            </span>
            <span>
              for Location{" "}
              <BlankValue value={data.pickupLocation} placeholder="Location" />
            </span>
          </p>
        </div>

        {/* Terms Clauses */}
        <div className="space-y-2.5 text-xs leading-relaxed text-zinc-300">
          {AGREEMENT_CLAUSES.map((clause, index) => (
            <p key={index}>{clause}</p>
          ))}
        </div>

        {/* Fines & Delay Charges */}
        <div className="rounded-md border border-amber-500/35 bg-amber-950/20 p-4">
          <div className="mb-2 flex items-center gap-2 font-display text-[11px] font-bold uppercase tracking-wider text-amber-300">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            Mandatory Fines, Speed Limit &amp; Late Return Charges
          </div>
          <ul className="space-y-1.5 text-xs text-amber-100/90">
            {AGREEMENT_PENALTY_STATEMENTS.map((stmt, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-400" />
                <span>{stmt}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Signatures / Acceptance */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-t border-zinc-800 pt-4 text-[11px] text-[#A0A0A0]">
          <div>
            <p className="font-mono text-xs font-semibold text-white">
              {accepted && data.customerName
                ? `${data.customerName} (${data.date})`
                : "Pending Customer Consent"}
            </p>
            <p className="mt-0.5 font-semibold text-zinc-400">
              Customer Full Signature with Date
            </p>
          </div>
          <div className="text-right">
            <p className="font-display text-xs font-semibold text-[#39FF14]">
              Turbo Drive Yourself
            </p>
            <p className="mt-0.5 font-semibold text-zinc-400">
              Authorized Signatory (For Office Use)
            </p>
          </div>
        </div>

        {readOnly ? (
          accepted && (
            <div className="flex items-center gap-2 rounded-md border border-[#39FF14]/40 bg-[#39FF14]/10 p-3 text-xs font-medium text-[#39FF14]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                Customer digitally agreed to all terms and penalty fines
                {acceptedAt
                  ? ` on ${new Date(acceptedAt).toLocaleString("en-IN")}`
                  : ""}
                .
              </span>
            </div>
          )
        ) : (
          <label className="flex cursor-pointer items-start gap-3 rounded-md border border-[#39FF14]/40 bg-[#111111] p-3.5 transition hover:border-[#39FF14]">
            <input
              type="checkbox"
              required
              checked={accepted}
              onChange={(e) => onAcceptedChange?.(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-zinc-700 bg-[#050505] accent-[#39FF14]"
            />
            <span className="text-xs leading-relaxed text-white">
              <strong>I agree:</strong> I have read all details above, verify
              that my autofilled details (Name, S/o, Address, DL No., Aadhaar
              No., Contact No., Vehicle &amp; Schedule) are accurate, and agree
              to all liability clauses,{" "}
              <span className="text-[#39FF14]">
                1st/2nd/3rd hour late delay charges (₹400 / ₹300 / ₹200)
              </span>
              , same-day cancellation payment, and traffic/misuse fines.
            </span>
          </label>
        )}
      </div>
    </div>
  );
}
