import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarCheck, KeyRound, ShieldCheck, Wallet } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";

const HIGHLIGHTS = [
  {
    icon: KeyRound,
    title: "Freedom to Drive",
    text: "Every vehicle in the Turboselfdrive fleet is built around self-drive independence — no chauffeur dependency, just your schedule.",
  },
  {
    icon: ShieldCheck,
    title: "Verified Handover & Return",
    text: "Our Balasore hub inspects every vehicle before handover and logs return condition and deadlines transparently.",
  },
  {
    icon: CalendarCheck,
    title: "Conflict-Free Scheduling",
    text: "Each booking request is verified against live fleet allocations so approved reservations are never double-booked.",
  },
  {
    icon: Wallet,
    title: "Clear Pricing",
    text: "Daily rental rates, security deposits, and late-return terms are visible before pickup.",
  },
];

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#050505] text-white">
      <Navbar />

      <main className="flex-1">
        <section className="border-b border-zinc-900 bg-[#050505] py-16 sm:py-24">
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <span className="text-[11px] font-bold uppercase tracking-[0.3em] text-[#39FF14]">
                OUR STORY · BALASORE, ODISHA
              </span>
              <h1 className="mt-3 font-display text-4xl font-black uppercase tracking-wider text-white sm:text-5xl">
                BUILT FOR THE LOVE OF DRIVING.
              </h1>
              <p className="mt-5 text-sm leading-relaxed text-zinc-300 sm:text-base">
                Turboselfdrive is a self-drive car rental service based in
                Balasore, Odisha, created for people who value freedom,
                flexibility, and the experience of being behind the wheel.
              </p>
              <p className="mt-4 text-sm leading-relaxed text-[#A0A0A0]">
                Whether it&apos;s a city ride, a weekend getaway, or a longer
                journey, choose your car and make every drive yours.
              </p>

              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  href="/cars"
                  className="inline-flex items-center gap-2 rounded-md bg-[#39FF14] px-6 py-3 text-xs font-extrabold uppercase tracking-[0.18em] text-black transition hover:bg-[#57ff38]"
                >
                  Browse
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 rounded-md border border-zinc-700 bg-[#111111] px-6 py-3 text-xs font-bold uppercase tracking-[0.18em] text-white transition hover:border-[#39FF14] hover:text-[#39FF14]"
                >
                  Contact Us
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative overflow-hidden rounded-lg border border-zinc-800 bg-[#111111]">
                <div className="pointer-events-none absolute left-0 top-0 z-10 h-20 w-1 bg-[#39FF14]" />
                <div className="pointer-events-none absolute bottom-0 right-0 z-10 h-1 w-28 bg-[#39FF14]" />
                <div className="relative aspect-[16/10] w-full">
                  <Image
                    src="/images/turbo-about-car.jpg"
                    alt="Turboselfdrive studio sports vehicle"
                    fill
                    sizes="(max-width: 1024px) 100vw, 640px"
                    className="object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-[#111111] py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <span className="text-[11px] font-bold uppercase tracking-[0.3em] text-[#39FF14]">
              THE Turboselfdrive STANDARD
            </span>
            <h2 className="mt-2 font-display text-2xl font-extrabold uppercase tracking-wider text-white sm:text-3xl">
              WHY DRIVERS CHOOSE Turboselfdrive
            </h2>

            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-lg border border-zinc-800 bg-[#050505] p-6"
                  >
                    <Icon className="h-6 w-6 text-[#39FF14]" />
                    <h3 className="mt-4 font-display text-sm font-bold uppercase tracking-wider text-white">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#A0A0A0]">
                      {item.text}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
