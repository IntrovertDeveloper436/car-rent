import { NextRequest, NextResponse } from "next/server";
import {
  getBookingsCollection,
  getCarsCollection,
  parseObjectId,
  serializeCar,
} from "@/lib/db-collections";
import { isMongoConfigured } from "@/lib/mongodb";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  void request.headers.get("accept");

  if (!isMongoConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured." },
      { status: 503 }
    );
  }

  const { id } = await params;
  const carId = parseObjectId(id);
  if (!carId) {
    return NextResponse.json({ error: "Invalid car ID." }, { status: 400 });
  }

  try {
    const cars = await getCarsCollection();
    const car = await cars.findOne({ _id: carId, isDeleted: { $ne: true } });

    if (!car) {
      return NextResponse.json({ error: "Vehicle not found." }, { status: 404 });
    }

    const bookings = await getBookingsCollection();
    const activeAllocations = await bookings
      .find(
        {
          carId,
          status: { $in: ["APPROVED", "ACTIVE"] },
        },
        {
          projection: {
            status: 1,
            approvedSchedule: 1,
            handover: 1,
          },
        }
      )
      .sort({ "approvedSchedule.pickupDateTime": 1 })
      .toArray();

    const bookedRanges = activeAllocations
      .filter((b) => b.approvedSchedule)
      .map((b) => ({
        status: b.status,
        start: (
          b.handover?.actualPickupDateTime ||
          b.approvedSchedule!.pickupDateTime
        ).toISOString(),
        end: b.approvedSchedule!.returnDateTime.toISOString(),
      }));

    return NextResponse.json({
      car: serializeCar(car),
      bookedRanges,
    });
  } catch (error) {
    console.error("Failed to fetch car details:", error);
    return NextResponse.json(
      { error: "Failed to load vehicle details." },
      { status: 500 }
    );
  }
}
