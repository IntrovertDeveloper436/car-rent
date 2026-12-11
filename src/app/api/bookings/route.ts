import { NextRequest, NextResponse } from "next/server";
import { requireActiveUser } from "@/lib/api-auth";
import {
  calculateBookingPricing,
  findOverlappingAllocations,
  generateBookingNumber,
} from "@/lib/booking-utils";
import {
  getBookingsCollection,
  getCarsCollection,
  parseObjectId,
  serializeBooking,
} from "@/lib/db-collections";
import { notifyAdmins } from "@/lib/notification-utils";

export async function POST(request: NextRequest) {
  const authResult = await requireActiveUser(request);
  if (!authResult.ok) {
    return authResult.response;
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const carId = parseObjectId(String(body.carId || ""));
  if (!carId) {
    return NextResponse.json({ error: "Valid carId is required." }, { status: 400 });
  }

  const customer = (body.customerDetails || {}) as Record<string, unknown>;
  const address = (customer.address || {}) as Record<string, unknown>;
  const schedule = (body.requestedSchedule || {}) as Record<string, unknown>;

  const name = String(customer.name || authResult.dbUser.name || "").trim();
  const email = String(customer.email || authResult.dbUser.email || "").trim();
  const phone = String(customer.phone || authResult.dbUser.phone || "").trim();
  const drivingLicenseNumber = String(
    customer.drivingLicenseNumber ||
      authResult.dbUser.drivingLicense?.licenseNumber ||
      ""
  ).trim();
  const drivingLicenseDocumentUrl = String(
    customer.drivingLicenseDocumentUrl ||
      authResult.dbUser.drivingLicense?.documentUrl ||
      ""
  ).trim();

  const street = String(address.street || "").trim();
  const city = String(address.city || "").trim();
  const state = String(address.state || "").trim();
  const pincode = String(address.pincode || "").trim();

  const pickupLocation = String(schedule.pickupLocation || "").trim();
  const pickupDateTime = new Date(String(schedule.pickupDateTime || ""));
  const returnDateTime = new Date(String(schedule.returnDateTime || ""));

  if (!name || !email || !phone || !drivingLicenseNumber) {
    return NextResponse.json(
      {
        error:
          "Customer name, email, phone number, and driving licence number are required.",
      },
      { status: 400 }
    );
  }

  if (!street || !city || !state || !pincode || !pickupLocation) {
    return NextResponse.json(
      {
        error:
          "Complete address (street, city, state, PIN code) and pickup location are required.",
      },
      { status: 400 }
    );
  }

  if (
    Number.isNaN(pickupDateTime.getTime()) ||
    Number.isNaN(returnDateTime.getTime())
  ) {
    return NextResponse.json(
      { error: "Valid pickup and return dates/times are required." },
      { status: 400 }
    );
  }

  if (returnDateTime <= pickupDateTime) {
    return NextResponse.json(
      { error: "Return date/time must be after pickup date/time." },
      { status: 400 }
    );
  }

  try {
    const cars = await getCarsCollection();
    const car = await cars.findOne({ _id: carId, isDeleted: { $ne: true } });

    if (!car) {
      return NextResponse.json({ error: "Vehicle not found." }, { status: 404 });
    }

    if (car.availabilityStatus !== "AVAILABLE") {
      return NextResponse.json(
        {
          error: `Vehicle is currently ${car.availabilityStatus} and cannot be booked.`,
        },
        { status: 409 }
      );
    }

    const overlaps = await findOverlappingAllocations(
      carId,
      pickupDateTime,
      returnDateTime
    );
    if (overlaps.length > 0) {
      return NextResponse.json(
        {
          error:
            "This vehicle already has an approved or active rental overlapping your requested dates.",
        },
        { status: 409 }
      );
    }

    const pricing = calculateBookingPricing(car, pickupDateTime, returnDateTime);
    const now = new Date();
    const bookingNumber = generateBookingNumber();

    const bookings = await getBookingsCollection();
    const insertResult = await bookings.insertOne({
      bookingNumber,
      userId: authResult.dbUser._id,
      carId: car._id,
      customerDetails: {
        name,
        email,
        phone,
        address: { street, city, state, pincode },
        drivingLicenseNumber,
        drivingLicenseDocumentUrl,
      },
      additionalRequirements: String(body.additionalRequirements || "").trim(),
      requestedSchedule: {
        pickupDateTime,
        returnDateTime,
        pickupLocation,
      },
      pricing,
      status: "PENDING",
      createdAt: now,
      updatedAt: now,
    } as never);

    const created = await bookings.findOne({ _id: insertResult.insertedId });

    await notifyAdmins({
      title: "New Booking Request",
      message: `${name} requested ${car.brand} ${car.name} (${bookingNumber}).`,
      type: "BOOKING",
      relatedBookingId: insertResult.insertedId,
    });

    return NextResponse.json(
      { booking: created ? serializeBooking(created, car) : null },
      { status: 201 }
    );
  } catch (error) {
    console.error("Booking creation error:", error);
    return NextResponse.json(
      { error: "Failed to submit booking request." },
      { status: 500 }
    );
  }
}
