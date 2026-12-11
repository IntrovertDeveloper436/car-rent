import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/api-auth";
import {
  getUsersCollection,
  parseObjectId,
  serializeUser,
} from "@/lib/db-collections";
import type { AccountStatus } from "@/types/models";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdminUser(request);
  if (!authResult.ok) {
    return authResult.response;
  }

  const { id } = await params;
  const userId = parseObjectId(id);
  if (!userId) {
    return NextResponse.json({ error: "Invalid customer ID." }, { status: 400 });
  }

  let body: { accountStatus?: string } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const status = String(body.accountStatus || "").toUpperCase() as AccountStatus;
  if (status !== "ACTIVE" && status !== "SUSPENDED") {
    return NextResponse.json(
      { error: "accountStatus must be ACTIVE or SUSPENDED." },
      { status: 400 }
    );
  }

  try {
    const users = await getUsersCollection();
    const updated = await users.findOneAndUpdate(
      { _id: userId, role: "CUSTOMER" },
      { $set: { accountStatus: status, updatedAt: new Date() } },
      { returnDocument: "after" }
    );

    if (!updated) {
      return NextResponse.json(
        { error: "Customer not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ customer: serializeUser(updated) });
  } catch (error) {
    console.error("Update customer status error:", error);
    return NextResponse.json(
      { error: "Failed to update customer status." },
      { status: 500 }
    );
  }
}
