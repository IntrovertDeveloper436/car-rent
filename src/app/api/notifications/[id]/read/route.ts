import { NextRequest, NextResponse } from "next/server";
import { requireAnyAuthenticatedUser } from "@/lib/api-auth";
import {
  getNotificationsCollection,
  parseObjectId,
  serializeNotification,
} from "@/lib/db-collections";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAnyAuthenticatedUser(request);
  if (!authResult.ok) {
    return authResult.response;
  }

  const { id } = await params;
  const notifId = parseObjectId(id);
  if (!notifId) {
    return NextResponse.json(
      { error: "Invalid notification ID." },
      { status: 400 }
    );
  }

  try {
    const notifications = await getNotificationsCollection();
    const updated = await notifications.findOneAndUpdate(
      { _id: notifId, userId: authResult.dbUser._id },
      { $set: { isRead: true } },
      { returnDocument: "after" }
    );

    if (!updated) {
      return NextResponse.json(
        { error: "Notification not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      notification: serializeNotification(updated),
    });
  } catch (error) {
    console.error("Mark notification read error:", error);
    return NextResponse.json(
      { error: "Failed to update notification." },
      { status: 500 }
    );
  }
}
