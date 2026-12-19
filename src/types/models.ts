import { ObjectId } from "mongodb";

export type UserRole = "CUSTOMER" | "ADMIN";
export type AccountStatus = "ACTIVE" | "SUSPENDED";

export interface Address {
  street: string;
  city: string;
  state: string;
  pincode: string;
}

export interface DrivingLicense {
  licenseNumber: string;
  documentUrl: string;
  imageKitFileId: string;
  verified: boolean;
}

export interface AadhaarDetails {
  aadhaarNumber: string;
  documentUrl: string;
  imageKitFileId: string;
  verified: boolean;
}

export interface StoredImage {
  url: string;
  fileId: string;
}

export interface UserDocument {
  _id: ObjectId;
  firebaseUid: string;
  role: UserRole;
  name: string;
  fatherName?: string;
  email: string;
  passwordHash?: string;
  phone: string;
  address: Address;
  drivingLicense: DrivingLicense;
  aadhaar?: AadhaarDetails;
  profileImage: StoredImage;
  accountStatus: AccountStatus;
  provider?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface PublicUser {
  _id: string;
  firebaseUid: string;
  role: UserRole;
  name: string;
  fatherName?: string;
  email: string;
  phone: string;
  address: Address;
  drivingLicense: DrivingLicense;
  aadhaar?: AadhaarDetails;
  profileImage: StoredImage;
  accountStatus: AccountStatus;
  provider?: string;
  createdAt: string;
  updatedAt: string;
}

export type CarCategory =
  | "HATCHBACK"
  | "SEDAN"
  | "SUV"
  | "MUV"
  | "LUXURY"
  | "OTHER";

export type CarAvailabilityStatus = "AVAILABLE" | "MAINTENANCE" | "INACTIVE";

export interface CarImage {
  url: string;
  fileId: string;
  isPrimary: boolean;
}

export interface CarSpecifications {
  fuelType: string;
  transmission: string;
  seatingCapacity: number;
  mileage: number;
  engine: string;
  airConditioning: boolean;
}

export interface CarPricing {
  pricePerDay: number;
  pricePer12Hours?: number;
  securityDeposit: number;
  extraHourCharge: number;
  lateReturnCharge: number;
}

export interface CarDocument {
  _id: ObjectId;
  name: string;
  brand: string;
  model: string;
  year: number;
  registrationNumber: string;
  category: CarCategory;
  specifications: CarSpecifications;
  description: string;
  features: string[];
  pricing: CarPricing;
  images: CarImage[];
  availabilityStatus: CarAvailabilityStatus;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface PublicCar {
  _id: string;
  name: string;
  brand: string;
  model: string;
  year: number;
  registrationNumber: string;
  category: CarCategory;
  specifications: CarSpecifications;
  description: string;
  features: string[];
  pricing: CarPricing;
  images: CarImage[];
  availabilityStatus: CarAvailabilityStatus;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export type BookingStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "ACTIVE"
  | "COMPLETED"
  | "CANCELLED";

export type RentalDurationType = "12_HOURS" | "DAILY";

export interface BookingCustomerDetails {
  name: string;
  fatherName?: string;
  email: string;
  phone: string;
  address: Address;
  aadhaarNumber?: string;
  aadhaarDocumentUrl?: string;
  aadhaarFileId?: string;
  drivingLicenseNumber: string;
  drivingLicenseDocumentUrl: string;
  drivingLicenseFileId?: string;
}

export interface BookingAgreement {
  accepted: boolean;
  acceptedAt: Date;
  signedName: string;
  fatherName: string;
  addressAsPerDl: string;
  dlNumber: string;
  aadhaarNumber: string;
  contactNumber: string;
  vehicleName: string;
  registrationNumber: string;
  pickupLocation: string;
  fromDateTime: string;
  toDateTime: string;
  agreementDate: string;
}

export interface PublicBookingAgreement {
  accepted: boolean;
  acceptedAt: string;
  signedName: string;
  fatherName: string;
  addressAsPerDl: string;
  dlNumber: string;
  aadhaarNumber: string;
  contactNumber: string;
  vehicleName: string;
  registrationNumber: string;
  pickupLocation: string;
  fromDateTime: string;
  toDateTime: string;
  agreementDate: string;
}

export interface BookingFinesBreakdown {
  lateDelayCharges: number;
  overdueHours: number;
  smokingFine: number;
  drinkAndDriveFine: number;
  dirtyingFine: number;
  overspeedMinutes: number;
  overspeedFine: number;
  otherDamageCharges: number;
}

export interface BookingSchedule {
  pickupDateTime: Date;
  returnDateTime: Date;
  pickupLocation: string;
  durationType?: RentalDurationType;
}

export interface PublicBookingSchedule {
  pickupDateTime: string;
  returnDateTime: string;
  pickupLocation: string;
  durationType?: RentalDurationType;
}

export interface BookingPricing {
  durationType?: RentalDurationType;
  pricePerDay: number;
  pricePer12Hours?: number;
  rentalDays: number;
  rentalHours?: number;
  baseAmount: number;
  securityDeposit: number;
  additionalCharges: number;
  discount: number;
  totalAmount: number;
}

export interface BookingDocument {
  _id: ObjectId;
  bookingNumber: string;
  userId: ObjectId;
  carId: ObjectId;
  customerDetails: BookingCustomerDetails;
  additionalRequirements?: string;
  agreement?: BookingAgreement;
  requestedSchedule: BookingSchedule;
  approvedSchedule?: BookingSchedule;
  pricing: BookingPricing;
  status: BookingStatus;
  adminDecision?: {
    adminId: ObjectId;
    decisionDate: Date;
    remarks: string;
    rejectionReason?: string;
  };
  handover?: {
    actualPickupDateTime: Date;
    handedOverBy: ObjectId;
    vehicleCondition: string;
    remarks: string;
  };
  returnDetails?: {
    actualReturnDateTime: Date;
    receivedBy: ObjectId;
    vehicleCondition: string;
    remarks: string;
    lateCharges: number;
    damageCharges: number;
    finesBreakdown?: BookingFinesBreakdown;
    finalAmount: number;
  };
  cancellation?: {
    cancelledBy: "CUSTOMER" | "ADMIN";
    reason: string;
    isSameDayCancellation?: boolean;
    cancellationFee?: number;
    cancelledAt: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface PublicBooking {
  _id: string;
  bookingNumber: string;
  userId: string;
  carId: string;
  car?: Pick<
    PublicCar,
    | "_id"
    | "name"
    | "brand"
    | "model"
    | "year"
    | "registrationNumber"
    | "category"
    | "images"
    | "pricing"
    | "specifications"
  >;
  customerDetails: BookingCustomerDetails;
  additionalRequirements?: string;
  agreement?: PublicBookingAgreement;
  requestedSchedule: PublicBookingSchedule;
  approvedSchedule?: PublicBookingSchedule;
  pricing: BookingPricing;
  status: BookingStatus;
  adminDecision?: {
    adminId: string;
    decisionDate: string;
    remarks: string;
    rejectionReason?: string;
  };
  handover?: {
    actualPickupDateTime: string;
    handedOverBy: string;
    vehicleCondition: string;
    remarks: string;
  };
  returnDetails?: {
    actualReturnDateTime: string;
    receivedBy: string;
    vehicleCondition: string;
    remarks: string;
    lateCharges: number;
    damageCharges: number;
    finesBreakdown?: BookingFinesBreakdown;
    finalAmount: number;
  };
  cancellation?: {
    cancelledBy: "CUSTOMER" | "ADMIN";
    reason: string;
    isSameDayCancellation?: boolean;
    cancellationFee?: number;
    cancelledAt: string;
  };
  createdAt: string;
  updatedAt: string;
}

export type RentalStatus = "ACTIVE" | "OVERDUE" | "COMPLETED";

export interface RentalRecordDocument {
  _id: ObjectId;
  bookingId: ObjectId;
  userId: ObjectId;
  carId: ObjectId;
  actualPickupDateTime: Date;
  expectedReturnDateTime: Date;
  actualReturnDateTime?: Date;
  rentalStatus: RentalStatus;
  rentalAmount: number;
  additionalCharges: number;
  finalAmount: number;
  handoverAdminId: ObjectId;
  returnAdminId?: ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type NotificationType =
  | "BOOKING"
  | "APPROVAL"
  | "REJECTION"
  | "RENTAL"
  | "RETURN"
  | "SYSTEM";

export interface NotificationDocument {
  _id: ObjectId;
  userId: ObjectId;
  title: string;
  message: string;
  type: NotificationType;
  relatedBookingId?: ObjectId;
  isRead: boolean;
  createdAt: Date;
}

export interface PublicNotification {
  _id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  relatedBookingId?: string;
  isRead: boolean;
  createdAt: string;
}
