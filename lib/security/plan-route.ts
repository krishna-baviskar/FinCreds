import { isDeepStrictEqual } from "node:util";
import { z } from "zod";
import { verified } from "./auth";
import { allowed } from "./rate-limit";
import { appUrl } from "../env";
import { reply } from "./errors";
import { config } from "../config";
import { body } from "./request-body";
import { stored, fields } from "./decision-route";
import { defaults } from "../domain/decision-examples";
import { decisionRequest } from "../domain/decisions";
import { indianCalendarDate } from "../domain/rates";
import { command, options } from "../engines/planning/model";
import { apply, type Book } from "../engines/planning/state-machine";
import {
  draft,
  recheck,
  refreshed,
} from "../engines/adaptation/plan-recalculation";
import { observe } from "../engines/progress/verification-engine";
import { validate } from "../engines/planning/improvement-plan-engine";
const id = z.uuid();
const schema = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("list"),
    offset: z.int().min(0).max(10000).default(0),
  }),
  z.strictObject({ action: z.literal("get"), id }),
  z.strictObject({
    action: z.literal("generate"),
    reportId: id,
    parent: id.optional(),
    requestId: id,
    options,
  }),
  z.strictObject({
    action: z.literal("change"),
    id,
    requestId: id,
    revision: z.int().nonnegative(),
    command,
  }),
]);
export async function planRoute(req: Request) {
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
    if (!(await allowed(session)))
      return reply(429, "Too many requests. Retry later.");
    const { uid, db } = session;
    const now = new Date().toISOString(),
      day = indianCalendarDate(now);
    const versions = () => db.from("improvement_plan_versions");
    async function read(key: string) {
      const result = await versions()
        .select("state,status,user_id,report_id,revision")
        .eq("id", key)
        .eq("user_id", uid)
        .maybeSingle();
      if (!result.data) return null;
      const b = result.data.state as Book;
      if (
        result.data.user_id !== uid ||
        b.plan.userId !== uid ||
        b.plan.id !== key ||
        b.plan.reportId !== result.data.report_id ||
        b.plan.status !== result.data.status ||
        b.revision !== result.data.revision ||
        validate(b.plan) === "invalid"
      )
        return null;
      return b;
    }
    async function source(reportId: string) {
      const res = await db.rpc("fc_decision_input", { target: reportId });
      if (!res.data) throw Error();
      const x = stored.parse(res.data);
      const input = decisionRequest.parse({
        ...defaults(),
        proposed: undefined,
        asOf: day,
        profile: fields(x.profile, "profile"),
        report: {
          ...fields(x.report, "report"),
          scoreRecord: x.score ? fields(x.score) : null,
          accounts: x.accounts.map((a) => fields(a)),
          paymentHistory: x.history.map((a) => fields(a)),
          enquiries: x.enquiries.map((a) => fields(a)),
        },
      });
      if (input.report.id !== reportId || input.report.userId !== uid)
        throw Error();
      return { input, raw: res.data };
    }
    if (job.action === "list") {
      const res = await versions()
        .select("id,parent_id,version,status,report_id,created_at,activated_at")
        .eq("user_id", uid)
        .order("created_at", { ascending: false })
        .range(job.offset, job.offset + 19);
      return res.error
        ? reply(503, "Plan history unavailable")
        : reply(200, res.data);
    }
    if (job.action === "get") {
      const b = await read(job.id);
      return b ? reply(200, b) : reply(403, "Plan unavailable");
    }
    const key = job.action === "generate" ? job.requestId : job.id;
    const previous = await db
      .from("plan_events")
      .select("plan_id")
      .eq("user_id", uid)
      .eq("id", job.requestId)
      .maybeSingle();
    if (previous.data) {
      const saved = previous.data.plan_id === key ? await read(key) : null;
      if (saved && job.action === "generate") {
        const a = options.parse(
          Object.fromEntries(
            Object.keys(options.shape).map((k) => [
              k,
              saved.plan.config[k as keyof typeof saved.plan.config],
            ]),
          ),
        );
        if (
          saved.plan.reportId !== job.reportId ||
          saved.plan.parent !== (job.parent ?? null) ||
          !isDeepStrictEqual(JSON.parse(JSON.stringify(a)), job.options)
        )
          return reply(409, "Request conflict");
      }
      if (
        saved &&
        job.action === "change" &&
        saved.journal.find((e) => e.id === job.requestId)?.intent !==
          JSON.stringify(job.command)
      )
        return reply(409, "Request conflict");
      return saved ? reply(200, saved) : reply(409, "Request conflict");
    }
    const priorId = job.action === "generate" ? job.parent : job.id;
    const prior = priorId ? await read(priorId) : null;
    if (priorId && !prior) return reply(403, "Plan unavailable");
    const target =
      job.action === "generate" ? job.reportId : prior!.plan.reportId;
    const snap = await source(target);
    const checkLatest = async () => {
      const latest = await db
        .from("credit_reports")
        .select("id,report_date")
        .eq("user_id", uid)
        .eq("bureau", snap.input.report.bureau)
        .order("report_date", { ascending: false, nullsFirst: false })
        .limit(1)
        .maybeSingle();
      return (
        !latest.error &&
        !!latest.data &&
        (!latest.data.report_date ||
          latest.data.report_date <= (snap.input.report.reportDate ?? ""))
      );
    };
    let next: Book;
    if (job.action === "generate") {
      if (!(await checkLatest()))
        return reply(409, "Choose the latest compatible report.");
      next = draft(
        snap.input,
        {
          ...job.options,
          id: key,
          now,
          parent: priorId ?? null,
          version: (prior?.plan.version ?? 0) + 1,
        },
        prior ?? undefined,
      );
    } else {
      if (!prior || prior.revision !== job.revision)
        return reply(409, "Reload the current version.");
      const c = job.command;
      if (
        (c.kind === "plan" && c.to === "active") ||
        (c.kind === "action" && c.to === "completed" && c.amount)
      ) {
        if (!(await checkLatest()))
          return reply(409, "A newer report needs review.");
        const parent = prior.plan.parent ? await read(prior.plan.parent) : null;
        try {
          recheck(prior, refreshed(snap.input, parent ?? undefined));
        } catch {
          return reply(
            409,
            "Financial inputs changed. Review a revised draft.",
          );
        }
      }
      const obs =
        c.kind === "observe"
          ? observe(
              prior,
              snap.input.report,
              refreshed((await source(c.reportId)).input, prior),
              day,
            )
          : c.kind === "balance"
            ? observe(prior, snap.input.report, snap.input, c.day, c)
            : undefined;
      next = apply(prior, c, job.requestId, now, obs);
    }
    const result = await db.rpc("fc_commit_plan", {
      request_id: job.requestId,
      expected_revision: job.action === "generate" ? -1 : job.revision,
      parent_revision_input:
        job.action === "generate" ? (prior?.revision ?? null) : null,
      expected_source: snap.raw,
      book: next,
      entries: next.journal.slice(
        job.action === "generate" ? 0 : prior!.journal.length,
      ),
    });
    return result.error || result.data !== key
      ? reply(409, "Refresh and check the active plan or source records.")
      : reply(200, next);
  } catch (e) {
    return e instanceof RangeError
      ? reply(413, "Size limit")
      : reply(400, "Check dates, funding, source data and prerequisites.");
  }
}
