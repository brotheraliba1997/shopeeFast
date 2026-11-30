import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { fail, handleError, json } from "../../../lib/server/api";
import { connectDb } from "../../../lib/server/db";
import { AdminModel } from "../../../lib/server/models";
import { SESSION_COOKIE, sessionCookieOptions, signSession } from "../../../lib/session";

// Simple in-memory brute-force protection: 5 failed tries per IP+email → 15 min lock.
const attempts = new Map<string, { count: number; until: number }>();
const MAX = 5;
const LOCK_MS = 15 * 60 * 1000;

// Compared against when the email is unknown, so timing doesn't reveal which emails exist.
let dummyHash: Promise<string> | null = null;
const getDummyHash = () => (dummyHash ??= bcrypt.hash("dummy-password-for-timing", 12));

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as { email?: unknown; password?: unknown };
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!email || !password || password.length > 200) return fail("Email and password are required", 400);

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const key = `${ip}|${email}`;
    const now = Date.now();
    let a = attempts.get(key);
    if (a?.until && a.until <= now) a = undefined; // lock expired → start fresh
    if (a?.until) {
      return fail(`Too many attempts. Try again in ${Math.ceil((a.until - now) / 60000)} min.`, 429);
    }

    await connectDb();
    const admin = await AdminModel.findOne({ email }).lean();
    const ok = await bcrypt.compare(password, admin?.passwordHash ?? (await getDummyHash()));

    if (!admin || !ok) {
      if (attempts.size > 10000) attempts.clear();
      const count = (a?.count ?? 0) + 1;
      attempts.set(key, { count, until: count >= MAX ? now + LOCK_MS : 0 });
      return fail("Invalid email or password", 401);
    }

    attempts.delete(key);
    const token = await signSession({ sub: String(admin._id), email: admin.email, name: admin.name });
    (await cookies()).set(SESSION_COOKIE, token, sessionCookieOptions);
    return json({ email: admin.email, name: admin.name });
  } catch (err) {
    return handleError(err);
  }
}
