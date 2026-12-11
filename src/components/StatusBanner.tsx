"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, RefreshCw } from "lucide-react";
import type { HealthStatus } from "@/types";

export function StatusBanner() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const handleRecheck = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      if (res.ok) {
        const data: HealthStatus = await res.json();
        setHealth(data);
      }
    } catch {
      setHealth(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/health", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: HealthStatus | null) => {
        if (active && data) setHealth(data);
      })
      .catch(() => {
        if (active) setHealth(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!health && loading) {
    return null;
  }

  const items = [
    { label: "Firebase Client", ok: Boolean(health?.firebaseClient) },
    { label: "Firebase Admin", ok: Boolean(health?.firebaseAdmin) },
    { label: "ImageKit", ok: Boolean(health?.imagekit) },
    {
      label: health?.mongodb
        ? health.mongoConnected
          ? "MongoDB Connected"
          : "MongoDB Unreachable"
        : "MongoDB",
      ok: Boolean(health?.mongodb && health?.mongoConnected),
    },
  ];

  const allReady = items.every((item) => item.ok);

  return (
    <div className="rounded-lg border border-zinc-800 bg-[#111111] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#A0A0A0]">
            Integrations
          </span>
          {items.map((item) => (
            <span
              key={item.label}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                item.ok
                  ? "bg-[#39FF14]/10 text-[#39FF14] ring-1 ring-[#39FF14]/35"
                  : "bg-amber-950/60 text-amber-300 ring-1 ring-amber-800"
              }`}
            >
              {item.ok ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <AlertCircle className="h-3.5 w-3.5" />
              )}
              {item.label}
            </span>
          ))}
        </div>

        <button
          type="button"
          onClick={handleRecheck}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-[#050505] px-2.5 py-1 text-xs font-medium text-zinc-300 transition hover:border-[#39FF14] disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Recheck
        </button>
      </div>

      {!allReady && (
        <p className="mt-2.5 text-xs text-[#A0A0A0]">
          Add your Firebase, ImageKit, and MongoDB credentials to{" "}
          <code className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-[11px] text-zinc-200">
            .env.local
          </code>{" "}
          and restart{" "}
          <code className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-[11px] text-zinc-200">
            npm run dev
          </code>
          .
        </p>
      )}
    </div>
  );
}
