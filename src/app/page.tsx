"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  Car,
  Compass,
  ExternalLink,
  KeyRound,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { CarCard } from "@/components/CarCard";
import { Footer } from "@/components/Footer";
import { HeroStage } from "@/components/landing/HeroStage";
import { KineticMarquee } from "@/components/landing/KineticMarquee";
import { ParallaxStage } from "@/components/landing/ParallaxStage";
import { ProcessTimeline } from "@/components/landing/ProcessTimeline";
import { ScrollProgressHUD } from "@/components/landing/ScrollProgressHUD";
import { TiltCard } from "@/components/landing/TiltCard";
import { Navbar } from "@/components/Navbar";
import { Reveal } from "@/components/Reveal";
import { TURBO_CONTACT_EMAIL } from "@/lib/brand-constants";
import type { PublicCar } from "@/types/models";

const FLEET_FILTERS = [
  { key: "ALL", label: "All Cars" },
  { key: "HATCHBACK", label: "Hatchbacks" },
  { key: "SEDAN", label: "Sedans" },
  { key: "SUV", label: "SUVs" },
  { key: "MUV", label: "MUVs" },
  { key: "LUXURY", label: "Luxury" },
];

const EXPERIENCE_BLOCKS = [
  {
    num: "01",
    title: "FREEDOM TO DRIVE",
    description:
      "Enjoy the flexibility of driving yourself without depending on a chauffeur.",
    icon: KeyRound,
  },
  {
    num: "02",
    title: "YOUR CHOICE, YOUR RIDE",
    description:
      "Choose from different vehicles according to your travel requirements.",
    icon: Car,
  },
  {
    num: "03",
    title: "SIMPLE BOOKING",
    description:
      "Submit your rental request and receive confirmation after admin approval.",
    icon: CalendarCheck,
  },
  {
    num: "04",
    title: "TRANSPARENT PRICING",
    description:
      "Know your rental charges and approved rental duration before collecting your vehicle.",
    icon: Wallet,
  },
];

const MAPS_QUERY = encodeURIComponent(
  "Station Road, near Draupadi Hotel, Railway Colony, Balasore, Odisha 756001"
);

