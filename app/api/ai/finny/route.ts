import { coach } from "@/lib/ai/mobile-coach";
import { mobileSession, json } from "@/lib/ai/mobile-session";
import { mobileLimit } from "@/lib/security/mobile-limit";
import { body } from "@/lib/security/request-body";
export const maxDuration = 45;
export async function POST(req: Request) {
  const session = await mobileSession(req);
  if (!session) return json({ error: "Sign in again" }, 401);
  const blocked = await mobileLimit(session);
  if (blocked) return blocked;
  const result = await coach(await body(req).catch(() => null));
  if (result.status === 429) return json({ error: "provider_limit" }, 429);
  return json(result, result.status);
}
