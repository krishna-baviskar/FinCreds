"use server";
import { verified } from "@/lib/security/auth";
import { profileSchema } from "@/lib/engagement";
export async function saveEngagement(owner: string, input: unknown) {
  const session = await verified();
  const parsed = profileSchema.safeParse(input);
  if (!session || session.uid !== owner || !parsed.success) return false;
  const { error } = await session.db
    .from("fc_engagement")
    .upsert({ owner_id: session.uid, profile: parsed.data });
  return !error;
}
