import "server-only";
import { publish } from "../../push";
import { createClient } from "@supabase/supabase-js";
import { verified } from "../../security/auth";
import { allowed } from "../../security/rate-limit";
import { appUrl } from "../../env";
import { reply } from "../../security/errors";
import { config, publicEnv } from "../../config";
import { body } from "../../security/request-body";
import { stored, fields } from "../../security/decision-route";
import { defaults } from "../../domain/decision-examples";
import { decisionRequest } from "../../domain/decisions";
import { indianCalendarDate } from "../../domain/rates";
import type { Book } from "../../engines/planning/state-machine";
import type { State } from "../../guardian/state";
import { configured } from "./gemini";
import { route } from "./intent";
import { coach } from "./orchestrator";
import { registry } from "./tools";
import { job, thread, empty, append } from "./memory";
import type { Context } from "./context";
import { scrub } from "./provider";
const limit = (k: string, d: number, max: number) => {
  const n = Number(process.env[k]);
  return Number.isInteger(n) && n > 0 && n <= max ? n : d;
};
export async function POST(req: Request) {
  try {
    if (
      !appUrl.success ||
      req.headers.get("origin") !== new URL(appUrl.data).origin
    )
      return reply(403, "Origin rejected");
    const started = performance.now();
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
    const j = job.parse(raw);
    if (!(await allowed(session))) return reply(429, "Retry later");
    const { uid, db } = session;
    const read = () =>
      db
        .from("ai_conversations")
        .select("id,title,revision,language,turns")
        .eq("user_id", uid)
        .eq("report_id", j.report);
    const providers = configured();
    const key = process.env.FINCREDS_COACH_SERVICE_KEY;
    if (j.action === "list") {
      let list = db
        .from("ai_conversations")
        .select("id,title,revision")
        .eq("user_id", uid)
        .eq("report_id", j.report);
      if (j.search) list = list.ilike("title", "%" + j.search + "%");
      const res = await list
        .order("updated_at", { ascending: false })
        .range(j.offset, j.offset + 14);
      return res.error
        ? reply(503, "History unavailable")
        : reply(200, {
            items: res.data,
            provider: providers[0]?.id ?? null,
            persistence: !!key,
          });
    }
    const old = await read().eq("id", j.id).maybeSingle();
    if (old.error) return reply(503, "Conversation unavailable");
    if (!old.data && (j.action !== "ask" || j.revision !== 0))
      return reply(403, "Conversation unavailable");
    let t = old.data ? thread.parse(old.data) : empty(j.id);
    if (j.action === "get") return reply(200, { thread: t });
    if (j.revision !== t.revision) return reply(409, "Reload conversation");
    if (j.action === "decide") {
      const result = await db.rpc("fc_ai_decide", {
        thread: j.id,
        k: j.proposal,
        approve: j.approve,
        expected: j.revision,
      });
      if (result.error)
        return reply(
          409,
          "Proposal expired or sources changed. Refresh and ask again.",
        );
      const updated = await read().eq("id", j.id).single();
      return reply(200, { receipt: result.data, thread: updated.data });
    }
    if (!key || !publicEnv.success)
      return reply(503, "Coach storage unavailable");
    const service = createClient(publicEnv.data.url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (url, options) =>
          fetch(url, {
            ...options,
            cache: "no-store",
            signal: AbortSignal.timeout(8000),
          }),
      },
    });
    const requestId = crypto.randomUUID();
    const usage = (finish: boolean) =>
      service.rpc("fc_ai_usage", {
        u: uid,
        k: requestId,
        daily: limit("COACH_DAILY", 60, 500),
        parallel_limit: limit("COACH_PARALLEL", 2, 5),
        finish,
      });
    const write = (proposal: unknown) =>
      service.rpc("fc_ai_write", {
        u: uid,
        r: j.report,
        thread: t.id,
        expected: j.revision,
        label: t.title,
        lang: t.language,
        history: t.turns,
        proposal,
        remove_thread: j.action === "delete",
      });
    if (j.action !== "ask") {
      if (j.action === "rename") t = { ...t, title: scrub(j.title) };
      const res = await write(null);
      return res.error
        ? reply(409, "Refresh history")
        : reply(200, { thread: { ...t, revision: res.data } });
    }
    if (j.input.conversation !== t.id)
      return reply(400, "Conversation mismatch");
    if (!(await usage(false)).data) return reply(429, "Coach limit reached");
    try {
      const now = new Date().toISOString(),
        day = indianCalendarDate(now);
      async function snapshot(target: string) {
        const res = await db.rpc("fc_decision_input", { target });
        const x = stored.parse(res.data);
        const input = decisionRequest.parse({
          ...defaults(),
          budgetPaise: 0,
          unexpectedPaise: 0,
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
        if (input.report.id !== target || input.report.userId !== uid)
          throw Error();
        return input;
      }
      const stamp = async () => {
        const x = await db.rpc("fc_ai_version", { r: j.report });
        if (!x.data || x.error) throw Error();
        return x.data;
      };
      const version = await stamp(),
        d = await snapshot(j.report);
      const c: Context = { uid, d, version, now, demo: false };
      const last = t.turns.at(-1)?.question,
        intent = route(j.input.question, last),
        groups = intent.tools.map((n) => registry.get(n)?.context);
      const a = j.input.arguments;
      if (
        intent.operation ||
        groups.includes("planning") ||
        groups.includes("guardian") ||
        groups.includes("dispute") ||
        a.obligation ||
        a.dispute
      ) {
        const res = await db
          .from("guardian_books")
          .select("state")
          .eq("user_id", uid)
          .eq("report_id", j.report)
          .maybeSingle();
        if (res.error) throw Error();
        c.ledger = res.data?.state as State | undefined;
      }
      if (
        intent.operation ||
        groups.includes("planning") ||
        groups.includes("finance") ||
        groups.includes("simulation") ||
        a.goal ||
        a.action
      ) {
        const plans = () =>
          db
            .from("improvement_plan_versions")
            .select("state")
            .eq("user_id", uid)
            .eq("report_id", j.report);
        const live = await plans()
          .in("status", ["active", "paused"])
          .maybeSingle();
        if (live.error) throw Error();
        c.plan = live.data?.state as Book | undefined;
        if (c.plan) {
          d.terms = c.plan.plan.config.terms;
          d.strategy = c.plan.plan.config.strategy;
          d.budgetPaise = c.plan.plan.budget;
          if (c.plan.plan.parent)
            c.previous = (
              await plans().eq("id", c.plan.plan.parent).maybeSingle()
            ).data?.state as Book | undefined;
        }
        if (intent.operation === "activate_plan")
          c.pending = (
            await plans()
              .eq("status", "draft")
              .order("created_at", { ascending: false })
              .limit(1)
              .maybeSingle()
          ).data?.state as Book | undefined;
      }
      if (
        intent.tools.includes("compare_credit_reports") &&
        d.report.reportDate
      ) {
        const prior = await db
          .from("credit_reports")
          .select("id")
          .eq("user_id", uid)
          .eq("bureau", d.report.bureau)
          .lt("report_date", d.report.reportDate)
          .order("report_date", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (prior.data) c.old = (await snapshot(prior.data.id)).report;
      }
      const answer = await coach(c, j.input, {
        last,
        signal: req.signal,
        providers,
        limits: {
          duration: Math.max(0, 30000 - (performance.now() - started)),
          tools: limit("COACH_TOOLS", 6, 6),
          timeout: limit("COACH_TIMEOUT_MS", 5000, 10000),
          input: limit("COACH_INPUT", 1200, 4000),
          output: limit("COACH_OUTPUT", 80, 500),
        },
        trace: (e) =>
          console.info(
            "coach",
            requestId,
            e.event,
            e.tool ?? "",
            Math.round(e.ms ?? 0),
          ),
      });
      if (req.signal.aborted || (await stamp()) !== version)
        return reply(409, "Sources changed. Retry.");
      t = append(t, answer.question, answer.result);
      const saved = await write(answer.prepared ?? null);
      if (!saved.error && answer.result.mode === "ai-assisted")
        await publish(uid, answer.result.summary).catch(() =>
          console.warn("Coach notification unavailable"),
        );
      return saved.error
        ? reply(409, "Refresh the conversation")
        : reply(200, { thread: t });
    } finally {
      await usage(true);
    }
  } catch (e) {
    return e instanceof RangeError
      ? reply(413, "Size limit")
      : reply(400, "Check selected report, conversation and required inputs.");
  }
}
