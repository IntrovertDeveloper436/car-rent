import Image from "next/image";
import { ExternalLink, FileText } from "lucide-react";

interface DocumentPreviewCardProps {
  url: string;
  label: string;
  className?: string;
}

export function isPdfDocumentUrl(url: string): boolean {
  const clean = url.split("?")[0].toLowerCase();
  return clean.endsWith(".pdf");
}

export function DocumentPreviewCard({
  url,
  label,
  className = "",
}: DocumentPreviewCardProps) {
  if (!url) return null;
  const isPdf = isPdfDocumentUrl(url);

  if (isPdf) {
    return (
      <div
        className={`flex items-center justify-between gap-3 rounded-md border border-zinc-800 bg-[#050505] p-3 text-xs ${className}`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-[#39FF14]/40 bg-[#39FF14]/10 text-[#39FF14]">
            <FileText className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-semibold text-white">{label}</p>
            <p className="text-[11px] text-[#A0A0A0]">PDF Document Uploaded</p>
          </div>
        </div>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#39FF14]/50 px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#39FF14] transition hover:bg-[#39FF14] hover:text-black"
        >
          Open PDF
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    );
  }

  return (
    <div
      className={`overflow-hidden rounded-md border border-zinc-800 bg-[#050505] ${className}`}
    >
      <div className="relative h-36 w-full">
        <Image
          src={url}
          alt={label}
          fill
          sizes="384px"
          className="object-contain"
        />
      </div>
      <div className="flex items-center justify-between border-t border-zinc-800 px-3 py-1.5 text-[11px]">
        <span className="truncate text-[#A0A0A0]">{label}</span>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#39FF14] hover:underline"
        >
          View Full
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
}
