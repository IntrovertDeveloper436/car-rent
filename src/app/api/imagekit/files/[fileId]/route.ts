import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/api-auth";
import { getImageKit, isImageKitConfigured } from "@/lib/imagekit";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ fileId: string }> }
) {
  const authResult = await requireAdminUser(request);
  if (!authResult.ok) {
    return authResult.response;
  }

  if (!isImageKitConfigured()) {
    return NextResponse.json(
      { error: "ImageKit is not configured." },
      { status: 503 }
    );
  }

  const { fileId } = await params;
  if (!fileId) {
    return NextResponse.json({ error: "Missing fileId." }, { status: 400 });
  }

  try {
    await getImageKit().deleteFile(fileId);
    return NextResponse.json({ deletedFileId: fileId });
  } catch (error) {
    console.error("ImageKit file delete error:", error);
    return NextResponse.json(
      { error: "Failed to delete file from ImageKit." },
      { status: 500 }
    );
  }
}
