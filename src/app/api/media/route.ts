import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/api-auth";
import { getDatabase, isMongoConfigured } from "@/lib/mongodb";

export async function GET(request: NextRequest) {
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

  try {
    const db = await getDatabase();
    const docs = await db
      .collection("media")
      .find({ uid: authResult.user.uid })
      .sort({ createdAt: -1 })
      .toArray();

    const items = docs.map((doc) => ({
      ...doc,
      _id: doc._id.toString(),
    }));

    return NextResponse.json({ items });
  } catch (error) {
    console.error("Failed to fetch media items:", error);
    return NextResponse.json(
      { error: "Failed to load uploaded images from MongoDB." },
      { status: 500 }
    );
  }
}
