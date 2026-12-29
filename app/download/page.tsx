import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { verified } from "@/lib/security/auth";
import { profileSchema } from "@/lib/engagement";
import { indianCalendarDate } from "@/lib/domain/rates";
import { listing, platform, releaseUrl } from "@/lib/download";
import {
  localBuild,
  localRelease,
  PUBLIC_ANDROID_APK_URL,
  PUBLIC_ANDROID_RELEASE_META,
  PUBLIC_RELEASE_PAGE_URL,
  RELEASE_VERSION,
} from "./local-build";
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
  const [localSize, diskRelease] = await Promise.all([
    localBuild((await headers()).get("host")),
    localRelease(),
  ]);
  const externalAndroid = releaseUrl(process.env.FINCREDS_ANDROID_RELEASE_URL);
  const androidReleaseUrl = externalAndroid ?? PUBLIC_ANDROID_APK_URL;
  const release = diskRelease ?? PUBLIC_ANDROID_RELEASE_META;
  return (
    <Download
      localSize={localSize}
      release={release}
      releaseVersion={RELEASE_VERSION}
      androidReleaseUrl={androidReleaseUrl}
      githubReleaseUrl={PUBLIC_RELEASE_PAGE_URL}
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
