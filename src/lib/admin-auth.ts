import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { NextRequest } from "next/server";
import { getUsersCollection } from "@/lib/db-collections";

export const ADMIN_SESSION_COOKIE = "turbo_admin_session";
const ADMIN_SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

const DEFAULT_ADMIN_EMAIL = "admin@turboselfdrive";
// 12-round bcrypt hash of the initial admin password (never stored in plain text).
const DEFAULT_ADMIN_BCRYPT_HASH =
  "$2b$12$UnDdfZmknCuVB3FbgKhM5.y3QhikF9rBD77xN2JL.a2SXpibOBY6G";

export async function hashPassword(plainText: string): Promise<string> {
  return bcrypt.hash(plainText, 12);
}

export async function verifyPassword(
  plainText: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(plainText, hash);
}

function getSessionSecret(): string {
  const explicit = process.env.ADMIN_SESSION_SECRET?.trim();
  if (explicit) return explicit;
  const seedMaterial = [
    process.env.IMAGEKIT_PRIVATE_KEY || "",
    process.env.FIREBASE_ADMIN_CLIENT_EMAIL || "",
    process.env.MONGODB_URI || "",
    "turbo-admin-session-fallback",
  ].join("|");
  return crypto.createHash("sha256").update(seedMaterial).digest("hex");
}

export interface AdminSessionPayload {
  uid: string;
  email: string;
  role: "ADMIN";
  exp: number;
}

export function createAdminSessionToken(payload: {
  uid: string;
  email: string;
}): string {
  const fullPayload: AdminSessionPayload = {
    uid: payload.uid,
    email: payload.email,
    role: "ADMIN",
    exp: Date.now() + ADMIN_SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyAdminSessionToken(
  token: string | undefined | null
): AdminSessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");

  const providedBuf = Buffer.from(providedSig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as AdminSessionPayload;
    if (decoded.role !== "ADMIN" || !decoded.uid || decoded.exp < Date.now()) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function getAdminSessionFromRequest(
  request: NextRequest
): AdminSessionPayload | null {
  const token = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  return verifyAdminSessionToken(token);
}

/**
 * Ensures the primary TURBO admin account exists in MongoDB with a bcrypt
 * password hash (never plain text).
 */
export async function ensureSeedAdmin(): Promise<void> {
  const users = await getUsersCollection();
  const targetEmail = (
    process.env.ADMIN_BOOTSTRAP_EMAIL?.trim() || DEFAULT_ADMIN_EMAIL
  ).toLowerCase();

  const existing = await users.findOne({ email: targetEmail });
  const now = new Date();

  if (!existing) {
    await users.insertOne({
      firebaseUid: `local-admin-${targetEmail}`,
      role: "ADMIN",
      name: "Turboselfdrive Administrator",
      email: targetEmail,
      passwordHash: DEFAULT_ADMIN_BCRYPT_HASH,
      phone: "+91 82493 63248",
      address: {
        street: "Station Rd, near Draupadi Hotel, Railway Colony",
        city: "Balasore",
        state: "Odisha",
        pincode: "756001",
      },
      drivingLicense: {
        licenseNumber: "",
        documentUrl: "",
        imageKitFileId: "",
        verified: false,
      },
      profileImage: { url: "", fileId: "" },
      accountStatus: "ACTIVE",
      provider: "bcrypt",
      createdAt: now,
      updatedAt: now,
    } as never);
    return;
  }

  if (!existing.passwordHash || existing.role !== "ADMIN") {
    await users.updateOne(
      { _id: existing._id },
      {
        $set: {
          role: "ADMIN",
          passwordHash: existing.passwordHash || DEFAULT_ADMIN_BCRYPT_HASH,
          updatedAt: now,
        },
      }
    );
  }
}
