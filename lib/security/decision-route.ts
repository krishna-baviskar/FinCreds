import { workspaceRequest, analyze } from "../engines/simulation/analysis";
import { twin } from "../engines/simulation/financial-simulator";
import { verified } from "./auth";
import { allowed } from "./rate-limit";
import { reply } from "./errors";
import { logFailure } from "./privacy";
import { appUrl } from "../env";
import { config } from "../config";
import {
  apiRequest,
  decisionRequest,
  type Operation,
} from "../domain/decisions";
import { evaluate } from "../engines/recommendations";
import { z } from "zod";
import { body } from "./request-body";
const record = z.record(z.string(), z.unknown());
export const stored = z.strictObject({
  report: record,
  profile: record,
  accounts: z.array(record).max(100),
  history: z.array(record).max(5000),
  enquiries: z.array(record).max(1000),
  score: record.nullable(),
});
export function fields(
  row: Record<string, unknown>,
  kind: "report" | "profile" | "child" = "child",
) {
  return Object.fromEntries(
    Object.entries(row)
      .filter(
        ([k]) =>
          kind === "report" ||
          (k !== "created_at" && (kind === "profile" || k !== "updated_at")),
      )
      .map(([k, v]) => [
        k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase()),
        v,
      ]),
  );
}
export function decisionRoute(operation: Operation | "simulate") {
  return async function POST(req: Request) {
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
        return reply(413, "Request too large");
      let input: unknown, timer;
      try {
        input = await Promise.race([
          body(req),
          new Promise((_, reject) => {
            timer = setTimeout(() => reject(new Error()), 5000);
          }),
        ]);
      } catch (e) {
        return e instanceof RangeError
          ? reply(413, "Request too large")
          : e instanceof SyntaxError
            ? reply(400, "Invalid JSON")
            : reply(408, "Request timed out");
      } finally {
        clearTimeout(timer);
      }
      const parsed = (
        operation === "simulate" ? workspaceRequest : apiRequest
      ).safeParse(input);
      if (
        !parsed.success ||
        (operation === "readiness" && !parsed.data.settings.proposed)
      )
        return reply(400, "Invalid planning request");
      if (!(await allowed(session))) return reply(429, "Try again later");
      const { reportId, settings, persist } = parsed.data;
      const source = await session.db.rpc("fc_decision_input", {
        target: reportId,
      });
      if (source.error) return reply(503, "Financial records unavailable");
      if (!source.data) return reply(403, "Access denied");
      const raw = stored.safeParse(source.data);
      if (!raw.success) return reply(422, "Check portfolio size or profile");
      const { report, profile, accounts, history, enquiries, score } = raw.data;
      if (
        report.user_id !== session.uid ||
        report.id !== reportId ||
        profile.user_id !== session.uid ||
        [...accounts, ...history, ...enquiries, ...(score ? [score] : [])].some(
          (row) => row.user_id !== session.uid || row.report_id !== reportId,
        )
      )
        return reply(403, "Access denied");
      if (
        Object.keys(settings.terms).some(
          (id) => !accounts.some((a) => a.id === id),
        )
      )
        return reply(403, "Access denied");
      const request = decisionRequest.safeParse({
        ...settings,
        profile: fields(profile, "profile"),
        report: {
          ...fields(report, "report"),
          scoreRecord: score ? fields(score) : null,
          accounts: accounts.map((a) => fields(a)),
          paymentHistory: history.map((h) => fields(h)),
          enquiries: enquiries.map((e) => fields(e)),
        },
      });
      if (!request.success) return reply(422, "Check source records");

      if (operation === "simulate") {
        const job = workspaceRequest.parse(input);
        if (job.load) {
          const saved = await session.db
            .from("financial_scenarios")
            .select("id,inputs,outcome,engine_version,revision,created_at")
            .eq("user_id", session.uid)
            .eq("report_id", reportId)
            .eq("id", job.load)
            .maybeSingle();
          return saved.data
            ? reply(200, saved.data)
            : reply(403, "Access denied");
        }
        const own = (id: string) => accounts.some((a) => a.id === id);
        if (
          job.plans.some((p) =>
            p.actions.some(
              (e) =>
                ("account" in e && e.account && !own(e.account)) ||
                ("accounts" in e && e.accounts.some((id) => !own(id))),
            ),
          ) ||
          (job.goal?.account && !own(job.goal.account))
        )
          return reply(403, "Access denied");
        const actual = twin(request.data, "ACTUAL");
        const projection = analyze(actual, job.plans, job.goal);
        let id = null;
        if (persist) {
          const saved = await session.db.rpc("fc_save_projection", {
            target: reportId,
            expected: source.data,
            parent: job.parent,
            params: job,
            result_data: projection,
          });
          if (saved.error || !saved.data)
            return reply(409, "Could not save projection");
          id = saved.data;
        }
        return reply(200, { id, actual, projection });
      }
      const result = evaluate(request.data, operation);
      if (result.plans.some((p) => p.status === "invalid"))
        return reply(422, "Unsupported calculation");
      if (!persist) return reply(200, result);
      const saved = await session.db.rpc("fc_save_decision", {
        target: reportId,
        expected: source.data,
        operation_name: operation,
        params: settings,
        outcome: result,
      });
      if (saved.error || !saved.data)
        return reply(409, "Could not save. Refresh records before retrying.");
      return reply(200, { ...result, runId: saved.data });
    } catch {
      logFailure("request_failed");
      return reply(422, "Calculation unavailable");
    }
  };
}
