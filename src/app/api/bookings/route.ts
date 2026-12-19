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
  getUsersCollection,
  parseObjectId,
  serializeBooking,
} from "@/lib/db-collections";
import { notifyAdmins } from "@/lib/notification-utils";
import type { RentalDurationType } from "@/types/models";

function formatAgreementDateTime(date: Date): string {
  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function formatAgreementDate(date: Date): string {
  return date.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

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

  const useSavedDetails = Boolean(body.useSavedDetails);
  const agreementAccepted = Boolean(body.agreementAccepted);
  if (!agreementAccepted) {
    return NextResponse.json(
      {
        error:
          "You must read and agree to the Turbo Drive Yourself hire agreement & fine terms before submitting.",
      },
      { status: 400 }
    );
  }

  const savedUser = authResult.dbUser;
  const customer = (body.customerDetails || {}) as Record<string, unknown>;
  const address = (customer.address || {}) as Record<string, unknown>;
  const schedule = (body.requestedSchedule || {}) as Record<string, unknown>;

  const name = String(
    useSavedDetails ? savedUser.name : customer.name || savedUser.name || ""
  ).trim();
  const fatherName = String(
    useSavedDetails
      ? savedUser.fatherName || customer.fatherName || ""
      : customer.fatherName || savedUser.fatherName || ""
  ).trim();
  const email = String(
    useSavedDetails ? savedUser.email : customer.email || savedUser.email || ""
  ).trim();
  const phone = String(
    useSavedDetails ? savedUser.phone : customer.phone || savedUser.phone || ""
  ).trim();

  const rawAadhaar = String(
    useSavedDetails
      ? savedUser.aadhaar?.aadhaarNumber || ""
      : customer.aadhaarNumber || savedUser.aadhaar?.aadhaarNumber || ""
  )
    .replace(/[\s-]+/g, "")
    .trim();
  const aadhaarDocumentUrl = String(
    useSavedDetails
      ? savedUser.aadhaar?.documentUrl || ""
      : customer.aadhaarDocumentUrl || savedUser.aadhaar?.documentUrl || ""
  ).trim();
  const aadhaarFileId = String(
    useSavedDetails
      ? savedUser.aadhaar?.imageKitFileId || ""
      : customer.aadhaarFileId || savedUser.aadhaar?.imageKitFileId || ""
  ).trim();

  const drivingLicenseNumber = String(
    useSavedDetails
      ? savedUser.drivingLicense?.licenseNumber || ""
      : customer.drivingLicenseNumber ||
          savedUser.drivingLicense?.licenseNumber ||
          ""
  )
    .trim()
    .toUpperCase();
  const drivingLicenseDocumentUrl = String(
    useSavedDetails
      ? savedUser.drivingLicense?.documentUrl || ""
      : customer.drivingLicenseDocumentUrl ||
          savedUser.drivingLicense?.documentUrl ||
          ""
  ).trim();
  const drivingLicenseFileId = String(
    useSavedDetails
      ? savedUser.drivingLicense?.imageKitFileId || ""
      : customer.drivingLicenseFileId ||
          savedUser.drivingLicense?.imageKitFileId ||
          ""
  ).trim();

  const street = String(
    useSavedDetails
      ? savedUser.address?.street || ""
      : address.street || savedUser.address?.street || ""
  ).trim();
  const city = String(
    useSavedDetails
      ? savedUser.address?.city || ""
      : address.city || savedUser.address?.city || ""
  ).trim();
  const state = String(
    useSavedDetails
      ? savedUser.address?.state || ""
      : address.state || savedUser.address?.state || ""
  ).trim();
  const pincode = String(
    useSavedDetails
      ? savedUser.address?.pincode || ""
      : address.pincode || savedUser.address?.pincode || ""
  ).trim();

  const requestedDurationType: RentalDurationType =
    String(schedule.durationType || "").toUpperCase() === "12_HOURS"
      ? "12_HOURS"
      : "DAILY";

  const pickupLocation = String(schedule.pickupLocation || "").trim();
  const pickupDateTime = new Date(String(schedule.pickupDateTime || ""));
  const returnDateTime =
    requestedDurationType === "12_HOURS" && !Number.isNaN(pickupDateTime.getTime())
      ? new Date(pickupDateTime.getTime() + 12 * 60 * 60 * 1000)
      : new Date(String(schedule.returnDateTime || ""));

  if (!name || !fatherName || !email || !phone) {
    return NextResponse.json(
      {
        error:
          "Customer full name, S/o (Father's/Guardian's name), email, and phone number are required.",
      },
      { status: 400 }
    );
  }

  if (!/^\d{12}$/.test(rawAadhaar)) {
    return NextResponse.json(
      { error: "Valid 12-digit Aadhaar Card number is compulsory." },
      { status: 400 }
    );
  }

  if (!aadhaarDocumentUrl) {
    return NextResponse.json(
      { error: "Aadhaar Card proof (PDF or Image) is compulsory." },
      { status: 400 }
    );
  }

  if (!drivingLicenseNumber) {
    return NextResponse.json(
      { error: "Driving Licence number is compulsory." },
      { status: 400 }
    );
  }

  if (!drivingLicenseDocumentUrl) {
    return NextResponse.json(
      { error: "Driving Licence proof (PDF or Image) is compulsory." },
      { status: 400 }
    );
  }

  if (!street || !city || !state || !pincode || !pickupLocation) {
    return NextResponse.json(
      {
        error:
          "Complete address (As Per DL: street, city, state, PIN code) and location are required.",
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

    const pricing = calculateBookingPricing(
      car,
      pickupDateTime,
      returnDateTime,
      0,
      0,
      requestedDurationType
    );
    const now = new Date();
    const bookingNumber = generateBookingNumber();
    const addressAsPerDl = `${street}, ${city}, ${state} - ${pincode}`;
    const vehicleName = `${car.brand} ${car.name} (${car.model}, ${car.year})`;

    const bookings = await getBookingsCollection();
    const insertResult = await bookings.insertOne({
      bookingNumber,
      userId: savedUser._id,
      carId: car._id,
      customerDetails: {
        name,
        fatherName,
        email,
        phone,
        address: { street, city, state, pincode },
        aadhaarNumber: rawAadhaar,
        aadhaarDocumentUrl,
        aadhaarFileId,
        drivingLicenseNumber,
        drivingLicenseDocumentUrl,
        drivingLicenseFileId,
      },
      additionalRequirements: String(body.additionalRequirements || "").trim(),
      agreement: {
        accepted: true,
        acceptedAt: now,
        signedName: name,
        fatherName,
        addressAsPerDl,
        dlNumber: drivingLicenseNumber,
        aadhaarNumber: rawAadhaar,
        contactNumber: phone,
        vehicleName,
        registrationNumber: car.registrationNumber,
        pickupLocation,
        fromDateTime: formatAgreementDateTime(pickupDateTime),
        toDateTime: formatAgreementDateTime(returnDateTime),
        agreementDate: formatAgreementDate(now),
      },
      requestedSchedule: {
        pickupDateTime,
        returnDateTime,
        pickupLocation,
        durationType: pricing.durationType,
      },
      pricing,
      status: "PENDING",
      createdAt: now,
      updatedAt: now,
    } as never);

    // Persist verified customer contact & KYC details on user profile so
    // subsequent bookings can reuse them via "Proceed with Same Details".
    const users = await getUsersCollection();
    if (!useSavedDetails) {
      const aadhaarChanged =
        rawAadhaar !== (savedUser.aadhaar?.aadhaarNumber || "");
      const licenseChanged =
        drivingLicenseNumber !== (savedUser.drivingLicense?.licenseNumber || "");

      await users.updateOne(
        { _id: savedUser._id },
        {
          $set: {
            name,
            fatherName,
            phone,
            address: { street, city, state, pincode },
            aadhaar: {
              aadhaarNumber: rawAadhaar,
              documentUrl: aadhaarDocumentUrl,
              imageKitFileId: aadhaarFileId,
              verified: aadhaarChanged
                ? false
                : Boolean(savedUser.aadhaar?.verified),
            },
            drivingLicense: {
              licenseNumber: drivingLicenseNumber,
              documentUrl: drivingLicenseDocumentUrl,
              imageKitFileId: drivingLicenseFileId,
              verified: licenseChanged
                ? false
                : Boolean(savedUser.drivingLicense?.verified),
            },
            updatedAt: now,
          },
        }
      );
    } else if (fatherName && fatherName !== (savedUser.fatherName || "")) {
      await users.updateOne(
        { _id: savedUser._id },
        { $set: { fatherName, updatedAt: now } }
      );
    }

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
