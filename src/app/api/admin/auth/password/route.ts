import { NextRequest, NextResponse } from "next/server";
import { hashPassword, verifyPassword } from "@/lib/admin-auth";
import { requireAdminUser } from "@/lib/api-auth";
import { getUsersCollection } from "@/lib/db-collections";

export async function PATCH(request: NextRequest) {
  const authResult = await requireAdminUser(request);
  if (!authResult.ok) {
    return authResult.response;
  }

  let body: { currentPassword?: string; newPassword?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const currentPassword = String(body.currentPassword || "");
  const newPassword = String(body.newPassword || "");

  if (!currentPassword || newPassword.length < 8) {
    return NextResponse.json(
      {
        error:
          "Current password is required and new password must be at least 8 characters.",
      },
      { status: 400 }
    );
  }

  const admin = authResult.dbUser;
  if (!admin.passwordHash) {
    return NextResponse.json(
      {
        error:
          "This admin account signs in via Firebase/Google and does not use a local bcrypt password.",
      },
      { status: 400 }
    );
  }

  const valid = await verifyPassword(currentPassword, admin.passwordHash);
  if (!valid) {
    return NextResponse.json(
      { error: "Current password is incorrect." },
      { status: 401 }
    );
  }

  try {
    const nextHash = await hashPassword(newPassword);
    const users = await getUsersCollection();
    await users.updateOne(
      { _id: admin._id },
      { $set: { passwordHash: nextHash, updatedAt: new Date() } }
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin password update error:", error);
    return NextResponse.json(
      { error: "Failed to update password." },
      { status: 500 }
    );
  }
}
