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
  const filterParam = searchParams.get("status")?.toUpperCase();
  const q = searchParams.get("q")?.trim();
  const { page, limit, skip } = parsePaginationParams(searchParams, 12, 50);

  const allowed = ["APPROVED", "ACTIVE", "COMPLETED"];
  const filter: Record<string, unknown> = {
    status:
      filterParam && allowed.includes(filterParam)
        ? filterParam
        : { $in: allowed },
  };
  if (q) {
    const regex = new RegExp(escapeRegex(q), "i");
    filter.$or = [
      { bookingNumber: regex },
      { "customerDetails.name": regex },
      { "customerDetails.phone": regex },
    ];
  }

  try {
    const bookings = await getBookingsCollection();
    const [total, docs] = await Promise.all([
      bookings.countDocuments(filter),
      bookings
        .find(filter)
        .sort({ updatedAt: -1 })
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
    const rentals = docs.map((b) => {
      const serialized = serializeBooking(b, carMap.get(b.carId.toString()));
      const expectedEnd = b.approvedSchedule?.returnDateTime?.getTime();
      const isOverdue = Boolean(
        b.status === "ACTIVE" && expectedEnd && now > expectedEnd
      );
      return {
        ...serialized,
        isOverdue,
      };
    });

    return NextResponse.json({
      rentals,
      pagination: buildPaginationMeta(total, page, limit),
    });
  } catch (error) {
    console.error("Failed to fetch rentals:", error);
    return NextResponse.json(
      { error: "Failed to load rental records." },
      { status: 500 }
    );
  }
}
