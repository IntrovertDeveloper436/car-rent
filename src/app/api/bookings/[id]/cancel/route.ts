import { NextRequest, NextResponse } from "next/server";
import { requireActiveUser } from "@/lib/api-auth";
import {
  getBookingsCollection,
  getCarsCollection,
  parseObjectId,
  serializeBooking,
} from "@/lib/db-collections";
import { notifyAdmins } from "@/lib/notification-utils";

export async function PATCH(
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

  let body: { reason?: string } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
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
        { error: "Not authorized to cancel this booking." },
        { status: 403 }
      );
    }

    if (booking.status !== "PENDING" && booking.status !== "APPROVED") {
      return NextResponse.json(
        {
          error: `Bookings with status '${booking.status}' cannot be cancelled.`,
        },
        { status: 409 }
      );
    }

    const updated = await bookings.findOneAndUpdate(
      { _id: bookingId, status: { $in: ["PENDING", "APPROVED"] } },
      {
        $set: {
          status: "CANCELLED",
          cancellation: {
            cancelledBy: isAdmin && !isOwner ? "ADMIN" : "CUSTOMER",
            reason: body.reason?.trim() || "Cancelled by customer",
            cancelledAt: new Date(),
          },
          updatedAt: new Date(),
        },
      },
      { returnDocument: "after" }
    );

    if (!updated) {
      return NextResponse.json(
        { error: "Booking status changed before cancellation." },
        { status: 409 }
      );
    }

    if (isOwner) {
      await notifyAdmins({
        title: "Booking Cancelled",
        message: `${booking.customerDetails.name} cancelled booking ${booking.bookingNumber}.`,
        type: "BOOKING",
        relatedBookingId: booking._id,
      });
    }

    const cars = await getCarsCollection();
    const car = await cars.findOne({ _id: updated.carId });

    return NextResponse.json({ booking: serializeBooking(updated, car) });
  } catch (error) {
    console.error("Failed to cancel booking:", error);
    return NextResponse.json(
      { error: "Failed to cancel booking." },
      { status: 500 }
    );
  }
}
