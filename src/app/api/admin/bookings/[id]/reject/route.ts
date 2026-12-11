import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/api-auth";
import {
  getBookingsCollection,
  getCarsCollection,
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

  let body: { rejectionReason?: string; remarks?: string } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const rejectionReason = body.rejectionReason?.trim();
  if (!rejectionReason) {
    return NextResponse.json(
      { error: "Rejection reason is required." },
      { status: 400 }
    );
  }

  try {
    const bookings = await getBookingsCollection();
    const now = new Date();
    const updated = await bookings.findOneAndUpdate(
      { _id: bookingId, status: "PENDING" },
      {
        $set: {
          status: "REJECTED",
          adminDecision: {
            adminId: authResult.dbUser._id,
            decisionDate: now,
            remarks: body.remarks?.trim() || "",
            rejectionReason,
          },
          updatedAt: now,
        },
      },
      { returnDocument: "after" }
    );

    if (!updated) {
      return NextResponse.json(
        { error: "Booking not found or no longer in PENDING status." },
        { status: 409 }
      );
    }

    const cars = await getCarsCollection();
    const car = await cars.findOne({ _id: updated.carId });

    await createNotification({
      userId: updated.userId,
      title: "Booking Rejected",
      message: `Your booking ${updated.bookingNumber} was rejected: ${rejectionReason}`,
      type: "REJECTION",
      relatedBookingId: updated._id,
    });

    return NextResponse.json({ booking: serializeBooking(updated, car) });
  } catch (error) {
    console.error("Reject booking error:", error);
    return NextResponse.json(
      { error: "Failed to reject booking." },
      { status: 500 }
    );
  }
}
