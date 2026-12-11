import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/api-auth";
import {
  getBookingsCollection,
  getCarsCollection,
  serializeBooking,
} from "@/lib/db-collections";
import {
  buildPaginationMeta,
  escapeRegex,
  parsePaginationParams,
} from "@/lib/pagination";

export async function GET(request: NextRequest) {
  const authResult = await requireAdminUser(request);
  if (!authResult.ok) {
    return authResult.response;
  }

  const { searchParams } = request.nextUrl;
  const statusParam = searchParams.get("status")?.toUpperCase();
  const q = searchParams.get("q")?.trim();
  const { page, limit, skip } = parsePaginationParams(searchParams, 12, 50);

  const filter: Record<string, unknown> = {};
  if (statusParam && statusParam !== "ALL") {
    filter.status = statusParam;
  }
  if (q) {
    const regex = new RegExp(escapeRegex(q), "i");
    filter.$or = [
      { bookingNumber: regex },
      { "customerDetails.name": regex },
      { "customerDetails.email": regex },
      { "customerDetails.phone": regex },
    ];
  }

  try {
    const bookings = await getBookingsCollection();
    const [total, docs] = await Promise.all([
      bookings.countDocuments(filter),
      bookings
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),
    ]);

    const carIds = Array.from(new Set(docs.map((b) => b.carId)));
    const cars = await getCarsCollection();
    const carDocs =
      carIds.length > 0
        ? await cars.find({ _id: { $in: carIds } }).toArray()
        : [];
    const carMap = new Map(carDocs.map((c) => [c._id.toString(), c]));

    return NextResponse.json({
      bookings: docs.map((b) =>
        serializeBooking(b, carMap.get(b.carId.toString()))
      ),
      pagination: buildPaginationMeta(total, page, limit),
    });
  } catch (error) {
    console.error("Admin fetch bookings error:", error);
    return NextResponse.json(
      { error: "Failed to load booking requests." },
      { status: 500 }
    );
  }
}
