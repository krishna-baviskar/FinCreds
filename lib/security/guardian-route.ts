import "server-only";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { body } from "./request-body";
import { appUrl } from "../env";
import { config, publicEnv } from "../config";
import { verified } from "./auth";
import { allowed } from "./rate-limit";
import { reply } from "./errors";
import { fields, stored } from "./decision-route";
import { creditReport } from "../domain/credit";
import { command, guardian, reduce, type State } from "../guardian/state";
import { schedule } from "../guardian/notifications";
import type { Book } from "../engines/planning/state-machine";
const report = z.uuid();
const schema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("load"), report }),
  z.strictObject({
    action: z.literal("change"),
    report,
    request: z.uuid(),
    revision: z.int().nonnegative(),
    command,
  }),
]);
export async function POST(req: Request) {
  try {
    if (
      !appUrl.success ||
      req.headers.get("origin") !== new URL(appUrl.data).origin
    )
      return reply(403, "Origin rejected");
    const session = await verified();
    if (!session) return reply(401, "Sign in again");
    if (req.headers.get("content-type")?.split(";")[0] !== "application/json")
      return reply(415, "JSON required");
    if (Number(req.headers.get("content-length")) > config.maxBytes)
      return reply(413, "Size limit");
    let timer, raw;
    try {
      raw = await Promise.race([
        body(req),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(Error()), 5000);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
    const job = schema.parse(raw);
    if (!(await allowed(session))) return reply(429, "Retry later");
    const { uid, db } = session;
    async function source(target: string) {
      const res = await db.rpc("fc_decision_input", { target });
      const x = stored.parse(res.data);
      const r = creditReport.parse({
        ...fields(x.report, "report"),
        scoreRecord: x.score ? fields(x.score) : null,
        accounts: x.accounts.map((a) => fields(a)),
        paymentHistory: x.history.map((a) => fields(a)),
        enquiries: x.enquiries.map((a) => fields(a)),
      });
      if (r.id !== target || r.userId !== uid) throw Error();
      return r;
    }
    const now = new Date().toISOString(),
      r = await source(job.report);
    const result = await db
      .from("guardian_books")
      .select("state")
      .eq("user_id", uid)
      .eq("report_id", r.id)
      .maybeSingle();
    if (result.error) return reply(503, "Guardian storage unavailable");
    const b = result.data ? (result.data.state as State) : guardian(r, now);
    if (b.userId !== uid || b.report !== r.id)
      return reply(403, "Record unavailable");
    if (job.action === "load") return reply(200, b);
    if (!b.receipts[job.request] && job.revision !== b.revision)
      return reply(409, "Reload Guardian");
    const c = job.command;
    let plan: Book | undefined;
    if (c.kind === "add" && c.item.action) {
      const res = await db
        .from("improvement_plan_versions")
        .select("state")
        .eq("user_id", uid)
        .eq("report_id", r.id)
        .eq("status", "active")
        .maybeSingle();
      plan = res.data?.state as Book;
    }
    const next = reduce(
      b,
      c,
      job.request,
      now,
      r,
      c.kind === "verify" ? await source(c.report) : undefined,
      plan,
    );
    if (next === b) return reply(200, b);
    const key = process.env.FINCREDS_GUARDIAN_SERVICE_KEY;
    if (!key || !publicEnv.success)
      return reply(503, "Guardian writes unavailable");
    const client = createClient(publicEnv.data.url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (url, opts) =>
          fetch(url, {
            ...opts,
            cache: "no-store",
            signal: AbortSignal.timeout(10000),
          }),
      },
    });
    const out = await client.rpc("fc_guardian_commit", {
      u: uid,
      r: r.id,
      k: job.request,
      expected: b.revision,
      b: next,
      events: next.journal.slice(b.journal.length),
      jobs: schedule(next, now),
    });
    return out.error || out.data !== next.revision
      ? reply(409, "Reload Guardian and check the change")
      : reply(200, next);
  } catch (e) {
    return e instanceof RangeError
      ? reply(413, "Size limit")
      : reply(400, "Check ownership, fields and current status");
  }
}
