import locked from "../../tests/fixtures/reports/locked.json";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { verified } from "./auth";
import { appUrl } from "../env";
import { allowed } from "./rate-limit";
import { reply } from "./errors";
import { body } from "./request-body";
import { fields, stored } from "./decision-route";
import { creditReport, financialProfile } from "../domain/credit";
import { consentVersion, limits } from "../documents/model";
import { buildPayload, confirmation } from "../documents/confirmation";
import { validatePdf, extractPdf, extraction } from "../parsers/pdf-extractor";
import { parseBlocks } from "../parsers/registry";
import { config } from "../config";
import samples from "../../tests/fixtures/reports/samples.json";
export function syntheticLab() {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.FINCREDS_SYNTHETIC_LAB === "true"
  );
}
const localKey = randomBytes(32);
function ticket(uid: string, hash: string, size: number, expiry: number) {
  return createHmac("sha256", localKey)
    .update([uid, hash, size, expiry].join("/"))
    .digest("hex");
}
const value = z.int().min(0).max(1e12).optional();
const commands = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("list") }),
  z.strictObject({ action: z.literal("detail"), id: z.uuid() }),
  z.strictObject({
    action: z.literal("delete"),
    id: z.uuid(),
    confirmed: z.literal(true),
  }),
  z.strictObject({ action: z.literal("confirm"), job: confirmation }),
  z.strictObject({
    action: z.literal("profile"),
    confirmed: z.literal(true),
    changes: z.strictObject({
      monthly_net_income_paise: value,
      essential_expenses_paise: value,
      discretionary_expenses_paise: value,
      emergency_reserve_contribution_paise: value,
      available_liquid_savings_paise: value,
    }),
  }),
]);
async function bounded<T>(task: Promise<T>) {
  let timer;
  try {
    return await Promise.race([
      task,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(Error()), 6000);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
async function receive(req: Request) {
  const reader = req.body?.getReader();
  if (!reader) throw Error();
  const deadline = Date.now() + 6000;
  const chunks: Buffer[] = [];
  let length = 0;
  try {
    while (true) {
      const { value, done } = await bounded(reader.read());
      if (Date.now() > deadline) throw Error();
      if (done) break;
      length += value.length;
      if (length > limits.bytes || chunks.length > 2048) throw RangeError();
      chunks.push(Buffer.from(value));
    }
    return Buffer.concat(chunks);
  } finally {
    for (const chunk of chunks) chunk.fill(0);
    void reader.cancel().catch(() => {});
  }
}
export async function importRoute(req: Request) {
  try {
    if (
      !appUrl.success ||
      req.headers.get("origin") !== new URL(appUrl.data).origin
    )
      return reply(403, "Origin rejected");
    const session = await verified();
    if (!session) return reply(401, "Sign in again");
    const { uid, db } = session;
    if (!(await allowed(session))) return reply(429, "Try later");
    const type = req.headers.get("content-type")?.split(";")[0];
    if (type === "application/pdf" || type === "application/octet-stream") {
      if (!syntheticLab())
        return reply(403, "Uploads disabled. Use manual entry.");
      if (req.headers.get("x-import-consent") !== consentVersion)
        return reply(400, "Consent required");
      if (Number(req.headers.get("content-length")) > limits.bytes)
        return reply(413, "Size limit");
      const input = await bounded(receive(req));
      try {
        const framed = type === "application/octet-stream",
          n = framed ? input[0] : 0;
        if (framed && (!n || n > 128))
          return reply(400, "Invalid password length");
        const bytes = framed ? input.subarray(n + 1) : input;
        const hash = validatePdf(bytes, "application/pdf", "report.pdf"),
          known =
            locked.sha === hash
              ? samples[0]
              : samples.find((s) => s.sha === hash);
        if (!known || known.output.error)
          return reply(415, "Only supplied training PDFs are supported");
        try {
          const pending = extractPdf(
            bytes,
            framed ? input.toString("utf8", 1, n + 1) : undefined,
            req.signal,
          );
          const size = bytes.length;
          input.fill(0);
          const doc = await pending,
            expiry = Date.now() + limits.ttl;
          return reply(200, {
            hash,
            proof: { size, expiry, signature: ticket(uid, hash, size, expiry) },
            original: parseBlocks(doc.blocks),
          });
        } catch (e) {
          if (
            e instanceof Error &&
            ["password-required", "incorrect-password"].includes(e.message)
          )
            return reply(422, e.message);
          throw e;
        }
      } finally {
        input.fill(0);
      }
    }
    if (type !== "application/json") return reply(415, "JSON required");
    if (Number(req.headers.get("content-length")) > config.maxBytes)
      return reply(413, "Size limit");
    const cmd = commands.parse(await bounded(body(req)));
    if (cmd.action === "list") {
      const result = await db
        .from("credit_reports")
        .select(
          "id,bureau,report_date,imported_at,source,verification_status,coverage",
        )
        .eq("user_id", uid)
        .order("report_date", { ascending: false })
        .limit(50);
      if (result.error) return reply(503, "History unavailable");
      return reply(200, result.data);
    }
    if (cmd.action === "delete") {
      const result = await db
        .from("credit_reports")
        .delete()
        .eq("user_id", uid)
        .eq("id", cmd.id)
        .select("id")
        .maybeSingle();
      return result.data
        ? reply(200, result.data)
        : reply(403, "Record unavailable");
    }
    if (cmd.action === "profile") {
      const result = await db
        .from("financial_profiles")
        .update(cmd.changes)
        .eq("user_id", uid)
        .eq("source", "manual-entry")
        .select("id")
        .maybeSingle();
      return result.data
        ? reply(200, result.data)
        : reply(409, "Profile unavailable");
    }
    if (cmd.action === "detail") {
      const source = await db.rpc("fc_decision_input", { target: cmd.id });
      if (source.error) return reply(503, "Reports unavailable");
      if (!source.data) return reply(403, "Record unavailable");
      const r = stored.parse(source.data);
      const report = creditReport.parse({
        ...fields(r.report, "report"),
        accounts: r.accounts.map((a) => fields(a)),
        enquiries: r.enquiries.map((a) => fields(a)),
        paymentHistory: r.history.map((a) => fields(a)),
        scoreRecord: r.score ? fields(r.score) : null,
      });
      const profile = financialProfile.parse(fields(r.profile, "profile"));
      if (
        report.userId !== uid ||
        report.id !== cmd.id ||
        profile.userId !== uid
      )
        return reply(403, "Record unavailable");
      return reply(200, { report, profile });
    }
    const job = cmd.job;
    const sample =
      syntheticLab() && job.document
        ? locked.sha === job.document
          ? samples[0]
          : samples.find((s) => s.sha === job.document)
        : null;
    if (
      job.document &&
      (!sample ||
        !job.proof ||
        job.proof.expiry < Date.now() ||
        !timingSafeEqual(
          Buffer.from(job.proof.signature),
          Buffer.from(
            ticket(uid, job.document, job.proof.size, job.proof.expiry),
          ),
        ))
    )
      return reply(403, "Uploads disabled");
    if (!job.document && job.proof) return reply(400, "Unexpected proof");
    const payload = buildPayload(
      uid,
      job,
      sample ? parseBlocks(extraction.parse(sample.output).blocks) : null,
      job.proof?.size,
    );
    const saved = await db.rpc("fc_confirm_report", { payload });
    return saved.data && !saved.error
      ? reply(200, { id: saved.data })
      : reply(409, "Confirmation unavailable. Retry the same review.");
  } catch (e) {
    if (e instanceof RangeError) return reply(413, "Size limit");
    return reply(400, "Check the document, consent time and reviewed fields.");
  }
}
