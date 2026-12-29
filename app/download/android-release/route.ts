import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { verified } from "@/lib/security/auth";
import { localRelease, localReleaseApk } from "../local-build";

export const runtime = "nodejs";

export async function GET() {
  const release = await localRelease();
  if (!release) return new Response(null, { status: 404 });
  if (!(await verified(true)))
    return new Response(null, {
      status: 401,
      headers: { "Cache-Control": "no-store" },
    });
  const body = Readable.toWeb(
    createReadStream(localReleaseApk),
  ) as ReadableStream<Uint8Array>;
  return new Response(body, {
    headers: {
      "Content-Type": "application/vnd.android.package-archive",
      "Content-Disposition": `attachment; filename="${release.filename}"`,
      "Content-Length": String(release.size),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
