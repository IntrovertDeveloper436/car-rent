"use client";

import { useEffect, useRef } from "react";
import { Reveal } from "@/components/Reveal";

const PROCESS_STEPS = [
  {
    num: "01",
    title: "CHOOSE YOUR CAR",
    description: "Browse our collection and select the vehicle you want.",
  },
  {
    num: "02",
    title: "REQUEST A BOOKING",
    description:
      "Fill in your details and submit your preferred rental schedule.",
  },
  {
    num: "03",
    title: "GET CONFIRMED",
    description:
      "Our team reviews your request and confirms your rental schedule.",
  },
  {
    num: "04",
    title: "HIT THE ROAD",
    description:
      "Collect your car, enjoy your journey, and return it at the agreed time.",
  },
];

export function ProcessTimeline() {
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const el = sectionRef.current;
      const line = progressRef.current;
      if (!el || !line) return;

      const rect = el.getBoundingClientRect();
      const start = window.innerHeight * 0.85;
      const end = window.innerHeight * 0.25;
      const raw = (start - rect.top) / (start - end + rect.height * 0.35);
      const clamped = Math.max(0.08, Math.min(1, raw));

      line.style.transform = `scaleX(${clamped.toFixed(3)})`;
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateProgress);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div ref={sectionRef} className="relative mt-14">
      {/* Track + Scroll-Driven Neon Progress Line (Desktop) */}
      <div className="pointer-events-none absolute left-0 right-0 top-7 hidden h-[2px] bg-zinc-800 lg:block">
        <div
          ref={progressRef}
          style={{ transform: "scaleX(0.15)" }}
          className="h-full w-full origin-left bg-[#39FF14] shadow-[0_0_14px_#39FF14] transition-transform duration-150"
        />
      </div>

      <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {PROCESS_STEPS.map((step, idx) => (
          <Reveal key={step.num} delayMs={idx * 90}>
            <div className="group relative flex flex-col border-l border-[#39FF14]/40 pl-6 lg:border-l-0 lg:pl-0">
              <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-md border border-[#39FF14]/60 bg-[#111111] font-display text-lg font-black text-[#39FF14] shadow-[0_0_20px_rgba(57,255,20,0.18)] transition duration-300 group-hover:-translate-y-1 group-hover:bg-[#39FF14] group-hover:text-black">
                {step.num}
              </div>
              <h3 className="mt-6 font-display text-sm font-bold uppercase tracking-wider text-white transition group-hover:text-[#39FF14]">
                {step.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#A0A0A0]">
                {step.description}
              </p>
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
