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
import {
  RENTAL_FINE_RATES,
  calculateTieredLateReturnFee,
} from "@/lib/rental-fines";
import type { BookingFinesBreakdown } from "@/types/models";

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
    smokingViolation?: boolean;
    drinkAndDriveViolation?: boolean;
    dirtyInteriorViolation?: boolean;
    overspeedMinutes?: number;
    otherDamageCharges?: number;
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

    const lateCalc = calculateTieredLateReturnFee(
      expectedReturn,
      actualReturnDateTime
    );

    const lateDelayCharges =
      body.lateCharges !== undefined
        ? Math.max(0, Number(body.lateCharges) || 0)
        : lateCalc.totalLateFee;

    const smokingFine = body.smokingViolation
      ? RENTAL_FINE_RATES.smokingInsideCar
      : 0;
    const drinkAndDriveFine = body.drinkAndDriveViolation
      ? RENTAL_FINE_RATES.drinkAndDrive
      : 0;
    const dirtyingFine = body.dirtyInteriorViolation
      ? RENTAL_FINE_RATES.dirtyingInterior
      : 0;
    const overspeedMinutes = Math.max(
      0,
      Math.floor(Number(body.overspeedMinutes) || 0)
    );
    const overspeedFine =
      overspeedMinutes * RENTAL_FINE_RATES.overspeedPerMinute;
    const otherDamageCharges = Math.max(
      0,
      Number(body.otherDamageCharges) || 0
    );

    const itemizedFinesTotal =
      smokingFine +
      drinkAndDriveFine +
      dirtyingFine +
      overspeedFine +
      otherDamageCharges;

    const hasViolationFields =
      body.smokingViolation !== undefined ||
      body.drinkAndDriveViolation !== undefined ||
      body.dirtyInteriorViolation !== undefined ||
      body.overspeedMinutes !== undefined ||
      body.otherDamageCharges !== undefined;

    const damageCharges = hasViolationFields
      ? itemizedFinesTotal
      : Math.max(0, Number(body.damageCharges) || 0);

    const finesBreakdown: BookingFinesBreakdown = {
      lateDelayCharges,
      overdueHours: lateCalc.overdueHours,
      smokingFine,
      drinkAndDriveFine,
      dirtyingFine,
      overspeedMinutes,
      overspeedFine,
      otherDamageCharges: hasViolationFields ? otherDamageCharges : damageCharges,
    };

    const additionalCharges = lateDelayCharges + damageCharges;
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
            lateCharges: lateDelayCharges,
            damageCharges,
            finesBreakdown,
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
