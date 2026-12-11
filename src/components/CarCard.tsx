import Image from "next/image";
import Link from "next/link";
import { Car, Fuel, Settings2, Users } from "lucide-react";
import { TiltCard } from "@/components/landing/TiltCard";
import { StatusBadge } from "@/components/StatusBadge";
import type { PublicCar } from "@/types/models";

export function CarCard({ car }: { car: PublicCar }) {
  const primaryImage =
    car.images.find((img) => img.isPrimary)?.url || car.images[0]?.url || "";
  const isAvailable = car.availabilityStatus === "AVAILABLE";

  return (
    <TiltCard
      maxTilt={4}
      className="group flex flex-col overflow-hidden rounded-lg border border-zinc-800/90 bg-[#111111] hover:border-[#39FF14]/50 hover:shadow-[0_14px_34px_rgba(57,255,20,0.09)]"
    >
      <article className="flex flex-1 flex-col">
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#050505]">
          {primaryImage ? (
            <Image
              src={primaryImage}
              alt={`${car.brand} ${car.name}`}
              fill
              loading="lazy"
              sizes="(max-width: 768px) 100vw, 380px"
              className="object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-zinc-700">
              <Car className="h-12 w-12" />
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111111] via-transparent to-black/40" />
          <div className="absolute left-3 top-3">
            <span className="rounded border border-zinc-700/80 bg-[#050505]/85 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-zinc-200">
              {car.category}
            </span>
          </div>
          <div className="absolute right-3 top-3">
            <StatusBadge status={car.availabilityStatus} />
          </div>
        </div>

        <div className="relative flex flex-1 flex-col p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#39FF14]">
                {car.brand} · {car.year}
              </p>
              <h3 className="mt-1 font-display text-base font-bold tracking-wide text-white">
                {car.name}
              </h3>
              <p className="text-xs text-[#A0A0A0]">{car.model}</p>
            </div>
            <div className="text-right">
              <p className="font-display text-lg font-bold text-white">
                ₹{car.pricing.pricePerDay.toLocaleString("en-IN")}
              </p>
              <p className="text-[10px] uppercase tracking-wider text-[#A0A0A0]">
                / day
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 border-y border-zinc-800/90 py-3 text-xs text-zinc-300">
            <div className="flex items-center gap-1.5">
              <Settings2 className="h-3.5 w-3.5 text-[#39FF14]" />
              <span className="truncate">{car.specifications.transmission}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Fuel className="h-3.5 w-3.5 text-[#39FF14]" />
              <span className="truncate">{car.specifications.fuelType}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-[#39FF14]" />
              <span>{car.specifications.seatingCapacity} Seats</span>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2.5 pt-1">
            <Link
              href={`/cars/${car._id}`}
              className="flex-1 rounded-md border border-zinc-700 bg-[#050505] px-3 py-2 text-center text-xs font-semibold uppercase tracking-wider text-zinc-200 transition hover:border-[#39FF14]/50 hover:text-white"
            >
              View Details
            </Link>
            {isAvailable ? (
              <Link
                href={`/booking/${car._id}`}
                className="flex-1 rounded-md bg-[#39FF14] px-3 py-2 text-center text-xs font-bold uppercase tracking-wider text-black transition hover:bg-[#57ff38]"
              >
                Book Now
              </Link>
            ) : (
              <span className="flex-1 cursor-not-allowed rounded-md bg-zinc-900 px-3 py-2 text-center text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Unavailable
              </span>
            )}
          </div>
        </div>
      </article>
    </TiltCard>
  );
}
