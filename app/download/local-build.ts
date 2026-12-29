import "server-only";
import { stat } from "node:fs/promises";
import { join } from "node:path";
export const localApk = join(
  process.cwd(),
  ".fincreds-local",
  "FinCreds-emulator.apk",
);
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
