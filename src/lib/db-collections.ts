import { Collection, ObjectId } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getDefault12HourPrice } from "@/lib/rental-fines";
import type {
  BookingDocument,
  CarDocument,
  NotificationDocument,
  PublicBooking,
  PublicCar,
  PublicNotification,
  PublicUser,
  RentalRecordDocument,
  UserDocument,
} from "@/types/models";

const globalForIndexes = globalThis as typeof globalThis & {
  _carRentalIndexesPromise?: Promise<void>;
};

export async function ensureIndexes(): Promise<void> {
  if (!globalForIndexes._carRentalIndexesPromise) {
    globalForIndexes._carRentalIndexesPromise = (async () => {
      const db = await getDatabase();
      await Promise.all([
        db.collection("users").createIndex({ firebaseUid: 1 }, { unique: true }),
        db.collection("users").createIndex({ email: 1 }, { unique: true }),
        db
          .collection("cars")
          .createIndex(
            { registrationNumber: 1 },
            { unique: true, partialFilterExpression: { isDeleted: false } }
          )
          .catch(async (err) => {
            const code =
              err && typeof err === "object" && "code" in err
                ? Number(err.code)
                : 0;
            if (code === 85 || code === 86) {
              await db
                .collection("cars")
                .dropIndex("registrationNumber_1")
                .catch(() => {});
              return db
                .collection("cars")
                .createIndex(
                  { registrationNumber: 1 },
                  {
                    unique: true,
                    partialFilterExpression: { isDeleted: false },
                  }
                );
            }
            console.warn("Non-fatal cars registrationNumber index warning:", err);
          }),
        db.collection("cars").createIndex({ brand: 1 }),
        db.collection("cars").createIndex({ category: 1 }),
        db.collection("cars").createIndex({ availabilityStatus: 1, isDeleted: 1 }),
        db
          .collection("bookings")
          .createIndex({ bookingNumber: 1 }, { unique: true }),
        db.collection("bookings").createIndex({ userId: 1, createdAt: -1 }),
        db.collection("bookings").createIndex({ status: 1, createdAt: -1 }),
        db.collection("bookings").createIndex({
          carId: 1,
          status: 1,
          "approvedSchedule.pickupDateTime": 1,
          "approvedSchedule.returnDateTime": 1,
        }),
        db.collection("rentalRecords").createIndex({ bookingId: 1 }, { unique: true }),
        db.collection("rentalRecords").createIndex({ rentalStatus: 1 }),
        db.collection("notifications").createIndex({ userId: 1, createdAt: -1 }),
      ]);
    })().catch((err) => {
      globalForIndexes._carRentalIndexesPromise = undefined;
      throw err;
    });
  }

  return globalForIndexes._carRentalIndexesPromise;
}

export async function getUsersCollection(): Promise<Collection<UserDocument>> {
  await ensureIndexes();
  const db = await getDatabase();
  return db.collection<UserDocument>("users");
}

export async function getCarsCollection(): Promise<Collection<CarDocument>> {
  await ensureIndexes();
  const db = await getDatabase();
  return db.collection<CarDocument>("cars");
}

export async function getBookingsCollection(): Promise<
  Collection<BookingDocument>
> {
  await ensureIndexes();
  const db = await getDatabase();
  return db.collection<BookingDocument>("bookings");
}

export async function getRentalRecordsCollection(): Promise<
  Collection<RentalRecordDocument>
> {
  await ensureIndexes();
  const db = await getDatabase();
  return db.collection<RentalRecordDocument>("rentalRecords");
}

export async function getNotificationsCollection(): Promise<
  Collection<NotificationDocument>
> {
  await ensureIndexes();
  const db = await getDatabase();
  return db.collection<NotificationDocument>("notifications");
}

export function parseObjectId(id: string): ObjectId | null {
  return ObjectId.isValid(id) ? new ObjectId(id) : null;
}

