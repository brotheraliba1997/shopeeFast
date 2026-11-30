import { fail, getSession, json } from "../../../lib/server/api";

export async function GET() {
  const s = await getSession();
  return s ? json({ email: s.email, name: s.name }) : fail("Not signed in", 401);
}
