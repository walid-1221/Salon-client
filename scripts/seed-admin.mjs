// Seed/promote the SalonBook admin account (AGEND.md requirement).
//
// Usage (values come from the environment / .env.local, never CLI args):
//   ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD='...' npm run seed:admin
// Optional: ADMIN_NAME (defaults to "Admin").
//
// Idempotent: creates the admin user + credential account when the
// email is new; promotes an existing user to role=admin and adds a
// credential account only when none exists (never resets a password).
// Public registration can never create admins — this script is the
// only supported path, per AGEND.md.
import { config } from "dotenv";
import { MongoClient } from "mongodb";
import { hashPassword } from "better-auth/crypto";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

const email = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
const password = String(process.env.ADMIN_PASSWORD || "");
const name = String(process.env.ADMIN_NAME || "Admin").trim() || "Admin";
const uri = String(process.env.MONGODB_URI || "").trim();
const dbName =
  String(process.env.MONGODB_DB || "").trim() ||
  String(process.env.DB_NAME || "").trim() ||
  "salonbook";

function fail(message) {
  console.error(`[seed-admin] ${message}`);
  process.exit(1);
}

if (!email) fail("ADMIN_EMAIL is not set (env or .env.local).");
if (!password) fail("ADMIN_PASSWORD is not set (env or .env.local).");
if (!uri) fail("MONGODB_URI is not set (env or .env.local).");
// Same server-side policy as src/lib/auth.ts.
if (password.length < 6) fail("ADMIN_PASSWORD must be at least 6 characters.");
if (!/[A-Z]/.test(password) || !/[a-z]/.test(password)) {
  fail("ADMIN_PASSWORD must contain at least one uppercase and one lowercase letter.");
}

const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
try {
  await client.connect();
  const db = client.db(dbName);
  const users = db.collection("users");
  const accounts = db.collection("accounts");
  const now = new Date();

  let user = await users.findOne({ email });
  if (!user) {
    const inserted = await users.insertOne({
      name,
      email,
      emailVerified: true,
      image: null,
      role: "admin",
      isBlocked: false,
      phone: "",
      premium: false,
      createdAt: now,
      updatedAt: now,
    });
    user = { _id: inserted.insertedId };
    console.log(`[seed-admin] created admin user ${email}`);
  } else {
    await users.updateOne(
      { _id: user._id },
      { $set: { role: "admin", isBlocked: false, updatedAt: now } }
    );
    console.log(`[seed-admin] promoted existing user ${email} to admin`);
  }

  const credential = await accounts.findOne({
    userId: user._id,
    providerId: "credential",
  });
  if (!credential) {
    await accounts.insertOne({
      providerId: "credential",
      accountId: String(user._id),
      userId: user._id,
      password: await hashPassword(password),
      createdAt: now,
      updatedAt: now,
    });
    console.log("[seed-admin] created credential account (password unchanged if one existed)");
  } else {
    console.log("[seed-admin] credential account already exists (password untouched)");
  }
  console.log("[seed-admin] done");
} finally {
  await client.close().catch(() => {});
}
