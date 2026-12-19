import { getDefault12HourPrice } from "@/lib/rental-fines";
import type {
  CarAvailabilityStatus,
  CarCategory,
  CarDocument,
  CarImage,
} from "@/types/models";

export const VALID_CAR_CATEGORIES: CarCategory[] = [
  "HATCHBACK",
  "SEDAN",
  "SUV",
  "MUV",
  "LUXURY",
  "OTHER",
];

export const VALID_CAR_STATUSES: CarAvailabilityStatus[] = [
  "AVAILABLE",
  "MAINTENANCE",
  "INACTIVE",
];

/**
 * Ensures uploaded car images have trimmed metadata and at most one primary image.
 */
export function normalizeCarImages(rawImages: unknown): CarImage[] {
  if (!Array.isArray(rawImages)) return [];

  const cleaned = rawImages
    .filter((img): img is CarImage =>
      Boolean(img && typeof (img as CarImage).url === "string" && (img as CarImage).url.trim())
    )
    .map((img) => ({
      url: img.url.trim(),
      fileId: String(img.fileId || "").trim(),
      isPrimary: Boolean(img.isPrimary),
    }));

  if (cleaned.length === 0) return [];

  const explicitPrimaryIdx = cleaned.findIndex((img) => img.isPrimary);
  const primaryIdx = explicitPrimaryIdx >= 0 ? explicitPrimaryIdx : 0;

  return cleaned.map((img, idx) => ({
    ...img,
    isPrimary: idx === primaryIdx,
  }));
}

type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export function validateCreateCarInput(
  body: Record<string, unknown>
): ValidationResult<Omit<CarDocument, "_id" | "createdAt" | "updatedAt">> {
  const name = String(body.name || "").trim();
  const brand = String(body.brand || "").trim();
  const model = String(body.model || "").trim();
  const year = Number(body.year);
  const registrationNumber = String(body.registrationNumber || "")
    .trim()
    .toUpperCase();
  const category = String(body.category || "SEDAN").toUpperCase() as CarCategory;

  if (!name || !brand || !model || !registrationNumber || Number.isNaN(year)) {
    return {
      ok: false,
      error: "Name, brand, model, year, and registration number are required.",
    };
  }

  const maxYear = new Date().getFullYear() + 2;
  if (!Number.isInteger(year) || year < 1990 || year > maxYear) {
    return {
      ok: false,
      error: `Manufacturing year must be between 1990 and ${maxYear}.`,
    };
  }

  if (!VALID_CAR_CATEGORIES.includes(category)) {
    return { ok: false, error: "Invalid vehicle category." };
  }

  const rawStatus = String(body.availabilityStatus || "AVAILABLE").toUpperCase();
  if (!VALID_CAR_STATUSES.includes(rawStatus as CarAvailabilityStatus)) {
    return { ok: false, error: "Invalid availability status." };
  }
  const availabilityStatus = rawStatus as CarAvailabilityStatus;

  const specs = (body.specifications || {}) as Record<string, unknown>;
  const pricing = (body.pricing || {}) as Record<string, unknown>;
  const pricePerDay = Number(pricing.pricePerDay);

  if (Number.isNaN(pricePerDay) || pricePerDay <= 0) {
    return {
      ok: false,
      error: "Price per day must be greater than zero.",
    };
  }

  return {
    ok: true,
    data: {
      name,
      brand,
      model,
      year,
      registrationNumber,
      category,
      specifications: {
        fuelType: String(specs.fuelType || "Petrol").trim() || "Petrol",
        transmission:
          String(specs.transmission || "Automatic").trim() || "Automatic",
        seatingCapacity: Math.max(1, Number(specs.seatingCapacity) || 5),
        mileage: Math.max(0, Number(specs.mileage) || 0),
        engine: String(specs.engine || "").trim(),
        airConditioning: specs.airConditioning !== false,
      },
      description: String(body.description || "").trim(),
      features: Array.isArray(body.features)
        ? body.features.map((f) => String(f).trim()).filter(Boolean)
        : [],
      pricing: {
        pricePerDay,
        pricePer12Hours:
          Number(pricing.pricePer12Hours) > 0
            ? Number(pricing.pricePer12Hours)
            : getDefault12HourPrice(pricePerDay),
        securityDeposit: Math.max(0, Number(pricing.securityDeposit) || 0),
        extraHourCharge: Math.max(0, Number(pricing.extraHourCharge) || 0),
        lateReturnCharge: Math.max(0, Number(pricing.lateReturnCharge) || 0),
      },
      images: normalizeCarImages(body.images),
      availabilityStatus,
      isDeleted: false,
    },
  };
}

