import { ClientSession } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/api-auth";
import {
  calculateBookingPricing,
  findOverlappingAllocations,
} from "@/lib/booking-utils";
import {
  getBookingsCollection,
  getCarsCollection,
  parseObjectId,
  serializeBooking,
} from "@/lib/db-collections";
import { getMongoClient } from "@/lib/mongodb";
import { createNotification } from "@/lib/notification-utils";

class ConflictHttpError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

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
    pickupDateTime?: string;
    returnDateTime?: string;
    pickupLocation?: string;
    additionalCharges?: number;
    discount?: number;
    remarks?: string;
  } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const executeApproval = async (session?: ClientSession) => {
    const bookings = await getBookingsCollection();
    const cars = await getCarsCollection();

    const booking = await bookings.findOne(
      { _id: bookingId },
      session ? { session } : undefined
    );

    if (!booking) {
      throw new ConflictHttpError("Booking not found.", 404);
    }
    if (booking.status !== "PENDING") {
      throw new ConflictHttpError(
        `Only PENDING bookings can be approved (current status: ${booking.status}).`,
        409
      );
    }

    const car = await cars.findOne(
      { _id: booking.carId, isDeleted: { $ne: true } },
      session ? { session } : undefined
    );
    if (!car) {
      throw new ConflictHttpError("Assigned vehicle no longer exists.", 404);
    }
    if (car.availabilityStatus !== "AVAILABLE") {
      throw new ConflictHttpError(
        `Vehicle is currently ${car.availabilityStatus} and cannot be approved for rental.`,
        409
      );
    }

    const pickupDateTime = body.pickupDateTime
      ? new Date(body.pickupDateTime)
      : booking.requestedSchedule.pickupDateTime;
    const returnDateTime = body.returnDateTime
      ? new Date(body.returnDateTime)
      : booking.requestedSchedule.returnDateTime;
    const pickupLocation =
      body.pickupLocation?.trim() || booking.requestedSchedule.pickupLocation;

    if (
      Number.isNaN(pickupDateTime.getTime()) ||
      Number.isNaN(returnDateTime.getTime()) ||
      returnDateTime <= pickupDateTime
    ) {
      throw new ConflictHttpError(
        "Approved return date/time must be valid and after pickup date/time.",
        400
      );
    }

    const conflicts = await findOverlappingAllocations(
      car._id,
      pickupDateTime,
      returnDateTime,
      { excludeBookingId: booking._id, session }
    );
    if (conflicts.length > 0) {
      throw new ConflictHttpError(
        `Schedule conflicts with existing booking ${conflicts[0].bookingNumber}.`,
        409
      );
    }

    const additionalCharges = Math.max(0, Number(body.additionalCharges) || 0);
    const discount = Math.max(0, Number(body.discount) || 0);
    const pricing = calculateBookingPricing(
      car,
      pickupDateTime,
      returnDateTime,
      additionalCharges,
      discount,
      booking.requestedSchedule.durationType || booking.pricing?.durationType
    );

    const now = new Date();
    const updated = await bookings.findOneAndUpdate(
      { _id: booking._id, status: "PENDING" },
      {
        $set: {
          status: "APPROVED",
          approvedSchedule: {
            pickupDateTime,
            returnDateTime,
            pickupLocation,
            durationType: pricing.durationType,
          },
          pricing,
          adminDecision: {
            adminId: authResult.dbUser._id,
            decisionDate: now,
            remarks: body.remarks?.trim() || "Approved by administrator.",
          },
          updatedAt: now,
        },
      },
      { returnDocument: "after", ...(session ? { session } : {}) }
    );

    if (!updated) {
      throw new ConflictHttpError(
        "Booking was already updated by another request.",
        409
      );
    }

    return { updated, car };
  };

  try {
    const client = await getMongoClient();
    const session = client.startSession();
    let result: Awaited<ReturnType<typeof executeApproval>>;

    try {
      let txResult: Awaited<ReturnType<typeof executeApproval>> | undefined;
      await session.withTransaction(async () => {
        txResult = await executeApproval(session);
      });
      result = txResult!;
    } catch (txError) {
      // Standalone mongod (non-replica set) does not support multi-doc transactions.
      const msg = txError instanceof Error ? txError.message : "";
      if (
        msg.includes("Transaction numbers are only allowed on a replica set") ||
        msg.includes("replica set")
      ) {
        result = await executeApproval();
      } else {
        throw txError;
      }
    } finally {
      await session.endSession();
    }

    await createNotification({
      userId: result.updated.userId,
      title: "Booking Approved",
      message: `Your booking ${result.updated.bookingNumber} for ${result.car.brand} ${result.car.name} is approved. Return deadline: ${result.updated.approvedSchedule!.returnDateTime.toLocaleString()}.`,
      type: "APPROVAL",
      relatedBookingId: result.updated._id,
    });

    return NextResponse.json({
      booking: serializeBooking(result.updated, result.car),
    });
  } catch (error) {
    if (error instanceof ConflictHttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    console.error("Approve booking error:", error);
    return NextResponse.json(
      { error: "Failed to approve booking." },
      { status: 500 }
    );
  }
}
