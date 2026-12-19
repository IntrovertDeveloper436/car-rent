import { NextRequest, NextResponse } from "next/server";
import { requireActiveUser } from "@/lib/api-auth";
import { getUsersCollection, serializeUser } from "@/lib/db-collections";

interface ProfilePayload {
  name?: string;
  fatherName?: string;
  phone?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };
  drivingLicense?: {
    licenseNumber?: string;
    documentUrl?: string;
    imageKitFileId?: string;
  };
  aadhaar?: {
    aadhaarNumber?: string;
    documentUrl?: string;
    imageKitFileId?: string;
  };
  profileImage?: {
    url?: string;
    fileId?: string;
  };
}

async function handleProfileUpdate(request: NextRequest) {
  const authResult = await requireActiveUser(request);
  if (!authResult.ok) {
    return authResult.response;
  }

  let body: ProfilePayload;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const current = authResult.dbUser;
  const nextName =
    typeof body.name === "string" && body.name.trim()
      ? body.name.trim()
      : current.name;

  const nextFatherName =
    typeof body.fatherName === "string"
      ? body.fatherName.trim()
      : current.fatherName || "";

  const nextPhone =
    typeof body.phone === "string" ? body.phone.trim() : current.phone;

  const nextAddress = {
    street:
      typeof body.address?.street === "string"
        ? body.address.street.trim()
        : current.address?.street || "",
    city:
      typeof body.address?.city === "string"
        ? body.address.city.trim()
        : current.address?.city || "",
    state:
      typeof body.address?.state === "string"
        ? body.address.state.trim()
        : current.address?.state || "",
    pincode:
      typeof body.address?.pincode === "string"
        ? body.address.pincode.trim()
        : current.address?.pincode || "",
  };

  const licenseChanged =
    typeof body.drivingLicense?.licenseNumber === "string" &&
    body.drivingLicense.licenseNumber.trim() !==
      (current.drivingLicense?.licenseNumber || "");

  const nextDrivingLicense = {
    licenseNumber:
      typeof body.drivingLicense?.licenseNumber === "string"
        ? body.drivingLicense.licenseNumber.trim()
        : current.drivingLicense?.licenseNumber || "",
    documentUrl:
      typeof body.drivingLicense?.documentUrl === "string"
        ? body.drivingLicense.documentUrl.trim()
        : current.drivingLicense?.documentUrl || "",
    imageKitFileId:
      typeof body.drivingLicense?.imageKitFileId === "string"
        ? body.drivingLicense.imageKitFileId.trim()
        : current.drivingLicense?.imageKitFileId || "",
    verified: licenseChanged ? false : Boolean(current.drivingLicense?.verified),
  };

  const rawAadhaarNumber =
    typeof body.aadhaar?.aadhaarNumber === "string"
      ? body.aadhaar.aadhaarNumber.replace(/[\s-]+/g, "").trim()
      : current.aadhaar?.aadhaarNumber || "";

  if (rawAadhaarNumber && !/^\d{12}$/.test(rawAadhaarNumber)) {
    return NextResponse.json(
      { error: "Aadhaar number must be exactly 12 digits." },
      { status: 400 }
    );
  }

  const aadhaarChanged =
    typeof body.aadhaar?.aadhaarNumber === "string" &&
    rawAadhaarNumber !== (current.aadhaar?.aadhaarNumber || "");

  const nextAadhaar = {
    aadhaarNumber: rawAadhaarNumber,
    documentUrl:
      typeof body.aadhaar?.documentUrl === "string"
        ? body.aadhaar.documentUrl.trim()
        : current.aadhaar?.documentUrl || "",
    imageKitFileId:
      typeof body.aadhaar?.imageKitFileId === "string"
        ? body.aadhaar.imageKitFileId.trim()
        : current.aadhaar?.imageKitFileId || "",
    verified: aadhaarChanged ? false : Boolean(current.aadhaar?.verified),
  };

  const nextProfileImage = {
    url:
      typeof body.profileImage?.url === "string"
        ? body.profileImage.url.trim()
        : current.profileImage?.url || "",
    fileId:
      typeof body.profileImage?.fileId === "string"
        ? body.profileImage.fileId.trim()
        : current.profileImage?.fileId || "",
  };

  try {
    const users = await getUsersCollection();
    const updated = await users.findOneAndUpdate(
      { _id: current._id },
      {
        $set: {
          name: nextName,
          fatherName: nextFatherName,
          phone: nextPhone,
          address: nextAddress,
          drivingLicense: nextDrivingLicense,
          aadhaar: nextAadhaar,
          profileImage: nextProfileImage,
          updatedAt: new Date(),
        },
      },
      { returnDocument: "after" }
    );

    if (!updated) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    return NextResponse.json({ user: serializeUser(updated) });
  } catch (error) {
    console.error("Failed to update user profile:", error);
    return NextResponse.json(
      { error: "Failed to update profile." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  return handleProfileUpdate(request);
}

export async function PUT(request: NextRequest) {
  return handleProfileUpdate(request);
}
