import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/api-auth";
import { findOverlappingAllocations } from "@/lib/booking-utils";
import {
  getBookingsCollection,
  getCarsCollection,
  parseObjectId,
  serializeBooking,
  serializeCar,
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

    const cars = await getCarsCollection();
    const car = await cars.findOne({ _id: booking.carId });

    const overlapping = await findOverlappingAllocations(
      booking.carId,
      booking.requestedSchedule.pickupDateTime,
      booking.requestedSchedule.returnDateTime,
      { excludeBookingId: booking._id }
    );

    return NextResponse.json({
      booking: serializeBooking(booking, car),
      car: car ? serializeCar(car) : null,
      conflicts: overlapping.map((c) => ({
        _id: c._id.toString(),
        bookingNumber: c.bookingNumber,
        status: c.status,
        pickupDateTime: (
          c.handover?.actualPickupDateTime ||
          c.approvedSchedule?.pickupDateTime ||
          c.requestedSchedule.pickupDateTime
        ).toISOString(),
        returnDateTime: (
          c.approvedSchedule?.returnDateTime ||
          c.requestedSchedule.returnDateTime
        ).toISOString(),
      })),
    });
  } catch (error) {
    console.error("Admin booking detail error:", error);
    return NextResponse.json(
      { error: "Failed to load booking details." },
      { status: 500 }
    );
  }
}
