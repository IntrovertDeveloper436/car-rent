import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/api-auth";
import { validateUpdateCarInput } from "@/lib/car-validation";
import {
  getBookingsCollection,
  getCarsCollection,
  parseObjectId,
  serializeCar,
} from "@/lib/db-collections";
import { getImageKit, isImageKitConfigured } from "@/lib/imagekit";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdminUser(request);
  if (!authResult.ok) {
    return authResult.response;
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
    return NextResponse.json({ car: serializeCar(car) });
  } catch (error) {
    console.error("Admin get car error:", error);
    return NextResponse.json(
      { error: "Failed to load vehicle." },
      { status: 500 }
    );
  }
}

async function handleUpdateCar(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdminUser(request);
  if (!authResult.ok) {
    return authResult.response;
  }

  const { id } = await params;
  const carId = parseObjectId(id);
  if (!carId) {
    return NextResponse.json({ error: "Invalid car ID." }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  try {
    const cars = await getCarsCollection();
    const existing = await cars.findOne({
      _id: carId,
      isDeleted: { $ne: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Vehicle not found." }, { status: 404 });
    }

    const parsed = validateUpdateCarInput(body, existing);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const nextRegistration =
      parsed.data.registrationNumber || existing.registrationNumber;

    if (nextRegistration !== existing.registrationNumber) {
      const conflict = await cars.findOne({
        registrationNumber: nextRegistration,
        _id: { $ne: carId },
        isDeleted: { $ne: true },
      });
      if (conflict) {
        return NextResponse.json(
          { error: `Registration '${nextRegistration}' is already in use.` },
          { status: 409 }
        );
      }
    }

    const nextImages = parsed.data.images ?? existing.images;
    const nextFileIds = new Set(nextImages.map((img) => img.fileId).filter(Boolean));
    const removedFileIds = existing.images
      .map((img) => img.fileId)
      .filter((fid) => fid && !nextFileIds.has(fid));

    if (removedFileIds.length > 0 && isImageKitConfigured()) {
      const ik = getImageKit();
      await Promise.allSettled(removedFileIds.map((fid) => ik.deleteFile(fid)));
    }

    const updated = await cars.findOneAndUpdate(
      { _id: carId },
      { $set: parsed.data },
      { returnDocument: "after" }
    );

    return NextResponse.json({
      car: updated ? serializeCar(updated) : null,
    });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      return NextResponse.json(
        { error: "Registration number is already in use." },
        { status: 409 }
      );
    }
    console.error("Failed to update car:", error);
    return NextResponse.json(
      { error: "Failed to update vehicle." },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return handleUpdateCar(request, context);
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return handleUpdateCar(request, context);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdminUser(request);
  if (!authResult.ok) {
    return authResult.response;
  }

  const { id } = await params;
  const carId = parseObjectId(id);
  if (!carId) {
    return NextResponse.json({ error: "Invalid car ID." }, { status: 400 });
  }

  try {
    const bookings = await getBookingsCollection();
    const activeCount = await bookings.countDocuments({
      carId,
      status: { $in: ["ACTIVE", "APPROVED"] },
    });

    if (activeCount > 0) {
      return NextResponse.json(
        {
          error:
            "Cannot delete a vehicle with active rentals or approved upcoming bookings.",
        },
        { status: 409 }
      );
    }

    const cars = await getCarsCollection();
    const result = await cars.findOneAndUpdate(
      { _id: carId, isDeleted: { $ne: true } },
      {
        $set: {
          isDeleted: true,
          availabilityStatus: "INACTIVE",
          updatedAt: new Date(),
        },
      },
      { returnDocument: "after" }
    );

    if (!result) {
      return NextResponse.json({ error: "Vehicle not found." }, { status: 404 });
    }

    return NextResponse.json({ deletedId: id, softDeleted: true });
  } catch (error) {
    console.error("Failed to delete car:", error);
    return NextResponse.json(
      { error: "Failed to delete vehicle." },
      { status: 500 }
    );
  }
}
