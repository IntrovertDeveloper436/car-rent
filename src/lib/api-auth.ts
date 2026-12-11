import { DecodedIdToken } from "firebase-admin/auth";
import { NextRequest, NextResponse } from "next/server";
import { getAdminSessionFromRequest } from "@/lib/admin-auth";
import { getUsersCollection } from "@/lib/db-collections";
import {
  isFirebaseAdminConfigured,
  verifyBearerToken,
} from "@/lib/firebase-admin";
import { isMongoConfigured } from "@/lib/mongodb";
import type { UserDocument } from "@/types/models";

type AuthSuccess = { ok: true; user: DecodedIdToken };
type DbUserSuccess = {
  ok: true;
  tokenUser: DecodedIdToken | null;
  dbUser: UserDocument;
};
type AuthFailure = { ok: false; response: NextResponse };

/**
 * Verifies the Firebase ID token from the Authorization header.
 */
export async function requireFirebaseUser(
  request: NextRequest
): Promise<AuthSuccess | AuthFailure> {
  if (!isFirebaseAdminConfigured()) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            "Firebase Admin SDK is not configured on the server. Add FIREBASE_ADMIN_* variables to .env.local.",
        },
        { status: 503 }
      ),
    };
  }

  try {
    const user = await verifyBearerToken(request.headers.get("authorization"));
    return { ok: true, user };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Invalid authentication token";
    return {
      ok: false,
      response: NextResponse.json(
        { error: message.replace(/^UNAUTHORIZED:\s*/, "") },
        { status: 401 }
      ),
    };
  }
}

/**
 * Verifies the Firebase token, loads the corresponding MongoDB user,
 * and confirms the account is ACTIVE.
 */
export async function requireActiveUser(
  request: NextRequest
): Promise<DbUserSuccess | AuthFailure> {
  const authResult = await requireFirebaseUser(request);
  if (!authResult.ok) {
    return authResult;
  }

  if (!isMongoConfigured()) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "MONGODB_URI is not configured in .env.local." },
        { status: 503 }
      ),
    };
  }

  try {
    const users = await getUsersCollection();
    const dbUser = await users.findOne({ firebaseUid: authResult.user.uid });

    if (!dbUser) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "User profile not found. Please complete account sync." },
          { status: 404 }
        ),
      };
    }

    if (dbUser.accountStatus === "SUSPENDED") {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Your account has been suspended. Contact support." },
          { status: 403 }
        ),
      };
    }

    return { ok: true, tokenUser: authResult.user, dbUser };
  } catch (error) {
    console.error("Failed to authorize user:", error);
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authorization check failed." },
        { status: 500 }
      ),
    };
  }
}

/**
 * Enforces ADMIN role via either signed HttpOnly admin session cookie
 * (bcrypt login) or a verified Firebase ID token.
 */
export async function requireAdminUser(
  request: NextRequest
): Promise<DbUserSuccess | AuthFailure> {
  const authHeader = request.headers.get("authorization");

  if (authHeader?.startsWith("Bearer ")) {
    const result = await requireActiveUser(request);
    if (!result.ok) {
      return result;
    }
    if (result.dbUser.role !== "ADMIN") {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Administrator privileges are required for this action." },
          { status: 403 }
        ),
      };
    }
    return result;
  }

  const session = getAdminSessionFromRequest(request);
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Administrator authentication required." },
        { status: 401 }
      ),
    };
  }

  if (!isMongoConfigured()) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "MONGODB_URI is not configured in .env.local." },
        { status: 503 }
      ),
    };
  }

  try {
    const users = await getUsersCollection();
    const dbUser = await users.findOne({ firebaseUid: session.uid });

    if (!dbUser || dbUser.role !== "ADMIN") {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Administrator privileges are required." },
          { status: 403 }
        ),
      };
    }

    if (dbUser.accountStatus === "SUSPENDED") {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Administrator account is suspended." },
          { status: 403 }
        ),
      };
    }

    return { ok: true, tokenUser: null, dbUser };
  } catch (error) {
    console.error("Admin cookie verification error:", error);
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authorization check failed." },
        { status: 500 }
      ),
    };
  }
}

/**
 * Allows either an active Firebase user OR an active cookie-authenticated admin.
 */
export async function requireAnyAuthenticatedUser(
  request: NextRequest
): Promise<DbUserSuccess | AuthFailure> {
  if (request.headers.get("authorization")?.startsWith("Bearer ")) {
    return requireActiveUser(request);
  }
  return requireAdminUser(request);
}
