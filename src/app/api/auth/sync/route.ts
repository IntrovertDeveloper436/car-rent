import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/api-auth";
import { getUsersCollection, serializeUser } from "@/lib/db-collections";
import { isMongoConfigured } from "@/lib/mongodb";
import type { UserRole } from "@/types/models";

function isBootstrapAdminEmail(email: string): boolean {
  const raw = process.env.ADMIN_BOOTSTRAP_EMAILS || "";
  const list = raw
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.toLowerCase());
}

export async function POST(request: NextRequest) {
  const authResult = await requireFirebaseUser(request);
  if (!authResult.ok) {
    return authResult.response;
  }

  if (!isMongoConfigured()) {
    return NextResponse.json(
      { error: "MONGODB_URI is not configured in .env.local." },
      { status: 503 }
    );
  }

  let body: {
    name?: string;
    displayName?: string;
    phone?: string;
    photoURL?: string | null;
  } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const { user } = authResult;
  const email = (user.email || "").trim().toLowerCase();
  const now = new Date();
  const provider =
    user.firebase?.sign_in_provider === "google.com" ? "google" : "password";

  const requestedName =
    body.name?.trim() ||
    body.displayName?.trim() ||
    user.name ||
    email.split("@")[0] ||
    "Customer";

  const requestedPhone = body.phone?.trim() || "";
  const photoUrl = body.photoURL ?? user.picture ?? "";

  try {
    const users = await getUsersCollection();
    const existing = await users.findOne({ firebaseUid: user.uid });

    const bootstrapAdmin = email ? isBootstrapAdminEmail(email) : false;
    const role: UserRole =
      existing?.role === "ADMIN" || bootstrapAdmin ? "ADMIN" : "CUSTOMER";

    if (existing) {
      const updateSet: Record<string, unknown> = {
        email: email || existing.email,
        provider,
        updatedAt: now,
      };
      if (body.name?.trim() || body.displayName?.trim()) {
        updateSet.name = requestedName;
      }
      if (requestedPhone) {
        updateSet.phone = requestedPhone;
      }
      if (photoUrl && !existing.profileImage?.url) {
        updateSet.profileImage = { url: photoUrl, fileId: "" };
      }
      if (bootstrapAdmin && existing.role !== "ADMIN") {
        updateSet.role = "ADMIN";
      }

      const updated = await users.findOneAndUpdate(
        { _id: existing._id },
        { $set: updateSet },
        { returnDocument: "after" }
      );

      return NextResponse.json({
        user: updated ? serializeUser(updated) : serializeUser(existing),
      });
    }

    const newUser = {
      firebaseUid: user.uid,
      role,
      name: requestedName,
      email,
      phone: requestedPhone,
      address: {
        street: "",
        city: "",
        state: "",
        pincode: "",
      },
      drivingLicense: {
        licenseNumber: "",
        documentUrl: "",
        imageKitFileId: "",
        verified: false,
      },
      aadhaar: {
        aadhaarNumber: "",
        documentUrl: "",
        imageKitFileId: "",
        verified: false,
      },
      profileImage: {
        url: photoUrl,
        fileId: "",
      },
      accountStatus: "ACTIVE" as const,
      provider,
      createdAt: now,
      updatedAt: now,
    };

    const insertResult = await users.insertOne({
      ...newUser,
      // MongoDB driver adds _id on insert; provide placeholder typed via collection
    } as never);

    const created = await users.findOne({ _id: insertResult.insertedId });
    return NextResponse.json({
      user: created ? serializeUser(created) : null,
    });
  } catch (error) {
    console.error("Failed to sync user to MongoDB:", error);
    return NextResponse.json(
      { error: "Failed to sync user profile with MongoDB." },
      { status: 500 }
    );
  }
}
