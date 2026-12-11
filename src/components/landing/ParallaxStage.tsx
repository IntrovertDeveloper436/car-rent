"use client";

import React, { useEffect, useRef } from "react";

export function ParallaxStage({
  children,
  className = "",
  speed = 0.08,
}: {
  children: React.ReactNode;
  className?: string;
  speed?: number;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const wrap = wrapRef.current;
      const inner = innerRef.current;
      if (!wrap || !inner) return;
      const rect = wrap.getBoundingClientRect();
      const centerOffset =
        rect.top + rect.height / 2 - window.innerHeight / 2;
      const shift = Math.max(-45, Math.min(45, -centerOffset * speed));
      inner.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0) scale(1.08)`;
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [speed]);

  return (
    <div ref={wrapRef} className={`relative overflow-hidden ${className}`}>
      <div
        ref={innerRef}
        className="h-full w-full transition-transform duration-100 ease-out will-change-transform"
        style={{ transform: "scale(1.08)" }}
      >
        {children}
      </div>
    </div>
  );
}
