import { z } from "zod";
import { body } from "@/lib/security/request-body";
import { json, mobileDB } from "@/lib/ai/mobile-session";
import { profileSchema } from "@/lib/engagement";
export async function POST(req: Request) {
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return json({ error: "JSON required" }, 415);
  const input = z
    .object({
      email: z.email(),
      password: z.string().min(1).max(512),
      importGoals: z.boolean().optional(),
      importProfile: z.boolean().optional(),
    })
    .safeParse(await body(req).catch(() => null));
  if (!input.success) return json({ error: "Invalid sign-in details" }, 400);
  const { email, password, importGoals, importProfile } = input.data;
  const db = mobileDB();
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error || !data.session || !data.user?.email_confirmed_at)
    return json(
      { error: "Check your email, password and confirmation status." },
      401,
    );
  const user = data.user;
  let goalIds: number[] = [];
  let finny;
  if (importGoals) {
    const row = await db
      .from("fc_engagement")
      .select("profile")
      .eq("owner_id", user.id)
      .maybeSingle();
    const parsed = profileSchema.safeParse(row.data?.profile);
    if (parsed.success) {
      const {
        goals,
        preferredName,
        target,
        income,
        essential,
        other,
        required,
        reserve,
        cap,
      } = parsed.data;
      goalIds = goals;
      if (importProfile)
        finny = {
          preferredName,
          target,
          income,
          essential,
          other,
          required,
          reserve,
          cap,
        };
    }
  }
  return json({
    token: data.session.access_token,
    expiresAt: data.session.expires_at,
    goalIds,
    finny,
    user: {
      id: "web:" + user.id,
      email: user.email,
      name:
        typeof user.user_metadata?.name === "string"
          ? user.user_metadata.name
          : user.email?.split("@")[0],
      settings: { currency: "INR" },
    },
  });
}
