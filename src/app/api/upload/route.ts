import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/api-auth";
import { getImageKit, isImageKitConfigured } from "@/lib/imagekit";
import { getDatabase, isMongoConfigured } from "@/lib/mongodb";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(request: NextRequest) {
  const authResult = await requireFirebaseUser(request);
  if (!authResult.ok) {
    return authResult.response;
  }

  if (!isImageKitConfigured()) {
    return NextResponse.json(
      { error: "ImageKit environment variables are not configured." },
      { status: 503 }
    );
  }

  if (!isMongoConfigured()) {
    return NextResponse.json(
      { error: "MONGODB_URI is not configured in .env.local." },
      { status: 503 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const rawTitle = formData.get("title");
    const rawFolder = formData.get("folder");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please attach an image file under the 'file' field." },
        { status: 400 }
      );
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "Only image files are supported (PNG, JPG, WebP, GIF, AVIF)." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: "File exceeds the 10 MB upload limit." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const folder =
      typeof rawFolder === "string" && rawFolder.trim()
        ? rawFolder.trim()
        : "/car-rental";
    const title =
      typeof rawTitle === "string" && rawTitle.trim()
        ? rawTitle.trim()
        : file.name;

    const imagekit = getImageKit();
    const uploaded = await imagekit.upload({
      file: buffer,
      fileName: file.name,
      folder,
      useUniqueFileName: true,
      tags: ["car-rental", `user-${authResult.user.uid}`],
    });

    const now = new Date().toISOString();
    const doc = {
      uid: authResult.user.uid,
      userEmail: authResult.user.email || "",
      title,
      fileId: uploaded.fileId,
      name: uploaded.name,
      url: uploaded.url,
      thumbnailUrl: uploaded.thumbnailUrl,
      filePath: uploaded.filePath,
      width: uploaded.width || 0,
      height: uploaded.height || 0,
      size: uploaded.size || file.size,
      createdAt: now,
    };

    const db = await getDatabase();
    const result = await db.collection("media").insertOne(doc);

    return NextResponse.json(
      {
        item: {
          ...doc,
          _id: result.insertedId.toString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Image upload error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to upload image.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
