import { ClientSession, ObjectId } from "mongodb";
import { getBookingsCollection } from "@/lib/db-collections";
import { getDefault12HourPrice } from "@/lib/rental-fines";
import type {
  BookingPricing,
  CarDocument,
  RentalDurationType,
} from "@/types/models";

/**
 * Computes pricing for either a 12-hour package (when durationType === "12_HOURS"
 * and window is <= 12 hours + 5m grace) or daily (24h-rounded) rentals.
 */
export function calculateBookingPricing(
  car: CarDocument,
  pickupDateTime: Date,
  returnDateTime: Date,
  additionalCharges = 0,
  discount = 0,
  requestedDurationType?: RentalDurationType
): BookingPricing {
  const diffMs = Math.max(0, returnDateTime.getTime() - pickupDateTime.getTime());
  const diffHours = diffMs / (1000 * 60 * 60);
  const pricePerDay = Number(car.pricing?.pricePerDay || 0);
  const pricePer12Hours =
    Number(car.pricing?.pricePer12Hours || 0) > 0
      ? Number(car.pricing?.pricePer12Hours)
      : getDefault12HourPrice(pricePerDay);
  const securityDeposit = Number(car.pricing?.securityDeposit || 0);

  const is12Hours =
    requestedDurationType === "12_HOURS" && diffHours > 0 && diffHours <= 12.1;

  const durationType: RentalDurationType = is12Hours ? "12_HOURS" : "DAILY";
  const rentalDays = is12Hours
    ? 1
    : Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  const rentalHours = is12Hours ? 12 : rentalDays * 24;
  const baseAmount = is12Hours ? pricePer12Hours : rentalDays * pricePerDay;
  const totalAmount = Math.max(
    0,
    baseAmount + securityDeposit + additionalCharges - discount
  );

  return {
    durationType,
    pricePerDay,
    pricePer12Hours,
    rentalDays,
    rentalHours,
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
