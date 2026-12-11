import { NextRequest, NextResponse } from "next/server";
import { isFirebaseConfigured } from "@/lib/firebase";
import { isFirebaseAdminConfigured } from "@/lib/firebase-admin";
import { isImageKitConfigured } from "@/lib/imagekit";
import { getDatabase, isMongoConfigured } from "@/lib/mongodb";
import type { HealthStatus } from "@/types";

export async function GET(request: NextRequest) {
  // Access request headers so Next.js 16 evaluates health dynamically per request.
  void request.headers.get("accept");

  const mongoConfigured = isMongoConfigured();
  let mongoConnected = false;

  if (mongoConfigured) {
    try {
      const db = await getDatabase();
      await db.command({ ping: 1 });
      mongoConnected = true;
    } catch {
      mongoConnected = false;
    }
  }

  const status: HealthStatus = {
    firebaseClient: isFirebaseConfigured(),
    firebaseAdmin: isFirebaseAdminConfigured(),
    imagekit: isImageKitConfigured(),
    mongodb: mongoConfigured,
    mongoConnected,
  };

  return NextResponse.json(status);
}
