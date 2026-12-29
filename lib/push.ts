import "server-only";
import { createClient } from "@supabase/supabase-js";
import { sendNotification } from "web-push";
import { z } from "zod";
import { publicEnv } from "./config";
export const endpoint = z
  .url()
  .max(2048)
  .refine((value) => {
    const u = new URL(value);
    return (
      u.protocol === "https:" &&
      !u.port &&
      !u.username &&
      !u.password &&
      !u.hash &&
      u.pathname.length > 1 &&
      /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/.test(
        u.hostname,
      )
    );
  });
export const device = z.object({
  endpoint,
  keys: z.object({
    auth: z.base64url().length(22),
    p256dh: z.base64url().length(87),
  }),
});
export function admin() {
  const key = process.env.FINCREDS_COACH_SERVICE_KEY;
  if (!publicEnv.success || !key) throw Error("Storage unavailable");
  return createClient(publicEnv.data.url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
export function vapid() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    privateKey = process.env.VAPID_PRIVATE_KEY,
    subject = process.env.VAPID_SUBJECT;
  return publicKey && privateKey && subject
    ? { publicKey, privateKey, subject }
    : null;
}
export async function publish(uid: string, message: string, event?: string) {
  if (!process.env.FINCREDS_COACH_SERVICE_KEY) return;
  const db = admin();
  const settings = await db
    .from("advice_settings")
    .select("weekly")
    .eq("user_id", uid)
    .maybeSingle()
    .throwOnError();
  if (!settings.data || (event && !settings.data.weekly)) return;
  const saved = await db
    .from("advice_messages")
    .insert({ user_id: uid, message, event });
  if (saved.error?.code === "23505") return;
  if (saved.error) throw Error("Inbox unavailable");
  const vapidDetails = vapid();
  if (!vapidDetails) return;
  const { data } = await db
    .from("advice_devices")
    .select("endpoint,keys")
    .eq("user_id", uid)
    .limit(10)
    .throwOnError();
  await Promise.all(
    data.map(async (row) => {
      const sub = device.parse(row);
      try {
        await sendNotification(sub, "update", {
          vapidDetails,
          TTL: 3600,
          timeout: 4000,
        });
      } catch (e) {
        if (
          e instanceof Error &&
          "statusCode" in e &&
          [404, 410].includes(Number(e.statusCode))
        )
          await db
            .from("advice_devices")
            .delete()
            .eq("user_id", uid)
            .eq("endpoint", sub.endpoint);
        else console.warn("Device push unavailable");
      }
    }),
  );
}
