import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/config";
import type { Database } from "@/lib/supabase/database.types";
export function mobileDB(token?: string) {
  if (!publicEnv.success) throw Error("Configuration");
  return createClient<Database>(publicEnv.data.url, publicEnv.data.key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: { headers: token ? { Authorization: "Bearer " + token } : {} },
  });
}
export async function mobileSession(req: Request) {
  const token = req.headers
    .get("authorization")
    ?.match(/^Bearer ([^ ]+)$/)?.[1];
  if (!token) return null;
  const db = mobileDB(token);
  const { data, error } = await db.auth.getUser(token);
  return error || !data.user?.email_confirmed_at
    ? null
    : { db, uid: data.user.id, email: data.user.email ?? "" };
}
export function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
