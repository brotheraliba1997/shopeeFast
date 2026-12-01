import { cookies } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { SESSION_COOKIE, verifySession, type SessionPayload } from "../session";
import { CloudinaryNotConfiguredError } from "./cloudinary";
import { DbNotConfiguredError } from "./db";
import { NotFoundError } from "./orders";
import { ValidationError } from "./validate";

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });
export const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  return verifySession(store.get(SESSION_COOKIE)?.value);
}

// Wraps an admin route: rejects requests without a valid session and turns errors into JSON.
export function adminRoute<C>(handler: (req: Request, ctx: C, session: SessionPayload) => Promise<Response>) {
  return async (req: Request, ctx: C) => {
    try {
      const session = await getSession();
      if (!session) return fail("Not signed in", 401);
      return await handler(req, ctx, session);
    } catch (err) {
      return handleError(err);
    }
  };
}

export function handleError(err: unknown) {
  unstable_rethrow(err); // let Next.js internal signals (prerender / dynamic bailout) pass through
  if (err instanceof ValidationError) return fail(err.message, 400);
  if (err instanceof NotFoundError) return fail("Not found — it may have been deleted", 404);
  if (err instanceof DbNotConfiguredError || err instanceof CloudinaryNotConfiguredError) return fail(err.message, 503);
  if (err && typeof err === "object" && "code" in err && (err as { code: unknown }).code === 11000) {
    return fail("This ID / URL is already used", 409);
  }
  console.error("[api]", err);
  return fail("Something went wrong on the server", 500);
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new ValidationError("Invalid JSON body");
  }
}
