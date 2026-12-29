import { quota } from "../env";
import type { Session } from "./authorization";
const hits = new Map<string, number>();
let minute = -1;

// Only for verified mobile accounts when the Supabase migration is missing.
// Each warm instance enforces its own limit until fc_hit is installed.
export async function mobileLimit({ db, uid }: Session) {
  const { data, error } = await db.rpc("fc_hit");
  const now = Date.now();
  const bucket = Math.floor(now / 60000);
  let count = data;
  if (error?.code === "PGRST202") {
    if (bucket !== minute) {
      hits.clear();
      minute = bucket;
    }
    if (!hits.has(uid) && hits.size >= 5000)
      return Response.json({ error: "counter_unavailable" }, { status: 502 });
    count = (hits.get(uid) ?? 0) + 1;
    hits.set(uid, count);
  } else if (error || count === null) {
    return Response.json({ error: "counter_unavailable" }, { status: 502 });
  }
  if (count <= quota) return null;
  const seconds = 60 - (Math.floor(now / 1000) % 60);
  return Response.json(
    { error: "account_limit", retryAfter: seconds },
    {
      status: 429,
      headers: { "Retry-After": String(seconds), "Cache-Control": "no-store" },
    },
  );
}
