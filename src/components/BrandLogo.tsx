import Image from "next/image";
import Link from "next/link";

const SIZE_CLASSES = {
  xs: "h-7 w-auto",
  sm: "h-9 w-auto",
  md: "h-11 w-auto sm:h-12",
  lg: "h-14 w-auto sm:h-16",
} as const;

interface BrandLogoProps {
  size?: keyof typeof SIZE_CLASSES;
  href?: string;
  priority?: boolean;
  className?: string;
}

export function BrandLogo({
  size = "md",
  href,
  priority = false,
  className = "",
}: BrandLogoProps) {
  const image = (
    <Image
      src="/images/turbo-logo.png"
      alt="Turboselfdrive — Drive Yourself | Self-Driving Car Rentals"
      width={996}
      height={357}
      priority={priority}
      className={`${SIZE_CLASSES[size]} select-none object-contain mix-blend-screen ${className}`}
    />
  );

  if (!href) return image;

  return (
    <Link
      href={href}
      aria-label="Turboselfdrive Home"
      className="group inline-flex items-center transition hover:opacity-95"
    >
      {image}
    </Link>
  );
}
