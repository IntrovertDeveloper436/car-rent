const TICKER_ITEMS = [
  "Turboselfdrive — DRIVE YOURSELF",
  "BALASORE, ODISHA",
  "SELF-DRIVE FREEDOM",
  "VERIFIED FLEET",
  "TRANSPARENT PRICING",
  "INSTANT ONLINE REQUESTS",
];

export function KineticMarquee() {
  const repeated = [...TICKER_ITEMS, ...TICKER_ITEMS];

  return (
    <div className="overflow-hidden border-b border-zinc-900 bg-[#0b0b0b] py-3.5">
      <div className="animate-marquee items-center gap-8">
        {repeated.map((text, idx) => (
          <div key={`${text}-${idx}`} className="flex items-center gap-8">
            <span className="font-display text-xs font-bold uppercase tracking-[0.28em] text-zinc-300">
              {text}
            </span>
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rotate-45 bg-[#39FF14] shadow-[0_0_8px_#39FF14]"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
