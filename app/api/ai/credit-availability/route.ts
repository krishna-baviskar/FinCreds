import { mobileSession, json } from "@/lib/ai/mobile-session";
import { aiKey } from "@/lib/env";
export async function GET(req: Request) {
  if (!(await mobileSession(req))) return json({ enabled: false }, 401);
  return json({ enabled: aiKey().success });
}
