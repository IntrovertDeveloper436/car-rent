import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/api-auth";
import { getDatabase } from "@/lib/mongodb";

export interface AdminSettingsData {
  key: string;
  businessName: string;
  tagline: string;
  contactPhone: string;
  contactEmail: string;
  pickupHubAddress: string;
  defaultPickupLocation: string;
  allowNewBookingRequests: boolean;
  updatedAt: string;
}

const DEFAULT_SETTINGS: Omit<AdminSettingsData, "updatedAt"> = {
  key: "global",
  businessName: "Turboselfdrive",
  tagline: "DRIVE YOURSELF",
  contactPhone: "+91 82493 63248",
  contactEmail: "turbodrivebalasore@gmail.com",
  pickupHubAddress:
    "Station Road, near Draupadi Hotel, near the Railway Colony, Balasore, Odisha 756001",
  defaultPickupLocation: "Balasore Station Road Hub",
  allowNewBookingRequests: true,
};

export async function GET(request: NextRequest) {
  const authResult = await requireAdminUser(request);
  if (!authResult.ok) {
    return authResult.response;
  }

  try {
    const db = await getDatabase();
    const doc = await db
      .collection("settings")
      .findOne({ key: "global" }, { projection: { _id: 0 } });

    return NextResponse.json({
      settings: doc
        ? {
            ...DEFAULT_SETTINGS,
            ...doc,
            contactEmail: doc.contactEmail || DEFAULT_SETTINGS.contactEmail,
          }
        : {
            ...DEFAULT_SETTINGS,
            updatedAt: new Date().toISOString(),
          },
    });
  } catch (error) {
    console.error("Load admin settings error:", error);
    return NextResponse.json(
      { error: "Failed to load settings." },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  const authResult = await requireAdminUser(request);
  if (!authResult.ok) {
    return authResult.response;
  }

  let body: Partial<AdminSettingsData>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const now = new Date().toISOString();
  const nextSettings: AdminSettingsData = {
    key: "global",
    businessName:
      String(body.businessName || "").trim() || DEFAULT_SETTINGS.businessName,
    tagline: String(body.tagline || "").trim() || DEFAULT_SETTINGS.tagline,
    contactPhone:
      String(body.contactPhone || "").trim() || DEFAULT_SETTINGS.contactPhone,
    contactEmail:
      String(body.contactEmail || "").trim() || DEFAULT_SETTINGS.contactEmail,
    pickupHubAddress:
      String(body.pickupHubAddress || "").trim() ||
      DEFAULT_SETTINGS.pickupHubAddress,
    defaultPickupLocation:
      String(body.defaultPickupLocation || "").trim() ||
      DEFAULT_SETTINGS.defaultPickupLocation,
    allowNewBookingRequests:
      typeof body.allowNewBookingRequests === "boolean"
        ? body.allowNewBookingRequests
        : DEFAULT_SETTINGS.allowNewBookingRequests,
    updatedAt: now,
  };

  try {
    const db = await getDatabase();
    await db
      .collection("settings")
      .updateOne(
        { key: "global" },
        { $set: nextSettings },
        { upsert: true }
      );

    return NextResponse.json({ settings: nextSettings });
  } catch (error) {
    console.error("Save admin settings error:", error);
    return NextResponse.json(
      { error: "Failed to save settings." },
      { status: 500 }
    );
  }
}
