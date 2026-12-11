import { ClientSession, ObjectId } from "mongodb";
import { getBookingsCollection } from "@/lib/db-collections";
import type { BookingPricing, CarDocument } from "@/types/models";

/**
 * Computes rental days (minimum 1 day, rounded up per 24h window)
 * and backend-authoritative pricing from the car document.
 */
export function calculateBookingPricing(
  car: CarDocument,
  pickupDateTime: Date,
  returnDateTime: Date,
  additionalCharges = 0,
  discount = 0
): BookingPricing {
  const diffMs = Math.max(0, returnDateTime.getTime() - pickupDateTime.getTime());
  const rentalDays = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  const pricePerDay = Number(car.pricing?.pricePerDay || 0);
  const securityDeposit = Number(car.pricing?.securityDeposit || 0);
  const baseAmount = rentalDays * pricePerDay;
  const totalAmount = Math.max(
    0,
    baseAmount + securityDeposit + additionalCharges - discount
  );

  return {
    pricePerDay,
    rentalDays,
    baseAmount,
    securityDeposit,
    additionalCharges,
    discount,
    totalAmount,
  };
}

/**
 * Generates a unique human-readable booking number (e.g. BK-20261211-4821).
 */
export function generateBookingNumber(): string {
  const now = new Date();
  const datePart = [
    now.getUTCFullYear(),
    String(now.getUTCMonth() + 1).padStart(2, "0"),
    String(now.getUTCDate()).padStart(2, "0"),
  ].join("");
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `BK-${datePart}-${randomPart}`;
}

/**
 * Checks whether any APPROVED or ACTIVE booking overlaps the requested window
 * for a given car. Two ranges overlap when existingStart < requestedEnd && existingEnd > requestedStart.
 */
export async function findOverlappingAllocations(
  carId: ObjectId,
  requestedStart: Date,
  requestedEnd: Date,
  options?: {
    excludeBookingId?: ObjectId;
    session?: ClientSession;
  }
) {
  const bookings = await getBookingsCollection();

  const filter: Record<string, unknown> = {
    carId,
    ...(options?.excludeBookingId
      ? { _id: { $ne: options.excludeBookingId } }
      : {}),
    $or: [
      {
        status: "APPROVED",
        "approvedSchedule.pickupDateTime": { $lt: requestedEnd },
        "approvedSchedule.returnDateTime": { $gt: requestedStart },
      },
      {
        status: "ACTIVE",
        "handover.actualPickupDateTime": { $lt: requestedEnd },
        "approvedSchedule.returnDateTime": { $gt: requestedStart },
      },
    ],
  };

  return bookings
    .find(filter, options?.session ? { session: options.session } : undefined)
    .toArray();
}

/**
 * Finds all car IDs that have an overlapping APPROVED or ACTIVE allocation
 * during [requestedStart, requestedEnd].
 */
export async function findUnavailableCarIds(
  requestedStart: Date,
  requestedEnd: Date
): Promise<ObjectId[]> {
  const bookings = await getBookingsCollection();

  const overlapping = await bookings
    .find(
      {
        $or: [
          {
            status: "APPROVED",
            "approvedSchedule.pickupDateTime": { $lt: requestedEnd },
            "approvedSchedule.returnDateTime": { $gt: requestedStart },
          },
          {
            status: "ACTIVE",
            "handover.actualPickupDateTime": { $lt: requestedEnd },
            "approvedSchedule.returnDateTime": { $gt: requestedStart },
          },
        ],
      },
      { projection: { carId: 1 } }
    )
    .toArray();

  return overlapping.map((doc) => doc.carId);
}
