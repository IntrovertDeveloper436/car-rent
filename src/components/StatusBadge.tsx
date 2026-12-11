const STATUS_STYLES: Record<string, string> = {
  AVAILABLE: "bg-[#39FF14]/15 text-[#39FF14] ring-1 ring-[#39FF14]/40",
  MAINTENANCE: "bg-amber-950/70 text-amber-300 ring-1 ring-amber-700/60",
  INACTIVE: "bg-zinc-900 text-zinc-400 ring-1 ring-zinc-700",
  PENDING: "bg-amber-950/70 text-amber-300 ring-1 ring-amber-700/60",
  APPROVED: "bg-sky-950/70 text-sky-300 ring-1 ring-sky-700/60",
  ACTIVE: "bg-[#39FF14]/15 text-[#39FF14] ring-1 ring-[#39FF14]/40",
  OVERDUE: "bg-rose-950/70 text-rose-300 ring-1 ring-rose-700/60",
  COMPLETED: "bg-emerald-950/70 text-emerald-300 ring-1 ring-emerald-700/60",
  REJECTED: "bg-rose-950/70 text-rose-300 ring-1 ring-rose-700/60",
  CANCELLED: "bg-zinc-900 text-zinc-400 ring-1 ring-zinc-700",
  SUSPENDED: "bg-rose-950/70 text-rose-300 ring-1 ring-rose-700/60",
};

export function StatusBadge({ status }: { status: string }) {
  const style =
    STATUS_STYLES[status.toUpperCase()] ||
    "bg-zinc-900 text-zinc-300 ring-1 ring-zinc-700";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${style}`}
    >
      {status}
    </span>
  );
}
