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
    actualReturnDateTime?: string;
    vehicleCondition?: string;
    remarks?: string;
    lateCharges?: number;
    damageCharges?: number;
  } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const actualReturnDateTime = body.actualReturnDateTime
    ? new Date(body.actualReturnDateTime)
    : new Date();
  if (Number.isNaN(actualReturnDateTime.getTime())) {
    return NextResponse.json(
      { error: "Invalid return date/time." },
      { status: 400 }
    );
  }

  try {
    const bookings = await getBookingsCollection();
    const existing = await bookings.findOne({ _id: bookingId });
    if (!existing) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }
    if (existing.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "Only ACTIVE rentals can be marked as returned." },
        { status: 409 }
      );
    }

    const cars = await getCarsCollection();
    const car = await cars.findOne({ _id: existing.carId });

    const expectedReturn =
      existing.approvedSchedule?.returnDateTime ||
      existing.requestedSchedule.returnDateTime;

    const overdueHours =
      actualReturnDateTime > expectedReturn
        ? Math.ceil(
            (actualReturnDateTime.getTime() - expectedReturn.getTime()) /
              (1000 * 60 * 60)
          )
        : 0;

    const lateCharges =
      body.lateCharges !== undefined
        ? Math.max(0, Number(body.lateCharges) || 0)
        : overdueHours * Number(car?.pricing?.lateReturnCharge || 0);
    const damageCharges = Math.max(0, Number(body.damageCharges) || 0);
    const additionalCharges = lateCharges + damageCharges;
    const finalAmount = existing.pricing.totalAmount + additionalCharges;

    const now = new Date();
    const updated = await bookings.findOneAndUpdate(
      { _id: bookingId, status: "ACTIVE" },
      {
        $set: {
          status: "COMPLETED",
          returnDetails: {
            actualReturnDateTime,
            receivedBy: authResult.dbUser._id,
            vehicleCondition:
              body.vehicleCondition?.trim() || "Returned in good condition",
            remarks: body.remarks?.trim() || "",
            lateCharges,
            damageCharges,
            finalAmount,
          },
          updatedAt: now,
        },
      },
      { returnDocument: "after" }
    );

    if (!updated) {
      return NextResponse.json(
        { error: "Rental status changed before return was recorded." },
        { status: 409 }
      );
    }

    const rentalRecords = await getRentalRecordsCollection();
    await rentalRecords.updateOne(
      { bookingId: updated._id },
      {
        $set: {
          actualReturnDateTime,
          rentalStatus: "COMPLETED",
          additionalCharges,
          finalAmount,
          returnAdminId: authResult.dbUser._id,
          updatedAt: now,
        },
      }
    );

    await createNotification({
      userId: updated.userId,
      title: "Rental Completed",
      message: `Vehicle returned for booking ${updated.bookingNumber}. Final amount: ₹${finalAmount.toLocaleString("en-IN")}.`,
      type: "RETURN",
      relatedBookingId: updated._id,
    });

    return NextResponse.json({ booking: serializeBooking(updated, car) });
  } catch (error) {
    console.error("Return recording error:", error);
    return NextResponse.json(
      { error: "Failed to record vehicle return." },
      { status: 500 }
    );
  }
}
