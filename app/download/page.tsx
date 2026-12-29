import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { verified } from "@/lib/security/auth";
import { profileSchema } from "@/lib/engagement";
import { indianCalendarDate } from "@/lib/domain/rates";
import { listing, platform } from "@/lib/download";
import { localBuild } from "./local-build";
import Download from "./Download";
export default async function Page() {
  const session = await verified(true);
  if (!session) redirect("/login");
  const { data, error } = await session.db
    .from("fc_engagement")
    .select("profile")
    .eq("owner_id", session.uid)
    .maybeSingle();
  const saved = profileSchema.safeParse(data?.profile);
  return (
    <Download
      localSize={await localBuild((await headers()).get("host"))}
      owner={session.uid}
      profile={saved.success ? saved.data : null}
      readonlyProfile={!!error || (!!data && !saved.success)}
      today={indianCalendarDate(new Date().toISOString())}
      device={platform((await headers()).get("user-agent") || "")}
      android={listing(process.env.FINCREDS_PLAY_URL, "android")}
      ios={listing(process.env.FINCREDS_IOS_URL, "ios")}
    />
  );
}
