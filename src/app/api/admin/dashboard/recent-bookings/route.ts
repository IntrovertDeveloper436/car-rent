import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/api-auth";
import {
  getBookingsCollection,
  getCarsCollection,
  serializeBooking,
} from "@/lib/db-collections";

export async function GET(request: NextRequest) {
  const authResult = await requireAdminUser(request);
  if (!authResult.ok) {
    return authResult.response;
  }

  try {
    const bookings = await getBookingsCollection();
    const docs = await bookings
      .find({})
      .sort({ createdAt: -1 })
      .limit(8)
      .toArray();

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
    });
  } catch (error) {
    console.error("Recent bookings error:", error);
    return NextResponse.json(
      { error: "Failed to load recent bookings." },
      { status: 500 }
    );
  }
}
