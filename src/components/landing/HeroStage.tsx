"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

const HOTSPOTS = [
  {
    id: "drive",
    top: "52%",
    left: "56%",
    tag: "01 // SELF-DRIVE",
    title: "Pure Driving Freedom",
    detail: "Zero chauffeur dependency. Collect & drive on your own schedule.",
  },
  {
    id: "fleet",
    top: "64%",
    left: "72%",
    tag: "02 // VERIFIED FLEET",
    title: "Inspected Before Handover",
    detail: "Every vehicle is condition-checked and logged prior to pickup.",
  },
  {
    id: "hub",
    top: "40%",
    left: "77%",
    tag: "03 // BALASORE HUB",
    title: "Station Rd Pickup",
    detail: "Near Draupadi Hotel, Railway Colony, Balasore 756001.",
  },
];

export function HeroStage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const carLayerRef = useRef<HTMLDivElement | null>(null);
  const [activeHotspot, setActiveHotspot] = useState<string | null>("drive");

  // 3D Perspective Neon Floor Grid + Floating Particles Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const particles = Array.from({ length: 36 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.6 + 0.5,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -Math.random() * 0.4 - 0.15,
      alpha: Math.random() * 0.5 + 0.2,
    }));

    let offset = 0;
    let rafId = 0;

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      // Perspective neon grid on bottom 36% of viewport
      const horizonY = height * 0.66;
      ctx.save();
      ctx.strokeStyle = "rgba(57, 255, 20, 0.12)";
      ctx.lineWidth = 1;

      const centerX = width * 0.62;
      const lines = 14;
      for (let i = -lines; i <= lines; i++) {
        ctx.beginPath();
        ctx.moveTo(centerX + i * 36, horizonY);
        ctx.lineTo(centerX + i * 210, height);
        ctx.stroke();
      }

      const rows = 8;
      for (let r = 0; r < rows; r++) {
        const progress = ((r + offset) % rows) / rows;
        const y = horizonY + Math.pow(progress, 2.1) * (height - horizonY);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.restore();

      // Floating cyber particles
      for (const p of particles) {
        if (!prefersReduced) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.y < 0) {
            p.y = height;
            p.x = Math.random() * width;
          }
          if (p.x < 0 || p.x > width) {
            p.x = Math.random() * width;
          }
        }
        ctx.fillStyle = `rgba(57, 255, 20, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        offset = (offset + 0.015) % 1;
        rafId = window.requestAnimationFrame(draw);
      }
    };

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    draw();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Mouse-move + Scroll 3D Depth Parallax on Vehicle Layer
  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    let mouseX = 0;
    let mouseY = 0;
    let scrollY = 0;
    let rafId = 0;

    const applyTransform = () => {
      rafId = 0;
      const el = carLayerRef.current;
      if (!el) return;
      const scale = 1.04 + Math.min(scrollY / 1800, 0.14);
      const translateY = Math.min(scrollY * 0.14, 90);
      const rotY = mouseX * 3.5;
      const rotX = -mouseY * 2.5;
      const tx = mouseX * -14;
      const ty = mouseY * -10 + translateY;

      el.style.transform = `perspective(1400px) rotateX(${rotX.toFixed(
        2
      )}deg) rotateY(${rotY.toFixed(2)}deg) translate3d(${tx.toFixed(
        1
      )}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(applyTransform);
    };

    const onMouseMove = (e: MouseEvent) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
      schedule();
    };

    const onScroll = () => {
      scrollY = window.scrollY;
      schedule();
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <section
      id="hero"
      className="relative flex min-h-screen items-center overflow-hidden border-b border-zinc-900 bg-[#050505]"
    >
      {/* 3D Vehicle Background Layer */}
      <div
        ref={carLayerRef}
        className="pointer-events-none absolute inset-0 origin-center transition-transform duration-200 ease-out will-change-transform"
        style={{ transform: "scale(1.04)" }}
      >
        <Image
          src="/images/turbo-hero-car.jpg"
          alt="Black luxury sports car under neon green studio lighting"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center brightness-95 contrast-110"
        />
      </div>

      {/* Live 3D Perspective Grid + Particle Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] h-full w-full opacity-75"
      />

      {/* Atmospheric Overlays */}
      <div className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-r from-[#050505] via-[#050505]/70 to-[#050505]/20" />
      <div className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-t from-[#050505] via-transparent to-[#050505]/70" />
      <div className="pointer-events-none absolute left-1/3 top-1/4 z-[2] h-96 w-96 rounded-full bg-[#39FF14]/20 blur-[140px]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[3] h-px bg-gradient-to-r from-transparent via-[#39FF14]/80 to-transparent" />

      {/* Floating Brand Label */}
      <div className="pointer-events-none absolute right-6 top-24 z-10 hidden items-center rounded-md border border-[#39FF14]/35 bg-[#050505]/85 px-3 py-1.5 backdrop-blur-sm md:flex">
        <BrandLogo size="xs" />
      </div>

      {/* Interactive Awwwards Vehicle Data Hotspots (Desktop) */}
      <div className="absolute inset-0 z-10 hidden lg:block">
        {HOTSPOTS.map((spot) => {
          const isOpen = activeHotspot === spot.id;
          return (
            <div
              key={spot.id}
              style={{ top: spot.top, left: spot.left }}
              className="absolute -translate-x-1/2 -translate-y-1/2"
            >
              <button
                type="button"
                onMouseEnter={() => setActiveHotspot(spot.id)}
                onClick={() =>
                  setActiveHotspot((prev) => (prev === spot.id ? null : spot.id))
                }
                aria-label={spot.title}
                className="relative flex h-7 w-7 items-center justify-center rounded-full border border-[#39FF14] bg-[#050505]/80 text-[#39FF14] shadow-[0_0_15px_rgba(57,255,20,0.4)] transition hover:scale-110"
              >
                <span className="animate-pulse-ring absolute inset-0 rounded-full border border-[#39FF14]" />
                <span className="h-2 w-2 rounded-full bg-[#39FF14]" />
              </button>

              {isOpen && (
                <div className="mt-2.5 w-60 rounded-md border border-[#39FF14]/40 bg-[#050505]/92 p-3.5 shadow-[0_10px_30px_rgba(0,0,0,0.8)] backdrop-blur-md">
                  <p className="font-mono text-[10px] font-bold tracking-widest text-[#39FF14]">
                    {spot.tag}
                  </p>
                  <p className="mt-1 font-display text-xs font-bold uppercase tracking-wider text-white">
                    {spot.title}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#A0A0A0]">
                    {spot.detail}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Foreground Content */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-24 pt-28 sm:px-6">
        <div className="max-w-2xl">
          <div className="animate-hero-in inline-flex items-center gap-3">
            <span className="h-px w-8 bg-[#39FF14] shadow-[0_0_8px_#39FF14]" />
            <span className="text-[11px] font-bold uppercase tracking-[0.28em] text-[#39FF14]">
              SELF-DRIVE CAR RENTALS | BALASORE, ODISHA
            </span>
          </div>

          <h1 className="animate-hero-in mt-5 font-display text-4xl font-black uppercase leading-[1.04] tracking-wider text-white sm:text-6xl lg:text-7xl">
            OWN THE ROAD.
            <br />
            <span className="text-[#39FF14] drop-shadow-[0_0_28px_rgba(57,255,20,0.4)]">
              DRIVE YOUR WAY.
            </span>
          </h1>

          <p className="animate-hero-in-delay mt-6 max-w-xl text-base leading-relaxed text-zinc-300 sm:text-lg">
            Experience the freedom of driving with Turboselfdrive. Explore our
            collection of cars and enjoy a seamless self-drive rental
            experience.
          </p>

          <div className="animate-hero-in-delay mt-9 flex flex-wrap items-center gap-4">
            <Link
              href="#fleet"
              className="group inline-flex items-center gap-2 rounded-md bg-[#39FF14] px-6 py-3.5 text-xs font-extrabold uppercase tracking-[0.18em] text-black shadow-[0_0_30px_rgba(57,255,20,0.38)] transition duration-300 hover:-translate-y-0.5 hover:bg-[#57ff38] hover:shadow-[0_0_40px_rgba(57,255,20,0.55)]"
            >
              BROWSE
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/cars"
              className="inline-flex items-center gap-2 rounded-md border border-zinc-600 bg-[#111111]/85 px-6 py-3.5 text-xs font-bold uppercase tracking-[0.18em] text-white backdrop-blur-xs transition duration-300 hover:-translate-y-0.5 hover:border-[#39FF14] hover:text-[#39FF14]"
            >
              BOOK YOUR RIDE
            </Link>
          </div>
        </div>
      </div>

      {/* Animated Scroll Indicator */}
      <a
        href="#fleet"
        aria-label="Scroll to fleet"
        className="absolute bottom-7 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.3em] text-[#A0A0A0] transition hover:text-[#39FF14]"
      >
        <span>Scroll</span>
        <ChevronDown className="h-4 w-4 animate-bounce text-[#39FF14]" />
      </a>
    </section>
  );
}
