import "server-only";
import { createHash } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";

export const RELEASE_VERSION = "1.0.0";
export const RELEASE_FILENAME = `FinCreds-v${RELEASE_VERSION}-android.apk`;
export const PUBLIC_RELEASE_PAGE_URL = `https://github.com/krishna-baviskar/FinCreds/releases/tag/v${RELEASE_VERSION}`;
export const PUBLIC_ANDROID_APK_URL = `https://github.com/krishna-baviskar/FinCreds/releases/download/v${RELEASE_VERSION}/${RELEASE_FILENAME}`;
export const PUBLIC_ANDROID_RELEASE_META: ReleaseAsset = {
  version: RELEASE_VERSION,
  filename: RELEASE_FILENAME,
  size: 60168661,
  sha256: "176c3260256477a2b354162e9f78b8e157491be3a8fe7aa8437387f4f6a63145",
};
export const localApk = join(
  process.cwd(),
  ".fincreds-local",
  "FinCreds-emulator.apk",
);
export const localReleaseApk = join(
  process.cwd(),
  ".fincreds-local",
  "releases",
  RELEASE_FILENAME,
);

export type ReleaseAsset = {
  version: string;
  filename: string;
  size: number;
  sha256: string;
};

let cachedRelease: { key: string; asset: ReleaseAsset } | null = null;

export async function localBuild(host: string | null) {
  if (
    process.env.NODE_ENV !== "development" ||
    !host ||
    !/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host)
  )
    return null;
  try {
    const file = await stat(localApk);
    return file.isFile() && file.size > 0 ? file.size : null;
  } catch {
    return null;
  }
}

export async function localRelease(): Promise<ReleaseAsset | null> {
  try {
    const file = await stat(localReleaseApk);
    if (!file.isFile() || file.size <= 0) return null;
    const key = `${file.size}:${file.mtimeMs}`;
    if (cachedRelease?.key === key) return cachedRelease.asset;
    const bytes = await readFile(localReleaseApk);
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    const asset: ReleaseAsset = {
      version: RELEASE_VERSION,
      filename: RELEASE_FILENAME,
      size: file.size,
      sha256,
    };
    cachedRelease = { key, asset };
    return asset;
  } catch {
    return null;
  }
}
