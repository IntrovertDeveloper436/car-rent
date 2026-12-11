import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/api-auth";
import {
  getBookingsCollection,
  getCarsCollection,
  getUsersCollection,
  parseObjectId,
  serializeBooking,
  serializeUser,
} from "@/lib/db-collections";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdminUser(request);
  if (!authResult.ok) {
    return authResult.response;
  }

  const { id } = await params;
  const userId = parseObjectId(id);
  if (!userId) {
    return NextResponse.json({ error: "Invalid customer ID." }, { status: 400 });
  }

  try {
    const users = await getUsersCollection();
    const customer = await users.findOne({ _id: userId });
    if (!customer) {
      return NextResponse.json(
        { error: "Customer not found." },
        { status: 404 }
      );
    }

    const bookings = await getBookingsCollection();
    const bookingDocs = await bookings
      .find({ userId })
      .sort({ createdAt: -1 })
      .toArray();

    const carIds = Array.from(new Set(bookingDocs.map((b) => b.carId)));
    const cars = await getCarsCollection();
    const carDocs =
      carIds.length > 0
        ? await cars.find({ _id: { $in: carIds } }).toArray()
        : [];
    const carMap = new Map(carDocs.map((c) => [c._id.toString(), c]));

    return NextResponse.json({
      customer: serializeUser(customer),
      bookings: bookingDocs.map((b) =>
        serializeBooking(b, carMap.get(b.carId.toString()))
      ),
    });
  } catch (error) {
    console.error("Customer detail error:", error);
    return NextResponse.json(
      { error: "Failed to load customer details." },
      { status: 500 }
    );
  }
}
