import { NextRequest, NextResponse } from "next/server";
import { findUnavailableCarIds } from "@/lib/booking-utils";
import { getCarsCollection, serializeCar } from "@/lib/db-collections";
import { isMongoConfigured } from "@/lib/mongodb";
import {
  buildPaginationMeta,
  escapeRegex,
  parsePaginationParams,
} from "@/lib/pagination";

export async function GET(request: NextRequest) {
  if (!isMongoConfigured()) {
    return NextResponse.json({ cars: [], configured: false });
  }

  const { searchParams } = request.nextUrl;
  const q = searchParams.get("q")?.trim();
  const category = searchParams.get("category")?.trim();
  const fuelType = searchParams.get("fuelType")?.trim();
  const transmission = searchParams.get("transmission")?.trim();
  const minSeatsRaw = searchParams.get("minSeats");
  const minPriceRaw = searchParams.get("minPrice");
  const maxPriceRaw = searchParams.get("maxPrice");
  const availability = searchParams.get("availability");
  const pickupDateRaw = searchParams.get("pickupDate");
  const returnDateRaw = searchParams.get("returnDate");
  const sort = searchParams.get("sort") || "newest";
  const { page, limit, skip } = parsePaginationParams(searchParams, 12, 50);

  const filter: Record<string, unknown> = {
    isDeleted: { $ne: true },
  };

  if (q) {
    const regex = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ name: regex }, { brand: regex }, { model: regex }];
  }

  if (category && category !== "ALL") {
    filter.category = category;
  }

  if (fuelType && fuelType !== "ALL") {
    filter["specifications.fuelType"] = new RegExp(
      `^${escapeRegex(fuelType)}$`,
      "i"
    );
  }

  if (transmission && transmission !== "ALL") {
    filter["specifications.transmission"] = new RegExp(
      `^${escapeRegex(transmission)}$`,
      "i"
    );
  }

  if (minSeatsRaw && !Number.isNaN(Number(minSeatsRaw))) {
    filter["specifications.seatingCapacity"] = { $gte: Number(minSeatsRaw) };
  }

  const priceFilter: Record<string, number> = {};
  if (minPriceRaw && !Number.isNaN(Number(minPriceRaw))) {
    priceFilter.$gte = Number(minPriceRaw);
  }
  if (maxPriceRaw && !Number.isNaN(Number(maxPriceRaw))) {
    priceFilter.$lte = Number(maxPriceRaw);
  }
  if (Object.keys(priceFilter).length > 0) {
    filter["pricing.pricePerDay"] = priceFilter;
  }

  if (availability === "AVAILABLE") {
    filter.availabilityStatus = "AVAILABLE";
  }

  try {
    if (pickupDateRaw && returnDateRaw) {
      const start = new Date(pickupDateRaw);
      const end = new Date(returnDateRaw);
      if (
        !Number.isNaN(start.getTime()) &&
        !Number.isNaN(end.getTime()) &&
        end > start
      ) {
        const busyIds = await findUnavailableCarIds(start, end);
        if (busyIds.length > 0) {
          filter._id = { $nin: busyIds };
        }
        filter.availabilityStatus = "AVAILABLE";
      }
    }

    const sortSpec: Record<string, 1 | -1> =
      sort === "price_asc"
        ? { "pricing.pricePerDay": 1 }
        : sort === "price_desc"
          ? { "pricing.pricePerDay": -1 }
          : { createdAt: -1 };

    const cars = await getCarsCollection();
    const [total, docs] = await Promise.all([
      cars.countDocuments(filter),
      cars.find(filter).sort(sortSpec).skip(skip).limit(limit).toArray(),
    ]);

    return NextResponse.json({
      cars: docs.map(serializeCar),
      pagination: buildPaginationMeta(total, page, limit),
      configured: true,
    });
  } catch (error) {
    console.error("Failed to fetch cars:", error);
    return NextResponse.json(
      { error: "Failed to load vehicles." },
      { status: 500 }
    );
  }
}
