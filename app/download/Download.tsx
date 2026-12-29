"use client";
import Link from "next/link";
import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowUpRight,
  Download as DownloadIcon,
  Smartphone,
  LogOut,
  Check,
} from "lucide-react";
import { motion } from "motion/react";
import type { ReleaseAsset } from "./local-build";
import { useFinnyReducedMotion } from "@/components/finny/useFinnyReducedMotion";
import { FinnyMascot } from "@/components/finny/FinnyMascot";
import { FinnyOnboarding } from "@/components/finny/FinnyOnboarding";
import { blank, type Profile } from "@/lib/engagement";
import { logout } from "@/lib/auth-context";
import { saveEngagement } from "./engagement";
import { Brand } from "@/components/Brand";
import "@/components/companion.css";
import "@/components/landscape.css";
import "./download.css";
const wishes = [
  "Improve my credit score",
  "Recover from missed payments",
  "Reduce my debt",
  "Prepare for a home loan",
  "Prepare for a personal loan",
  "Build my credit history",
  "Fix errors in my credit report",
  "Maintain healthy credit",
];
type Props = {
  localSize: number | null;
  release: ReleaseAsset | null;
  releaseVersion: string;
  androidReleaseUrl: string | null;
  githubReleaseUrl: string;
  owner: string;
  profile: Profile | null;
  readonlyProfile: boolean;
  today: string;
  device: "android" | "ios" | null;
  android: string | null;
  ios: string | null;
};
export default function Download({
  owner,
  localSize,
  release,
  releaseVersion,
  androidReleaseUrl,
  githubReleaseUrl,
  profile,
  readonlyProfile,
  today,
  device,
  android,
  ios,
}: Props) {
  const [draft, setDraft] = useState(profile ?? blank);
  const [setup, setSetup] = useState(!profile?.start);
  const [message, setMessage] = useState("");
  const reduce = useFinnyReducedMotion();
  const stores = [
    { id: "android", name: "Android", store: "Google Play", url: android },
    { id: "ios", name: "iPhone", store: "App Store", url: ios },
  ];
  if (device === "ios") stores.reverse();
  if (setup)
    return (
      <main className="fcGlass group/app skyPage finnySky">
        <FinnyOnboarding
          draft={draft}
          readOnly={readonlyProfile}
          wishes={wishes}
          today={today}
          nextTitle="Get FinCreds on your phone"
          onChange={(part) => setDraft((d) => ({ ...d, ...part }))}
          onExit={() => setSetup(false)}
          onComplete={async (final) => {
            setSetup(false);
            if (readonlyProfile) {
              setMessage(
                "Your answers were not saved. You can still download the app.",
              );
              return;
            }
            setDraft(final);
            setMessage("Saving your answers…");
            const ok = await saveEngagement(owner, final).catch(() => false);
            setMessage(
              ok
                ? "Your answers are saved."
                : "Your answers could not be saved. Reopen Finny to retry.",
            );
          }}
        />
      </main>
    );
  return (
    <main className="fcGet skyPage">
      <header className="skyBar">
        <Link href="/login/welcome">
          <Brand />
        </Link>
        <button onClick={logout}>
          <LogOut size={16} /> Sign out
        </button>
      </header>
      <motion.section
        initial={reduce ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32 }}
      >
        <div className="fcIntro">
          <FinnyMascot mood="wave" size="lg" reduceAnimations={!!reduce} />
          <div>
            <p className="fcReady">
              <Check size={16} /> Signed in
            </p>
            <h2>Take FinCreds with you</h2>
            <p>
              Use the same account on your phone to keep track of credit,
              payments and reminders.
            </p>
          </div>
        </div>
        <div className="fcStores">
          {stores.map((s) => (
            <article key={s.id}>
              <div>
                <Smartphone size={25} />
                <h3>{s.name}</h3>
                {s.url ? (
                  <a className="skyAction" href={s.url}>
                    Get it on {s.store} <ArrowUpRight size={17} />
                  </a>
                ) : (
                  <p>{s.store} release pending</p>
                )}
              </div>
              {s.url && (
                <QRCodeSVG
                  value={s.url}
                  size={100}
                  marginSize={4}
                  title={"Scan to open " + s.store}
                />
              )}
            </article>
          ))}
        </div>
        <div className="fcReleases" aria-label="Direct releases">
          <div className="fcReleaseHead">
            <h3>Releases · v{releaseVersion}</h3>
            <a
              href={githubReleaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="fcReleaseMetaLink"
            >
              GitHub release <ArrowUpRight size={15} />
            </a>
          </div>
          <div className="fcReleaseRow">
            <div>
              <strong>Android APK (arm64-v8a / armeabi-v7a / x86_64)</strong>
              <p>
                {release
                  ? `v${release.version} · ${(release.size / 1048576).toFixed(1)} MB · SHA-256 ${release.sha256.slice(0, 12)}… · Preview-signed build for direct install.`
                  : androidReleaseUrl
                    ? `v${releaseVersion} preview build available via release download.`
                    : "Release APK build is not yet available on this server."}
              </p>
              {androidReleaseUrl && (
                <p>
                  Keep the browser tab open and tap{" "}
                  <strong>Download anyway</strong> if your browser shows a
                  &ldquo;File might be harmful&rdquo; prompt.
                </p>
              )}
            </div>
            {androidReleaseUrl && (
              <a
                download={
                  androidReleaseUrl.startsWith("/") && release
                    ? release.filename
                    : undefined
                }
                href={androidReleaseUrl}
                rel={
                  androidReleaseUrl.startsWith("/")
                    ? undefined
                    : "noopener noreferrer"
                }
                className="fcReleaseBtn"
              >
                <DownloadIcon size={16} />
                Download APK
              </a>
            )}
          </div>
          <div className="fcReleaseRow">
            <div>
              <strong>iOS (.ipa / TestFlight)</strong>
              <p>
                Pending macOS / Xcode build — iOS apps cannot be compiled on
                Windows and require Apple Developer signing.
              </p>
            </div>
          </div>
        </div>
        {localSize && (
          <div className="fcBeta">
            <a download href="/download/android-test">
              Download Android test APK · {(localSize / 1048576).toFixed(1)} MB{" "}
              <ArrowUpRight size={16} />
            </a>
            <p>
              Local x64 emulator build. Requires the development API and port
              forwarding. For phone installs, use the published store listing
              when available.
            </p>
          </div>
        )}
        <div className="fcQuestion">
          <div>
            <h3>
              {draft.start
                ? "Review your goals with Finny"
                : "What would you like to improve?"}
            </h3>
            <p>
              {readonlyProfile
                ? "We couldn’t load your answers. Refresh to try again."
                : "Choose what you want to work on in the app."}
            </p>
          </div>
          {!readonlyProfile && (
            <button onClick={() => setSetup(true)}>
              {draft.start ? "Review answers" : "Talk to Finny"}{" "}
              <ArrowUpRight size={17} />
            </button>
          )}
        </div>
        <p role="status">{message}</p>
      </motion.section>
    </main>
  );
}
