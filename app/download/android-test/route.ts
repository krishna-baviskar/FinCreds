import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { verified } from "@/lib/security/auth";
import { localApk, localBuild } from "../local-build";
export const runtime = "nodejs";
export async function GET(request: Request) {
  const size = await localBuild(request.headers.get("host"));
  if (!size) return new Response(null, { status: 404 });
  if (!(await verified(true)))
    return new Response(null, {
      status: 401,
      headers: { "Cache-Control": "no-store" },
    });
  const body = Readable.toWeb(
    createReadStream(localApk),
  ) as ReadableStream<Uint8Array>;
  return new Response(body, {
    headers: {
      "Content-Type": "application/vnd.android.package-archive",
      "Content-Disposition": 'attachment; filename="FinCreds-emulator-x64.apk"',
      "Content-Length": String(size),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
