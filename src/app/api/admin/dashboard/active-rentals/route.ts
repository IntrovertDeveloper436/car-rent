import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/api-auth";
import {
  getBookingsCollection,
  getCarsCollection,
  serializeBooking,
} from "@/lib/db-collections";
import { buildPaginationMeta, parsePaginationParams } from "@/lib/pagination";

export async function GET(request: NextRequest) {
  const authResult = await requireAdminUser(request);
  if (!authResult.ok) {
    return authResult.response;
  }

  const { page, limit, skip } = parsePaginationParams(
    request.nextUrl.searchParams,
    10,
    50
  );

  try {
    const bookings = await getBookingsCollection();
    const filter = { status: "ACTIVE" as const };
    const [total, docs] = await Promise.all([
      bookings.countDocuments(filter),
      bookings
        .find(filter)
        .sort({ "approvedSchedule.returnDateTime": 1 })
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

    const now = Date.now();
    return NextResponse.json({
      rentals: docs.map((b) => {
        const expected = b.approvedSchedule?.returnDateTime?.getTime() || 0;
        return {
          ...serializeBooking(b, carMap.get(b.carId.toString())),
          isOverdue: Boolean(expected && now > expected),
        };
      }),
      pagination: buildPaginationMeta(total, page, limit),
    });
  } catch (error) {
    console.error("Active rentals error:", error);
    return NextResponse.json(
      { error: "Failed to load active rentals." },
      { status: 500 }
    );
  }
}
