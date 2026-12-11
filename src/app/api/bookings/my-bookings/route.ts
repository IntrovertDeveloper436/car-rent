import { NextRequest, NextResponse } from "next/server";
import { requireActiveUser } from "@/lib/api-auth";
import {
  getBookingsCollection,
  getCarsCollection,
  serializeBooking,
} from "@/lib/db-collections";
import { buildPaginationMeta, parsePaginationParams } from "@/lib/pagination";

export async function GET(request: NextRequest) {
  const authResult = await requireActiveUser(request);
  if (!authResult.ok) {
    return authResult.response;
  }

  const { searchParams } = request.nextUrl;
  const statusParam = searchParams.get("status")?.toUpperCase();
  const { page, limit, skip } = parsePaginationParams(searchParams, 10, 50);

  const filter: Record<string, unknown> = {
    userId: authResult.dbUser._id,
  };

  if (statusParam && statusParam !== "ALL") {
    if (statusParam === "REJECTED_CANCELLED") {
      filter.status = { $in: ["REJECTED", "CANCELLED"] };
    } else {
      filter.status = statusParam;
    }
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
    console.error("Failed to fetch customer bookings:", error);
    return NextResponse.json(
      { error: "Failed to fetch bookings." },
      { status: 500 }
    );
  }
}