export function serializeUser(doc: UserDocument): PublicUser {
  return {
    _id: doc._id.toString(),
    firebaseUid: doc.firebaseUid,
    role: doc.role,
    name: doc.name,
    fatherName: doc.fatherName || "",
    email: doc.email,
    phone: doc.phone,
    address: doc.address,
    drivingLicense: doc.drivingLicense,
    aadhaar: doc.aadhaar || {
      aadhaarNumber: "",
      documentUrl: "",
      imageKitFileId: "",
      verified: false,
    },
    profileImage: doc.profileImage,
    accountStatus: doc.accountStatus,
    provider: doc.provider,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function serializeCar(doc: CarDocument): PublicCar {
  return {
    _id: doc._id.toString(),
    name: doc.name,
    brand: doc.brand,
    model: doc.model,
    year: doc.year,
    registrationNumber: doc.registrationNumber,
    category: doc.category,
    specifications: doc.specifications,
    description: doc.description,
    features: doc.features,
    pricing: {
      ...doc.pricing,
      pricePer12Hours:
        doc.pricing.pricePer12Hours && doc.pricing.pricePer12Hours > 0
          ? doc.pricing.pricePer12Hours
          : getDefault12HourPrice(doc.pricing.pricePerDay),
    },
    images: doc.images,
    availabilityStatus: doc.availabilityStatus,
    isDeleted: doc.isDeleted,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function serializeBooking(
  doc: BookingDocument,
  carDoc?: CarDocument | null
): PublicBooking {
  return {
    _id: doc._id.toString(),
    bookingNumber: doc.bookingNumber,
    userId: doc.userId.toString(),
    carId: doc.carId.toString(),
    ...(carDoc
      ? {
          car: {
            _id: carDoc._id.toString(),
            name: carDoc.name,
            brand: carDoc.brand,
            model: carDoc.model,
            year: carDoc.year,
            registrationNumber: carDoc.registrationNumber,
            category: carDoc.category,
            images: carDoc.images,
            pricing: carDoc.pricing,
            specifications: carDoc.specifications,
          },
        }
      : {}),
    customerDetails: doc.customerDetails,
    additionalRequirements: doc.additionalRequirements,
    ...(doc.agreement
      ? {
          agreement: {
            ...doc.agreement,
            acceptedAt: doc.agreement.acceptedAt.toISOString(),
          },
        }
      : {}),
    requestedSchedule: {
      pickupDateTime: doc.requestedSchedule.pickupDateTime.toISOString(),
      returnDateTime: doc.requestedSchedule.returnDateTime.toISOString(),
      pickupLocation: doc.requestedSchedule.pickupLocation,
      durationType: doc.requestedSchedule.durationType,
    },
    ...(doc.approvedSchedule
      ? {
          approvedSchedule: {
            pickupDateTime: doc.approvedSchedule.pickupDateTime.toISOString(),
            returnDateTime: doc.approvedSchedule.returnDateTime.toISOString(),
            pickupLocation: doc.approvedSchedule.pickupLocation,
            durationType: doc.approvedSchedule.durationType,
          },
        }
      : {}),
    pricing: doc.pricing,
    status: doc.status,
    ...(doc.adminDecision
      ? {
          adminDecision: {
            adminId: doc.adminDecision.adminId.toString(),
            decisionDate: doc.adminDecision.decisionDate.toISOString(),
            remarks: doc.adminDecision.remarks,
            rejectionReason: doc.adminDecision.rejectionReason,
          },
        }
      : {}),
    ...(doc.handover
      ? {
          handover: {
            actualPickupDateTime:
              doc.handover.actualPickupDateTime.toISOString(),
            handedOverBy: doc.handover.handedOverBy.toString(),
            vehicleCondition: doc.handover.vehicleCondition,
            remarks: doc.handover.remarks,
          },
        }
      : {}),
    ...(doc.returnDetails
      ? {
          returnDetails: {
            actualReturnDateTime:
              doc.returnDetails.actualReturnDateTime.toISOString(),
            receivedBy: doc.returnDetails.receivedBy.toString(),
            vehicleCondition: doc.returnDetails.vehicleCondition,
            remarks: doc.returnDetails.remarks,
            lateCharges: doc.returnDetails.lateCharges,
            damageCharges: doc.returnDetails.damageCharges,
            ...(doc.returnDetails.finesBreakdown
              ? { finesBreakdown: doc.returnDetails.finesBreakdown }
              : {}),
            finalAmount: doc.returnDetails.finalAmount,
          },
        }
      : {}),
    ...(doc.cancellation
      ? {
          cancellation: {
            cancelledBy: doc.cancellation.cancelledBy,
            reason: doc.cancellation.reason,
            ...(doc.cancellation.isSameDayCancellation !== undefined
              ? {
                  isSameDayCancellation:
                    doc.cancellation.isSameDayCancellation,
                }
              : {}),
            ...(doc.cancellation.cancellationFee !== undefined
              ? { cancellationFee: doc.cancellation.cancellationFee }
              : {}),
            cancelledAt: doc.cancellation.cancelledAt.toISOString(),
          },
        }
      : {}),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function serializeNotification(
  doc: NotificationDocument
): PublicNotification {
  return {
    _id: doc._id.toString(),
    userId: doc.userId.toString(),
    title: doc.title,
    message: doc.message,
    type: doc.type,
    relatedBookingId: doc.relatedBookingId?.toString(),
    isRead: doc.isRead,
    createdAt: doc.createdAt.toISOString(),
  };
}