export function validateUpdateCarInput(
  body: Record<string, unknown>,
  existing: CarDocument
): ValidationResult<Partial<CarDocument>> {
  const name =
    typeof body.name === "string"
      ? body.name.trim()
      : existing.name;
  const brand =
    typeof body.brand === "string"
      ? body.brand.trim()
      : existing.brand;
  const model =
    typeof body.model === "string"
      ? body.model.trim()
      : existing.model;

  if (!name || !brand || !model) {
    return { ok: false, error: "Name, brand, and model cannot be empty." };
  }

  let year = existing.year;
  if (body.year !== undefined) {
    year = Number(body.year);
    const maxYear = new Date().getFullYear() + 2;
    if (!Number.isInteger(year) || year < 1990 || year > maxYear) {
      return {
        ok: false,
        error: `Manufacturing year must be between 1990 and ${maxYear}.`,
      };
    }
  }

  const nextRegistration =
    typeof body.registrationNumber === "string"
      ? body.registrationNumber.trim().toUpperCase()
      : existing.registrationNumber;

  if (!nextRegistration) {
    return { ok: false, error: "Registration number cannot be empty." };
  }

  let category = existing.category;
  if (typeof body.category === "string") {
    const candidate = body.category.trim().toUpperCase() as CarCategory;
    if (!VALID_CAR_CATEGORIES.includes(candidate)) {
      return { ok: false, error: "Invalid vehicle category." };
    }
    category = candidate;
  }

  let availabilityStatus = existing.availabilityStatus;
  if (typeof body.availabilityStatus === "string") {
    const candidate = body.availabilityStatus
      .trim()
      .toUpperCase() as CarAvailabilityStatus;
    if (!VALID_CAR_STATUSES.includes(candidate)) {
      return { ok: false, error: "Invalid availability status." };
    }
    availabilityStatus = candidate;
  }

  const specs = (body.specifications || {}) as Record<string, unknown>;
  const pricing = (body.pricing || {}) as Record<string, unknown>;

  let pricePerDay = existing.pricing.pricePerDay;
  if (pricing.pricePerDay !== undefined) {
    pricePerDay = Number(pricing.pricePerDay);
    if (Number.isNaN(pricePerDay) || pricePerDay <= 0) {
      return {
        ok: false,
        error: "Price per day must be greater than zero.",
      };
    }
  }

  const pricePer12Hours =
    pricing.pricePer12Hours !== undefined
      ? Number(pricing.pricePer12Hours) > 0
        ? Number(pricing.pricePer12Hours)
        : getDefault12HourPrice(pricePerDay)
      : existing.pricing.pricePer12Hours || getDefault12HourPrice(pricePerDay);

  const securityDeposit =
    pricing.securityDeposit !== undefined
      ? Math.max(0, Number(pricing.securityDeposit) || 0)
      : existing.pricing.securityDeposit;
  const extraHourCharge =
    pricing.extraHourCharge !== undefined
      ? Math.max(0, Number(pricing.extraHourCharge) || 0)
      : existing.pricing.extraHourCharge;
  const lateReturnCharge =
    pricing.lateReturnCharge !== undefined
      ? Math.max(0, Number(pricing.lateReturnCharge) || 0)
      : existing.pricing.lateReturnCharge;

  return {
    ok: true,
    data: {
      name,
      brand,
      model,
      year,
      registrationNumber: nextRegistration,
      category,
      specifications: {
        fuelType:
          typeof specs.fuelType === "string"
            ? specs.fuelType.trim() || existing.specifications.fuelType
            : existing.specifications.fuelType,
        transmission:
          typeof specs.transmission === "string"
            ? specs.transmission.trim() || existing.specifications.transmission
            : existing.specifications.transmission,
        seatingCapacity:
          specs.seatingCapacity !== undefined
            ? Math.max(1, Number(specs.seatingCapacity) || existing.specifications.seatingCapacity)
            : existing.specifications.seatingCapacity,
        mileage:
          specs.mileage !== undefined
            ? Math.max(0, Number(specs.mileage) || 0)
            : existing.specifications.mileage,
        engine:
          typeof specs.engine === "string"
            ? specs.engine.trim()
            : existing.specifications.engine,
        airConditioning:
          specs.airConditioning !== undefined
            ? Boolean(specs.airConditioning)
            : existing.specifications.airConditioning,
      },
      description:
        typeof body.description === "string"
          ? body.description.trim()
          : existing.description,
      features: Array.isArray(body.features)
        ? body.features.map((f) => String(f).trim()).filter(Boolean)
        : existing.features,
      pricing: {
        pricePerDay,
        pricePer12Hours,
        securityDeposit,
        extraHourCharge,
        lateReturnCharge,
      },
      images: Array.isArray(body.images)
        ? normalizeCarImages(body.images)
        : existing.images,
      availabilityStatus,
      updatedAt: new Date(),
    },
  };
}
