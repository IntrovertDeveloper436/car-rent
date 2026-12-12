import type { App } from "firebase-admin/app";
import type { Auth, DecodedIdToken } from "firebase-admin/auth";

function getAdminCredentials() {
  const projectId =
    process.env.FIREBASE_ADMIN_PROJECT_ID?.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL?.trim();
  const rawPrivateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.trim();

  if (!projectId || !clientEmail || !rawPrivateKey) {
    return null;
  }

  // Handle escaped newlines commonly used in .env files.
  const privateKey = rawPrivateKey.replace(/\\n/g, "\n");
  return { projectId, clientEmail, privateKey };
}

export function isFirebaseAdminConfigured(): boolean {
  return getAdminCredentials() !== null;
}

let adminApp: App | null = null;

export async function getFirebaseAdminAuth(): Promise<Auth> {
  const creds = getAdminCredentials();
  if (!creds) {
    throw new Error(
      "Firebase Admin SDK is not configured. Set FIREBASE_ADMIN_PROJECT_ID, FIREBASE_ADMIN_CLIENT_EMAIL, and FIREBASE_ADMIN_PRIVATE_KEY in .env.local."
    );
  }

  const [{ cert, getApps, initializeApp }, { getAuth }] = await Promise.all([
    import("firebase-admin/app"),
    import("firebase-admin/auth"),
  ]);

  if (!adminApp) {
    const existing = getApps();
    adminApp =
      existing.length > 0
        ? existing[0]
        : initializeApp({
            credential: cert({
              projectId: creds.projectId,
              clientEmail: creds.clientEmail,
              privateKey: creds.privateKey,
            }),
          });
  }

  return getAuth(adminApp);
}

export async function verifyBearerToken(
  authorizationHeader: string | null
): Promise<DecodedIdToken> {
  if (!authorizationHeader?.startsWith("Bearer ")) {
    throw new Error("UNAUTHORIZED: Missing Bearer token");
  }

  const token = authorizationHeader.slice("Bearer ".length).trim();
  if (!token) {
    throw new Error("UNAUTHORIZED: Empty Bearer token");
  }

  const auth = await getFirebaseAdminAuth();
  return auth.verifyIdToken(token);
}