export default function HomePage() {
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [cars, setCars] = useState<PublicCar[]>([]);
  const [loadingCars, setLoadingCars] = useState(true);
  const [carsError, setCarsError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      availability: "AVAILABLE",
      limit: "6",
    });
    if (selectedCategory !== "ALL") {
      params.set("category", selectedCategory);
    }

    fetch(`/api/cars?${params.toString()}`)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok) {
          setCarsError(data.error || "Failed to load fleet.");
          setCars([]);
          return;
        }
        setCarsError(null);
        setCars(data.cars || []);
      })
      .catch(() => {
        if (active) {
          setCarsError("Unable to reach the vehicle catalog service.");
          setCars([]);
        }
      })
      .finally(() => {
        if (active) setLoadingCars(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCategory]);

  return (
    <div className="flex min-h-screen flex-col bg-[#050505] text-white">
      <ScrollProgressHUD />
      <Navbar />

      <main className="flex-1">
        {/* 3. INTERACTIVE 3D HERO STAGE */}
        <HeroStage />

        {/* KINETIC AUTOMOTIVE MARQUEE */}
        <KineticMarquee />

        {/* 4. OUR FLEET SECTION */}
        <section
          id="fleet"
          className="border-b border-zinc-900 bg-[#050505] py-20 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <Reveal>
              <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[0.3em] text-[#39FF14]">
                    THE COLLECTION
                  </span>
                  <h2 className="mt-2 font-display text-3xl font-extrabold uppercase tracking-wider text-white sm:text-4xl">
                    FIND YOUR DRIVE.
                  </h2>
                  <p className="mt-2 max-w-xl text-sm text-[#A0A0A0]">
                    Explore our collection and choose the perfect car for your
                    next journey.
                  </p>
                </div>

                <Link
                  href="/cars"
                  className="group inline-flex items-center gap-2 self-start rounded-md border border-zinc-700 bg-[#111111] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:border-[#39FF14] hover:text-[#39FF14] md:self-auto"
                >
                  View All Cars
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>

              {/* Category Filters */}
              <div className="mt-8 flex flex-wrap gap-2">
                {FLEET_FILTERS.map((cat) => (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => {
                      setLoadingCars(true);
                      setSelectedCategory(cat.key);
                    }}
                    className={`rounded-md px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                      selectedCategory === cat.key
                        ? "bg-[#39FF14] text-black shadow-[0_0_16px_rgba(57,255,20,0.3)]"
                        : "border border-zinc-800 bg-[#111111] text-[#A0A0A0] hover:border-zinc-600 hover:text-white"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </Reveal>

            <div className="mt-10">
              {carsError ? (
                <div className="rounded-lg border border-rose-500/40 bg-[#111111] p-6 text-center text-sm text-rose-300">
                  {carsError}
                </div>
              ) : loadingCars ? (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="h-96 animate-pulse rounded-lg border border-zinc-800 bg-[#111111]"
                    />
                  ))}
                </div>
              ) : cars.length === 0 ? (
                <div className="rounded-lg border border-dashed border-zinc-800 bg-[#111111] p-12 text-center">
                  <Car className="mx-auto h-10 w-10 text-[#39FF14]/70" />
                  <h3 className="mt-4 font-display text-base font-bold uppercase tracking-wider text-white">
                    No Eligible Vehicles Found
                  </h3>
                  <p className="mx-auto mt-2 max-w-md text-xs text-[#A0A0A0]">
                    No available cars match this category right now. Try another
                    category or browse the full fleet catalog.
                  </p>
                  <Link
                    href="/cars"
                    className="mt-5 inline-flex items-center gap-2 rounded-md bg-[#39FF14] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-[#57ff38]"
                  >
                    View All Cars
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {cars.map((car) => (
                    <CarCard key={car._id} car={car} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 5. WHY CHOOSE Turboselfdrive SECTION (3D Tilt Cards) */}
        <section
          id="why-turbo"
          className="border-b border-zinc-900 bg-[#111111] py-20 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <Reveal>
              <div className="max-w-2xl">
                <span className="text-[11px] font-bold uppercase tracking-[0.3em] text-[#39FF14]">
                  THE Turboselfdrive EXPERIENCE
                </span>
                <h2 className="mt-2 font-display text-3xl font-extrabold uppercase tracking-wider text-white sm:text-4xl">
                  MORE THAN JUST A RIDE.
                </h2>
              </div>
            </Reveal>

            <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {EXPERIENCE_BLOCKS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <Reveal key={item.num} delayMs={idx * 75}>
                    <TiltCard
                      maxTilt={6}
                      className="group relative h-full overflow-hidden rounded-lg border border-zinc-800 bg-[#050505] p-6 hover:border-[#39FF14]/60 hover:shadow-[0_14px_35px_rgba(57,255,20,0.08)]"
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-3 right-3 font-display text-6xl font-black text-white/[0.03] transition group-hover:text-[#39FF14]/[0.08]"
                      >
                        {item.num}
                      </span>

                      <div className="relative flex items-center justify-between">
                        <span className="font-display text-xs font-bold tracking-widest text-[#39FF14]">
                          {item.num}
                        </span>
                        <div className="flex h-10 w-10 items-center justify-center rounded-md border border-zinc-800 bg-[#111111] text-[#39FF14] transition duration-300 group-hover:border-[#39FF14] group-hover:bg-[#39FF14] group-hover:text-black">
                          <Icon className="h-5 w-5" />
                        </div>
                      </div>
                      <h3 className="relative mt-6 font-display text-sm font-bold uppercase tracking-wider text-white">
                        {item.title}
                      </h3>
                      <p className="relative mt-2.5 text-xs leading-relaxed text-[#A0A0A0]">
                        {item.description}
                      </p>
                    </TiltCard>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6. HOW IT WORKS SECTION (Scroll-Synchronized Timeline) */}
        <section
          id="how-it-works"
          className="border-b border-zinc-900 bg-[#050505] py-20 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <Reveal>
              <div className="max-w-2xl">
                <span className="text-[11px] font-bold uppercase tracking-[0.3em] text-[#39FF14]">
                  THE PROCESS
                </span>
                <h2 className="mt-2 font-display text-3xl font-extrabold uppercase tracking-wider text-white sm:text-4xl">
                  YOUR RIDE. FOUR SIMPLE STEPS.
                </h2>
              </div>
            </Reveal>

            <ProcessTimeline />
          </div>
        </section>

        {/* 7. ABOUT Turboselfdrive SECTION (3D Framed Studio Split) */}
        <section
          id="about"
          className="border-b border-zinc-900 bg-[#111111] py-20 sm:py-24"
        >
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
            <Reveal className="lg:col-span-5">
              <span className="text-[11px] font-bold uppercase tracking-[0.3em] text-[#39FF14]">
                OUR STORY
              </span>
              <h2 className="mt-2 font-display text-3xl font-extrabold uppercase tracking-wider text-white sm:text-4xl">
                BUILT FOR THE LOVE OF DRIVING.
              </h2>
              <p className="mt-5 text-sm leading-relaxed text-zinc-300">
                Turboselfdrive is a self-drive car rental service based in
                Balasore, Odisha, created for people who value freedom,
                flexibility, and the experience of being behind the wheel.
              </p>
              <p className="mt-4 text-sm leading-relaxed text-[#A0A0A0]">
                Whether it&apos;s a city ride, a weekend getaway, or a longer
                journey, choose your car and make every drive yours.
              </p>

              <div className="mt-7 grid grid-cols-3 gap-3 border-y border-zinc-800 py-4">
                <div>
                  <p className="font-display text-xl font-black text-[#39FF14]">
                    100%
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-[#A0A0A0]">
                    Self-Drive
                  </p>
                </div>
                <div>
                  <p className="font-display text-xl font-black text-white">
                    4-STEP
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-[#A0A0A0]">
                    Approval Flow
                  </p>
                </div>
                <div>
                  <p className="font-display text-xl font-black text-white">
                    ODISHA
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-[#A0A0A0]">
                    Balasore Hub
                  </p>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/about"
                  className="group inline-flex items-center gap-2 rounded-md bg-[#39FF14] px-6 py-3 text-xs font-extrabold uppercase tracking-[0.18em] text-black shadow-[0_0_24px_rgba(57,255,20,0.28)] transition hover:bg-[#57ff38]"
                >
                  DISCOVER Turboselfdrive
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
                <Link
                  href="/cars"
                  className="inline-flex items-center gap-2 rounded-md border border-zinc-700 bg-[#050505] px-5 py-3 text-xs font-bold uppercase tracking-[0.18em] text-white transition hover:border-[#39FF14] hover:text-[#39FF14]"
                >
                  Browse
                </Link>
              </div>
            </Reveal>

            <Reveal delayMs={120} className="lg:col-span-7">
              <TiltCard
                maxTilt={5}
                className="overflow-hidden rounded-lg border border-zinc-800 bg-[#050505]"
              >
                <div className="pointer-events-none absolute left-0 top-0 z-10 h-20 w-1 bg-[#39FF14] shadow-[0_0_16px_#39FF14]" />
                <div className="pointer-events-none absolute bottom-0 right-0 z-10 h-1 w-28 bg-[#39FF14] shadow-[0_0_16px_#39FF14]" />
                <div className="pointer-events-none absolute left-4 top-4 z-10 rounded border border-zinc-700/80 bg-[#050505]/80 px-2.5 py-1 font-mono text-[10px] tracking-widest text-[#39FF14] backdrop-blur-xs">
                  STUDIO // BALASORE-01
                </div>
                <ParallaxStage className="aspect-[16/10] w-full" speed={0.05}>
                  <Image
                    src="/images/turbo-about-car.jpg"
                    alt="Sleek black sports coupe inside dark architectural studio"
                    fill
                    sizes="(max-width: 1024px) 100vw, 720px"
                    className="object-cover"
                  />
                </ParallaxStage>
              </TiltCard>
            </Reveal>
          </div>
        </section>

        {/* 8. FULL-WIDTH PARALLAX CTA SECTION */}
        <section className="relative overflow-hidden border-b border-zinc-900 bg-[#050505] py-28 sm:py-36">
          <ParallaxStage className="absolute inset-0" speed={0.09}>
            <Image
              src="/images/turbo-cta-car.jpg"
              alt="Black sports car rear view with neon green lighting"
              fill
              sizes="100vw"
              className="object-cover object-center opacity-80"
            />
          </ParallaxStage>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#050505]/95 via-[#050505]/75 to-[#050505]/50" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#39FF14]/50 to-transparent" />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
            <Reveal className="max-w-2xl">
              <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.3em] text-[#39FF14]">
                <ShieldCheck className="h-4 w-4" />
                READY WHEN YOU ARE
              </span>
              <h2 className="mt-3 font-display text-3xl font-black uppercase leading-tight tracking-wider text-white sm:text-5xl">
                YOUR NEXT JOURNEY
                <br />
                <span className="text-[#39FF14] drop-shadow-[0_0_24px_rgba(57,255,20,0.35)]">
                  STARTS HERE.
                </span>
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-zinc-300 sm:text-base">
                The road is waiting. Find your ride and get ready to drive.
              </p>

              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  href="/cars"
                  className="group inline-flex items-center gap-2 rounded-md bg-[#39FF14] px-6 py-3.5 text-xs font-extrabold uppercase tracking-[0.18em] text-black shadow-[0_0_28px_rgba(57,255,20,0.38)] transition hover:bg-[#57ff38]"
                >
                  EXPLORE CARS
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 rounded-md border border-zinc-500 bg-[#050505]/80 px-6 py-3.5 text-xs font-bold uppercase tracking-[0.18em] text-white backdrop-blur-xs transition hover:border-[#39FF14] hover:text-[#39FF14]"
                >
                  CONTACT US
                </Link>
              </div>
            </Reveal>
          </div>
        </section>

        {/* 9. LOCATION AND CONTACT SECTION */}
        <section id="contact" className="bg-[#050505] py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <Reveal>
              <span className="text-[11px] font-bold uppercase tracking-[0.3em] text-[#39FF14]">
                FIND US
              </span>
              <h2 className="mt-2 font-display text-3xl font-extrabold uppercase tracking-wider text-white sm:text-4xl">
                LET&apos;S GET YOU MOVING.
              </h2>
            </Reveal>

            <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
              <Reveal className="lg:col-span-5">
                <TiltCard
                  maxTilt={4}
                  className="flex h-full flex-col justify-between rounded-lg border border-zinc-800 bg-[#111111] p-7 hover:border-[#39FF14]/40"
                >
                  <div className="space-y-6">
                    <div className="flex items-start gap-3.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#39FF14]/40 bg-[#39FF14]/10 text-[#39FF14]">
                        <MapPin className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#A0A0A0]">
                          Location
                        </p>
                        <p className="mt-1.5 text-sm leading-relaxed text-white">
                          Station Road, near Draupadi Hotel, near the Railway
                          Colony, Balasore, Odisha 756001.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#39FF14]/40 bg-[#39FF14]/10 text-[#39FF14]">
                        <Phone className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#A0A0A0]">
                          Contact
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
                          Email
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
                </TiltCard>
              </Reveal>

              <Reveal delayMs={100} className="lg:col-span-7">
                <div className="relative h-80 overflow-hidden rounded-lg border border-zinc-800 bg-[#111111] lg:h-full lg:min-h-[340px]">
                  <iframe
                    title="Turboselfdrive Self-Drive Car Rentals Balasore Map"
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
              </Reveal>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
