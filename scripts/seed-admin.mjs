import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import bcrypt from "bcryptjs";
import { MongoClient } from "mongodb";

function loadEnvLocal() {
  const envPath = resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;
  const content = readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

async function main() {
  loadEnvLocal();
  const targetEmail = process.argv[2]?.trim().toLowerCase();
  const plainPassword = process.argv[3];
  if (!targetEmail) {
    console.error("Usage: npm run seed:admin -- <user-email> [password]");
    process.exit(1);
  }

  const uri = process.env.MONGODB_URI?.trim();
  const dbName = process.env.MONGODB_DB_NAME?.trim() || "car_rental";
  if (!uri) {
    console.error("MONGODB_URI is not set in .env.local or environment.");
    process.exit(1);
  }

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db(dbName);
    const now = new Date();
    const updateSet = {
      role: "ADMIN",
      accountStatus: "ACTIVE",
      updatedAt: now,
    };

    if (plainPassword) {
      updateSet.passwordHash = await bcrypt.hash(plainPassword, 12);
    }

    const existing = await db.collection("users").findOne({ email: targetEmail });
    if (!existing) {
      if (!plainPassword) {
        console.error(
          `No user found with email '${targetEmail}'. Pass a password argument to create one with bcrypt.`
        );
        process.exit(1);
      }
      await db.collection("users").insertOne({
        firebaseUid: `local-admin-${targetEmail}`,
        role: "ADMIN",
        name: "Turboselfdrive Administrator",
        email: targetEmail,
        passwordHash: updateSet.passwordHash,
        phone: "",
        address: { street: "", city: "", state: "", pincode: "" },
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
      });
      console.log(`Created bcrypt-hashed ADMIN '${targetEmail}' in '${dbName}'.`);
      return;
    }

    await db
      .collection("users")
      .updateOne({ _id: existing._id }, { $set: updateSet });

    console.log(
      `Updated '${targetEmail}' (${existing.firebaseUid}) to ADMIN in '${dbName}'.`
    );
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
