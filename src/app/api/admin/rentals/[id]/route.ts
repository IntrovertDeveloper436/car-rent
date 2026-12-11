import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/api-auth";
import {
  getBookingsCollection,
  getCarsCollection,
  getRentalRecordsCollection,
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
    return NextResponse.json({ error: "Invalid rental ID." }, { status: 400 });
  }

  try {
    const bookings = await getBookingsCollection();
    const booking = await bookings.findOne({ _id: bookingId });
    if (!booking) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }

    const cars = await getCarsCollection();
    const car = await cars.findOne({ _id: booking.carId });

    const rentalRecords = await getRentalRecordsCollection();
    const record = await rentalRecords.findOne({ bookingId });

    const expectedEnd = booking.approvedSchedule?.returnDateTime?.getTime() || 0;
    const now = Date.now();
    const isOverdue = Boolean(
      booking.status === "ACTIVE" && expectedEnd && now > expectedEnd
    );
    const overdueHours = isOverdue
      ? Math.ceil((now - expectedEnd) / (1000 * 60 * 60))
      : 0;
    const suggestedLateCharge =
      overdueHours * Number(car?.pricing?.lateReturnCharge || 0);

    return NextResponse.json({
      booking: serializeBooking(booking, car),
      car: car ? serializeCar(car) : null,
      rentalRecord: record
        ? {
            ...record,
            _id: record._id.toString(),
            bookingId: record.bookingId.toString(),
            userId: record.userId.toString(),
            carId: record.carId.toString(),
            handoverAdminId: record.handoverAdminId.toString(),
            returnAdminId: record.returnAdminId?.toString(),
          }
        : null,
      isOverdue,
      overdueHours,
      suggestedLateCharge,
    });
  } catch (error) {
    console.error("Failed to fetch rental details:", error);
    return NextResponse.json(
      { error: "Failed to load rental details." },
      { status: 500 }
    );
  }
}
