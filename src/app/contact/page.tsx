import {
  Compass,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { TURBO_CONTACT_EMAIL } from "@/lib/brand-constants";

const MAPS_QUERY = encodeURIComponent(
  "Station Road, near Draupadi Hotel, Railway Colony, Balasore, Odisha 756001"
);

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#050505] text-white">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <span className="text-[11px] font-bold uppercase tracking-[0.3em] text-[#39FF14]">
            FIND US
          </span>
          <h1 className="mt-2 font-display text-3xl font-black uppercase tracking-wider text-white sm:text-5xl">
            LET&apos;S GET YOU MOVING.
          </h1>
          <p className="mt-3 text-sm text-[#A0A0A0]">
            Reach out to our Balasore self-drive desk for vehicle availability,
            pickup directions, or active rental assistance.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <section className="flex flex-col justify-between rounded-lg border border-zinc-800 bg-[#111111] p-7 lg:col-span-5">
            <div className="space-y-6">
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#39FF14]/40 bg-[#39FF14]/10 text-[#39FF14]">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#A0A0A0]">
                    Hub Address
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-white">
                    Station Road, near Draupadi Hotel, near the Railway Colony,
                    Balasore, Odisha 756001.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#39FF14]/40 bg-[#39FF14]/10 text-[#39FF14]">
                  <Phone className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#A0A0A0]">
                    Phone / WhatsApp
                  </p>
                  <a
                    href="tel:+918249363248"
                    className="mt-1.5 inline-block font-display text-lg font-bold tracking-wider text-white transition hover:text-[#39FF14]"
                  >
                    +91 82493 63248
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#39FF14]/40 bg-[#39FF14]/10 text-[#39FF14]">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#A0A0A0]">
                    Email Support
                  </p>
                  <a
                    href={`mailto:${TURBO_CONTACT_EMAIL}`}
                    className="mt-1.5 inline-block break-all text-sm font-semibold text-white transition hover:text-[#39FF14]"
                  >
                    {TURBO_CONTACT_EMAIL}
                  </a>
                </div>
              </div>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <a
                href="tel:+918249363248"
                className="inline-flex items-center justify-center gap-2 rounded-md bg-[#39FF14] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-black transition hover:bg-[#57ff38]"
              >
                <Phone className="h-3.5 w-3.5" />
                Call Now
              </a>
              <a
                href="https://wa.me/918249363248"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-md border border-zinc-700 bg-[#050505] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:border-[#39FF14] hover:text-[#39FF14]"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
              <a
                href={`mailto:${TURBO_CONTACT_EMAIL}`}
                className="inline-flex items-center justify-center gap-2 rounded-md border border-zinc-700 bg-[#050505] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:border-[#39FF14] hover:text-[#39FF14]"
              >
                <Mail className="h-3.5 w-3.5" />
                Email Us
              </a>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${MAPS_QUERY}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-md border border-zinc-700 bg-[#050505] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:border-[#39FF14] hover:text-[#39FF14]"
              >
                <Compass className="h-3.5 w-3.5" />
                Directions
              </a>
            </div>
          </section>

          <section className="lg:col-span-7">
            <div className="relative h-80 overflow-hidden rounded-lg border border-zinc-800 bg-[#111111] lg:h-full lg:min-h-[380px]">
              <iframe
                title="Turboselfdrive Balasore Location Map"
                src={`https://maps.google.com/maps?q=${MAPS_QUERY}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-full w-full border-0 grayscale contrast-125 invert-[0.9] hue-rotate-180"
              />
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${MAPS_QUERY}`}
                target="_blank"
                rel="noopener noreferrer"
                className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-md border border-[#39FF14]/50 bg-[#050505]/90 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#39FF14] backdrop-blur-xs transition hover:bg-[#39FF14] hover:text-black"
              >
                Get Directions
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
