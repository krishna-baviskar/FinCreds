import { coach } from "@/lib/ai/mobile-coach";
import { mobileSession, json } from "@/lib/ai/mobile-session";
import { allowed } from "@/lib/security/rate-limit";
import { body } from "@/lib/security/request-body";
export const maxDuration = 45;
export async function POST(req: Request) {
  const session = await mobileSession(req);
  if (!session) return json({ error: "Sign in again" }, 401);
  if (!(await allowed(session))) return json({ error: "Try again later" }, 429);
  const result = await coach(await body(req).catch(() => null));
  return json(result, result.status);
}
