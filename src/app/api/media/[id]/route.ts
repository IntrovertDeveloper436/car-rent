import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/api-auth";
import { getImageKit, isImageKitConfigured } from "@/lib/imagekit";
import { getDatabase, isMongoConfigured } from "@/lib/mongodb";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

  const { id } = await params;
  if (!ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid media ID." }, { status: 400 });
  }

  try {
    const db = await getDatabase();
    const collection = db.collection("media");
    const existing = await collection.findOne({
      _id: new ObjectId(id),
      uid: authResult.user.uid,
    });

    if (!existing) {
      return NextResponse.json({ error: "Media item not found." }, { status: 404 });
    }

    if (existing.fileId && isImageKitConfigured()) {
      try {
        await getImageKit().deleteFile(String(existing.fileId));
      } catch (ikError) {
        console.warn("ImageKit delete warning:", ikError);
      }
    }

    await collection.deleteOne({
      _id: new ObjectId(id),
      uid: authResult.user.uid,
    });

    return NextResponse.json({ deletedId: id });
  } catch (error) {
    console.error("Delete media error:", error);
    return NextResponse.json(
      { error: "Failed to delete media item." },
      { status: 500 }
    );
  }
}
