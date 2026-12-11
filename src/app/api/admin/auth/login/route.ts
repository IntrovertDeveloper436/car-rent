import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  createAdminSessionToken,
  ensureSeedAdmin,
  verifyPassword,
} from "@/lib/admin-auth";
import { getUsersCollection, serializeUser } from "@/lib/db-collections";
import { isMongoConfigured } from "@/lib/mongodb";

export async function POST(request: NextRequest) {
  if (!isMongoConfigured()) {
    return NextResponse.json(
      { error: "MONGODB_URI is not configured in .env.local." },
      { status: 503 }
    );
  }

  let body: { email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const email = String(body.email || "")
    .trim()
    .toLowerCase();
  const password = String(body.password || "");

  if (!email || !password) {
    return NextResponse.json(
      { error: "Admin email/ID and password are required." },
      { status: 400 }
    );
  }

  try {
    await ensureSeedAdmin();
    const users = await getUsersCollection();
    const adminUser = await users.findOne({ email });

    if (!adminUser || adminUser.role !== "ADMIN" || !adminUser.passwordHash) {
      return NextResponse.json(
        { error: "Invalid administrator credentials." },
        { status: 401 }
      );
    }

    if (adminUser.accountStatus === "SUSPENDED") {
      return NextResponse.json(
        { error: "This administrator account is suspended." },
        { status: 403 }
      );
    }

    const valid = await verifyPassword(password, adminUser.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid administrator credentials." },
        { status: 401 }
      );
    }

    const token = createAdminSessionToken({
      uid: adminUser.firebaseUid,
      email: adminUser.email,
    });

    const response = NextResponse.json({ user: serializeUser(adminUser) });
    response.cookies.set(ADMIN_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error("Admin bcrypt login error:", error);
    return NextResponse.json(
      { error: "Administrator login failed." },
      { status: 500 }
    );
  }
}
