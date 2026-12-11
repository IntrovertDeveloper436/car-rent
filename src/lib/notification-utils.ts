import { ObjectId } from "mongodb";
import {
  getNotificationsCollection,
  getUsersCollection,
} from "@/lib/db-collections";
import type { NotificationType } from "@/types/models";

export async function createNotification(params: {
  userId: ObjectId;
  title: string;
  message: string;
  type: NotificationType;
  relatedBookingId?: ObjectId;
}): Promise<void> {
  try {
    const notifications = await getNotificationsCollection();
    await notifications.insertOne({
      userId: params.userId,
      title: params.title,
      message: params.message,
      type: params.type,
      relatedBookingId: params.relatedBookingId,
      isRead: false,
      createdAt: new Date(),
    } as never);
  } catch (error) {
    console.warn("Notification insert failed:", error);
  }
}

export async function notifyAdmins(params: {
  title: string;
  message: string;
  type: NotificationType;
  relatedBookingId?: ObjectId;
}): Promise<void> {
  try {
    const users = await getUsersCollection();
    const admins = await users
      .find({ role: "ADMIN", accountStatus: "ACTIVE" }, { projection: { _id: 1 } })
      .toArray();
    if (admins.length === 0) return;

    const notifications = await getNotificationsCollection();
    const now = new Date();
    await notifications.insertMany(
      admins.map((admin) => ({
        userId: admin._id,
        title: params.title,
        message: params.message,
        type: params.type,
        relatedBookingId: params.relatedBookingId,
        isRead: false,
        createdAt: now,
      })) as never[]
    );
  } catch (error) {
    console.warn("Admin notification insert failed:", error);
  }
}
