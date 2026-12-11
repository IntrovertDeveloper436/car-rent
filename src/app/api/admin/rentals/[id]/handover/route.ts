import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/api-auth";
import {
  getBookingsCollection,
  getCarsCollection,
  getRentalRecordsCollection,
  parseObjectId,
  serializeBooking,
} from "@/lib/db-collections";
import { createNotification } from "@/lib/notification-utils";

export async function PATCH(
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

  let body: {
    actualPickupDateTime?: string;
    vehicleCondition?: string;
    remarks?: string;
  } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const actualPickupDateTime = body.actualPickupDateTime
    ? new Date(body.actualPickupDateTime)
    : new Date();
  if (Number.isNaN(actualPickupDateTime.getTime())) {
    return NextResponse.json(
      { error: "Invalid pickup date/time." },
      { status: 400 }
    );
  }

  try {
    const bookings = await getBookingsCollection();
    const now = new Date();
    const updated = await bookings.findOneAndUpdate(
      { _id: bookingId, status: "APPROVED" },
      {
        $set: {
          status: "ACTIVE",
          handover: {
            actualPickupDateTime,
            handedOverBy: authResult.dbUser._id,
            vehicleCondition:
              body.vehicleCondition?.trim() || "Good condition, fuel full",
            remarks: body.remarks?.trim() || "",
          },
          updatedAt: now,
        },
      },
      { returnDocument: "after" }
    );

    if (!updated) {
      return NextResponse.json(
        { error: "Booking must be in APPROVED status for handover." },
        { status: 409 }
      );
    }

    const rentalRecords = await getRentalRecordsCollection();
    await rentalRecords.updateOne(
      { bookingId: updated._id },
      {
        $setOnInsert: {
          bookingId: updated._id,
          userId: updated.userId,
          carId: updated.carId,
          createdAt: now,
        },
        $set: {
          actualPickupDateTime,
          expectedReturnDateTime:
            updated.approvedSchedule?.returnDateTime ||
            updated.requestedSchedule.returnDateTime,
          rentalStatus: "ACTIVE",
          rentalAmount: updated.pricing.totalAmount,
          additionalCharges: 0,
          finalAmount: updated.pricing.totalAmount,
          handoverAdminId: authResult.dbUser._id,
          updatedAt: now,
        },
      },
      { upsert: true }
    );

    const cars = await getCarsCollection();
    const car = await cars.findOne({ _id: updated.carId });

    await createNotification({
      userId: updated.userId,
      title: "Vehicle Handed Over",
      message: `Your rental ${updated.bookingNumber} is now ACTIVE. Please return by ${updated.approvedSchedule?.returnDateTime.toLocaleString() || "scheduled deadline"}.`,
      type: "RENTAL",
      relatedBookingId: updated._id,
    });

    return NextResponse.json({ booking: serializeBooking(updated, car) });
  } catch (error) {
    console.error("Handover error:", error);
    return NextResponse.json(
      { error: "Failed to record vehicle handover." },
      { status: 500 }
    );
  }
}
