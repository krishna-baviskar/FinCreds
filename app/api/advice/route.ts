import { z } from "zod";
import { verified } from "@/lib/security/auth";
import { reply } from "@/lib/security/errors";
import { body } from "@/lib/security/request-body";
import { appUrl } from "@/lib/env";
import { admin, device, endpoint, vapid } from "@/lib/push";
const input = z.discriminatedUnion("action", [
  z.object({ action: z.literal("list"), endpoint: endpoint.optional() }),
  z.object({ action: z.literal("enable"), weekly: z.boolean() }),
  z.object({ action: z.literal("erase") }),
  z.object({ action: z.literal("subscribe"), subscription: device }),
  z.object({ action: z.literal("remove"), endpoint }),
  z.object({ action: z.literal("read"), id: z.uuid() }),
]);
export async function POST(req: Request) {
  if (
    !appUrl.success ||
    req.headers.get("origin") !== new URL(appUrl.data).origin
  )
    return reply(403, "Origin rejected");
  const session = await verified();
  if (!session) return reply(401, "Sign in again");
  const parsed = input.safeParse(await body(req).catch(() => null));
  if (!parsed.success) return reply(400, "Invalid settings");
  const p = parsed.data,
    uid = session.uid;
  try {
    const db = admin();
    if (p.action === "enable")
      await db
        .from("advice_settings")
        .upsert({ user_id: uid, weekly: p.weekly })
        .throwOnError();
    if (p.action === "erase")
      await db
        .from("advice_settings")
        .delete()
        .eq("user_id", uid)
        .throwOnError();
    if (p.action === "read")
      await db
        .from("advice_messages")
        .update({ seen: true })
        .eq("user_id", uid)
        .eq("id", p.id)
        .throwOnError();
    if (p.action === "remove")
      await db
        .from("advice_devices")
        .delete()
        .eq("user_id", uid)
        .eq("endpoint", p.endpoint)
        .throwOnError();
    if (p.action === "subscribe") {
      if (!vapid()) return reply(503, "Push unavailable");
      const { count } = await db
        .from("advice_devices")
        .select("*", { count: "exact", head: true })
        .eq("user_id", uid)
        .throwOnError();
      if ((count ?? 0) >= 10) return reply(409, "Device limit reached");
      await db
        .from("advice_devices")
        .insert({ ...p.subscription, user_id: uid })
        .throwOnError();
    }
    const { data: settings } = await db
      .from("advice_settings")
      .select("weekly")
      .eq("user_id", uid)
      .maybeSingle()
      .throwOnError();
    const { data: items } = await db
      .from("advice_messages")
      .select("id,message,created_at,seen")
      .eq("user_id", uid)
      .order("created_at", { ascending: false })
      .limit(30)
      .throwOnError();
    const active =
      p.action === "subscribe" ||
      (p.action === "list" &&
        p.endpoint &&
        !!(
          await db
            .from("advice_devices")
            .select("endpoint")
            .eq("user_id", uid)
            .eq("endpoint", p.endpoint)
            .maybeSingle()
            .throwOnError()
        ).data);
    return reply(200, {
      enabled: !!settings,
      weekly: !!settings?.weekly,
      items,
      active: !!active,
      key: vapid()?.publicKey,
    });
  } catch {
    return reply(503, "Check notification setup and retry");
  }
}
