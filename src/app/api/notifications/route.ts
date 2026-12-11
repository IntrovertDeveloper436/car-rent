import { NextRequest, NextResponse } from "next/server";
import { requireAnyAuthenticatedUser } from "@/lib/api-auth";
import {
  getNotificationsCollection,
  serializeNotification,
} from "@/lib/db-collections";
import { buildPaginationMeta, parsePaginationParams } from "@/lib/pagination";

export async function GET(request: NextRequest) {
  const authResult = await requireAnyAuthenticatedUser(request);
  if (!authResult.ok) {
    return authResult.response;
  }

  const { page, limit, skip } = parsePaginationParams(
    request.nextUrl.searchParams,
    15,
    50
  );
  const filter = { userId: authResult.dbUser._id };

  try {
    const notifications = await getNotificationsCollection();
    const [total, docs] = await Promise.all([
      notifications.countDocuments(filter),
      notifications
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),
    ]);

    return NextResponse.json({
      notifications: docs.map(serializeNotification),
      pagination: buildPaginationMeta(total, page, limit),
    });
  } catch (error) {
    console.error("Failed to load notifications:", error);
    return NextResponse.json(
      { error: "Failed to load notifications." },
      { status: 500 }
    );
  }
}
