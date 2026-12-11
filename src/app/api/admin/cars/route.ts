import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/api-auth";
import { validateCreateCarInput } from "@/lib/car-validation";
import { getCarsCollection, serializeCar } from "@/lib/db-collections";
import {
  buildPaginationMeta,
  escapeRegex,
  parsePaginationParams,
} from "@/lib/pagination";

export async function GET(request: NextRequest) {
  const authResult = await requireAdminUser(request);
  if (!authResult.ok) {
    return authResult.response;
  }

  const { searchParams } = request.nextUrl;
  const q = searchParams.get("q")?.trim();
  const category = searchParams.get("category")?.trim().toUpperCase();
  const status = searchParams.get("status")?.trim().toUpperCase();
  const { page, limit, skip } = parsePaginationParams(searchParams, 12, 50);

  const filter: Record<string, unknown> = { isDeleted: { $ne: true } };
  if (q) {
    const regex = new RegExp(escapeRegex(q), "i");
    filter.$or = [
      { name: regex },
      { brand: regex },
      { model: regex },
      { registrationNumber: regex },
    ];
  }
  if (category && category !== "ALL") {
    filter.category = category;
  }
  if (status && status !== "ALL") {
    filter.availabilityStatus = status;
  }

  try {
    const cars = await getCarsCollection();
    const [total, docs] = await Promise.all([
      cars.countDocuments(filter),
      cars.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).toArray(),
    ]);

    return NextResponse.json({
      cars: docs.map(serializeCar),
      pagination: buildPaginationMeta(total, page, limit),
    });
  } catch (error) {
    console.error("Admin fetch cars error:", error);
    return NextResponse.json(
      { error: "Failed to fetch vehicles." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const authResult = await requireAdminUser(request);
  if (!authResult.ok) {
    return authResult.response;
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = validateCreateCarInput(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const now = new Date();

  try {
    const cars = await getCarsCollection();
    const duplicate = await cars.findOne({
      registrationNumber: parsed.data.registrationNumber,
      isDeleted: { $ne: true },
    });

    if (duplicate) {
      return NextResponse.json(
        {
          error: `Registration number '${parsed.data.registrationNumber}' already exists.`,
        },
        { status: 409 }
      );
    }

    const insertResult = await cars.insertOne({
      ...parsed.data,
      createdAt: now,
      updatedAt: now,
    } as never);

    const created = await cars.findOne({ _id: insertResult.insertedId });
    return NextResponse.json(
      { car: created ? serializeCar(created) : null },
      { status: 201 }
    );
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      return NextResponse.json(
        {
          error: `Registration number '${parsed.data.registrationNumber}' already exists.`,
        },
        { status: 409 }
      );
    }
    console.error("Failed to create car:", error);
    return NextResponse.json(
      { error: "Failed to create vehicle." },
      { status: 500 }
    );
  }
}
