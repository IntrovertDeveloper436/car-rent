import { NextRequest, NextResponse } from "next/server";
import { requireActiveUser } from "@/lib/api-auth";
import {
  getBookingsCollection,
  getCarsCollection,
  parseObjectId,
  serializeBooking,
} from "@/lib/db-collections";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireActiveUser(request);
  if (!authResult.ok) {
    return authResult.response;
  }

  const { id } = await params;
  const bookingId = parseObjectId(id);
  if (!bookingId) {
    return NextResponse.json({ error: "Invalid booking ID." }, { status: 400 });
  }

  try {
    const bookings = await getBookingsCollection();
    const booking = await bookings.findOne({ _id: bookingId });

    if (!booking) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }

    const isOwner = booking.userId.equals(authResult.dbUser._id);
    const isAdmin = authResult.dbUser.role === "ADMIN";
    if (!isOwner && !isAdmin) {
      return NextResponse.json(
        { error: "You are not authorized to view this booking." },
        { status: 403 }
      );
    }

    const cars = await getCarsCollection();
    const car = await cars.findOne({ _id: booking.carId });

    return NextResponse.json({ booking: serializeBooking(booking, car) });
  } catch (error) {
    console.error("Failed to load booking details:", error);
    return NextResponse.json(
      { error: "Failed to load booking details." },
      { status: 500 }
    );
  }
}
