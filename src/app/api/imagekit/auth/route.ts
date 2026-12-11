import { NextRequest, NextResponse } from "next/server";
import { requireAnyAuthenticatedUser } from "@/lib/api-auth";
import { getImageKit, isImageKitConfigured } from "@/lib/imagekit";

export async function GET(request: NextRequest) {
  const authResult = await requireAnyAuthenticatedUser(request);
  if (!authResult.ok) {
    return authResult.response;
  }

  if (!isImageKitConfigured()) {
    return NextResponse.json(
      { error: "ImageKit environment variables are not configured." },
      { status: 503 }
    );
  }

  try {
    const imagekit = getImageKit();
    const authParams = imagekit.getAuthenticationParameters();

    return NextResponse.json({
      ...authParams,
      publicKey: process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY?.trim(),
      urlEndpoint: process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT?.trim(),
    });
  } catch (error) {
    console.error("ImageKit auth error:", error);
    return NextResponse.json(
      { error: "Failed to generate ImageKit authentication parameters." },
      { status: 500 }
    );
  }
}
