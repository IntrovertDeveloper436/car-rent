"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Car, Loader2, Search, SlidersHorizontal } from "lucide-react";
import { CarCard } from "@/components/CarCard";
import { Footer } from "@/components/Footer";
import { LazyLoadMore } from "@/components/LazyLoadMore";
import { Navbar } from "@/components/Navbar";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import type { PaginationMeta } from "@/lib/pagination";
import type { PublicCar } from "@/types/models";

const PAGE_LIMIT = 9;
const INITIAL_PAGINATION: PaginationMeta = {
  page: 1,
  limit: PAGE_LIMIT,
  total: 0,
  totalPages: 1,
  hasMore: false,
  hasPrev: false,
};

function CarsCatalogContent() {
  const searchParams = useSearchParams();

  const [q, setQ] = useState(searchParams.get("q") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "ALL");
  const [fuelType, setFuelType] = useState("ALL");
  const [transmission, setTransmission] = useState("ALL");
  const [minSeats, setMinSeats] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [availability, setAvailability] = useState("ALL");
  const [pickupDate, setPickupDate] = useState(
    searchParams.get("pickupDate") || ""
  );
  const [returnDate, setReturnDate] = useState(
    searchParams.get("returnDate") || ""
  );
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const debouncedQ = useDebouncedValue(q, 280);

  const [cars, setCars] = useState<PublicCar[]>([]);
  const [pagination, setPagination] =
    useState<PaginationMeta>(INITIAL_PAGINATION);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (debouncedQ.trim()) params.set("q", debouncedQ.trim());
    if (category !== "ALL") params.set("category", category);
    if (fuelType !== "ALL") params.set("fuelType", fuelType);
    if (transmission !== "ALL") params.set("transmission", transmission);
    if (minSeats) params.set("minSeats", minSeats);
    if (maxPrice) params.set("maxPrice", maxPrice);
    if (availability !== "ALL") params.set("availability", availability);
    if (pickupDate && returnDate) {
      params.set("pickupDate", pickupDate);
      params.set("returnDate", returnDate);
    }
    params.set("sort", sort);
    params.set("page", String(page));
    params.set("limit", String(PAGE_LIMIT));

    fetch(`/api/cars?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (data.error) {
          setError(data.error);
          if (page === 1) setCars([]);
        } else {
          setError(null);
          const incoming: PublicCar[] = data.cars || [];
          setCars((prev) => {
            if (page === 1) return incoming;
            const seen = new Set(prev.map((c) => c._id));
            return [...prev, ...incoming.filter((c) => !seen.has(c._id))];
          });
          if (data.pagination) {
            setPagination(data.pagination);
          }
        }
      })
      .catch(() => {
        if (active) setError("Could not load vehicles.");
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          setLoadingMore(false);
        }
      });

    return () => {
      active = false;
    };
  }, [
    debouncedQ,
    category,
    fuelType,
    transmission,
    minSeats,
    maxPrice,
    availability,
    pickupDate,
    returnDate,
    sort,
    page,
  ]);

  const handleLoadMore = useCallback(() => {
    if (!pagination.hasMore || loading || loadingMore) return;
    setLoadingMore(true);
    setPage((prev) => prev + 1);
  }, [pagination.hasMore, loading, loadingMore]);

  const resetFilters = () => {
    setQ("");
    setCategory("ALL");
    setFuelType("ALL");
    setTransmission("ALL");
    setMinSeats("");
    setMaxPrice("");
    setAvailability("ALL");
    setPickupDate("");
    setReturnDate("");
    setSort("newest");
    setLoading(true);
    setPage(1);
  };

  const selectClass =
    "w-full rounded-md border border-zinc-800 bg-[#050505] px-3 py-2 text-sm text-white outline-none transition focus:border-[#39FF14]";

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-zinc-900 pb-6">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.3em] text-[#39FF14]">
            THE COLLECTION
          </span>
          <h1 className="mt-2 font-display text-3xl font-black uppercase tracking-wider text-white sm:text-4xl">
            BROWSE
          </h1>
          <p className="mt-1.5 text-sm text-[#A0A0A0]">
            Search, filter by specifications or rental dates, and request your
            self-drive vehicle.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#A0A0A0]">
            Sort:
          </span>
          <select
            value={sort}
            onChange={(e) => {
              setLoading(true);
              setPage(1);
              setSort(e.target.value);
            }}
            className="rounded-md border border-zinc-800 bg-[#111111] px-3 py-2 text-xs font-semibold text-white outline-none focus:border-[#39FF14]"
          >
            <option value="newest">Newest Vehicles</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Filters Sidebar */}
        <aside className="space-y-4 rounded-lg border border-zinc-800 bg-[#111111] p-5 lg:col-span-3 lg:self-start">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
            <span className="inline-flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-white">
              <SlidersHorizontal className="h-4 w-4 text-[#39FF14]" />
              Filters
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold uppercase tracking-wider text-[#39FF14] hover:text-[#57ff38]"
            >
              Reset
            </button>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#A0A0A0]">
              Search
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#39FF14]/70" />
              <input
                type="text"
                value={q}
                onChange={(e) => {
                  setLoading(true);
                  setPage(1);
                  setQ(e.target.value);
                }}
                placeholder="Name or brand..."
                className="w-full rounded-md border border-zinc-800 bg-[#050505] py-2 pl-9 pr-3 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-[#39FF14]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#A0A0A0]">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => {
                setLoading(true);
                setPage(1);
                setCategory(e.target.value);
              }}
              className={selectClass}
            >
              <option value="ALL">All Categories</option>
              <option value="HATCHBACK">Hatchback</option>
              <option value="SEDAN">Sedan</option>
              <option value="SUV">SUV</option>
              <option value="MUV">MUV</option>
              <option value="LUXURY">Luxury</option>
              <option value="OTHER">Other</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#A0A0A0]">
                Fuel
              </label>
              <select
                value={fuelType}
                onChange={(e) => {
                  setLoading(true);
                  setPage(1);
                  setFuelType(e.target.value);
                }}
                className={selectClass}
              >
                <option value="ALL">Any</option>
                <option value="Petrol">Petrol</option>
                <option value="Petrol+CNG">Petrol + CNG</option>
                <option value="Diesel">Diesel</option>
                <option value="CNG">CNG</option>
                <option value="Electric">Electric</option>
                <option value="Hybrid">Hybrid</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#A0A0A0]">
                Gearbox
              </label>
              <select
                value={transmission}
                onChange={(e) => {
                  setLoading(true);
                  setPage(1);
                  setTransmission(e.target.value);
                }}
                className={selectClass}
              >
                <option value="ALL">Any</option>
                <option value="Automatic">Automatic</option>
                <option value="Manual">Manual</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#A0A0A0]">
                Min Seats
              </label>
              <input
                type="number"
                min={2}
                max={12}
                value={minSeats}
                onChange={(e) => {
                  setLoading(true);
                  setPage(1);
                  setMinSeats(e.target.value);
                }}
                placeholder="e.g. 5"
                className={selectClass}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#A0A0A0]">
                Max ₹/day
              </label>
              <input
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => {
                  setLoading(true);
                  setPage(1);
                  setMaxPrice(e.target.value);
                }}
                placeholder="e.g. 5000"
                className={selectClass}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#A0A0A0]">
              Status
            </label>
            <select
              value={availability}
              onChange={(e) => {
                setLoading(true);
                setPage(1);
                setAvailability(e.target.value);
              }}
              className={selectClass}
            >
              <option value="ALL">All Statuses</option>
              <option value="AVAILABLE">Available Only</option>
            </select>
          </div>

          <div className="border-t border-zinc-800 pt-3">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#39FF14]">
              Rental Window
            </p>
            <div className="space-y-2">
              <input
                type="datetime-local"
                value={pickupDate}
                onChange={(e) => {
                  setPage(1);
                  setPickupDate(e.target.value);
                }}
                className={`${selectClass} text-xs`}
              />
              <input
                type="datetime-local"
                value={returnDate}
                onChange={(e) => {
                  setPage(1);
                  setReturnDate(e.target.value);
                }}
                className={`${selectClass} text-xs`}
              />
            </div>
          </div>
        </aside>

        {/* Results */}
        <section className="lg:col-span-9">
          {error && (
            <div className="mb-4 rounded-lg border border-rose-500/40 bg-[#111111] p-3 text-xs text-rose-300">
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((skeleton) => (
                <div
                  key={skeleton}
                  className="h-[360px] animate-pulse rounded-lg border border-zinc-800 bg-[#111111]"
                />
              ))}
            </div>
          ) : cars.length === 0 ? (
            <div className="rounded-lg border border-dashed border-zinc-800 bg-[#111111] p-14 text-center">
              <Car className="mx-auto h-10 w-10 text-[#39FF14]/60" />
              <p className="mt-3 font-display text-base font-bold uppercase tracking-wider text-white">
                No vehicles match your filters
              </p>
              <p className="mt-1 text-xs text-[#A0A0A0]">
                Try clearing some filters or adjusting your date range.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {cars.map((car) => (
                  <CarCard key={car._id} car={car} />
                ))}
                {loadingMore &&
                  [0, 1, 2].map((skeleton) => (
                    <div
                      key={`more-${skeleton}`}
                      className="h-[360px] animate-pulse rounded-lg border border-zinc-800 bg-[#111111]"
                    />
                  ))}
              </div>

              <LazyLoadMore
                hasMore={pagination.hasMore}
                loadingMore={loadingMore}
                loadedCount={cars.length}
                totalCount={pagination.total}
                itemLabel="vehicles"
                onLoadMore={handleLoadMore}
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default function CarsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#050505] text-white">
      <Navbar />
      <Suspense
        fallback={
          <div className="flex flex-1 items-center justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-[#39FF14]" />
          </div>
        }
      >
        <CarsCatalogContent />
      </Suspense>
      <Footer />
    </div>
  );
}
