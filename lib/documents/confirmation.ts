import { z } from "zod";
import { createHash } from "node:crypto";
import { advance, consentVersion, limits, rows } from "./model";
import type { Extraction } from "../parsers/registry";
import { review } from "./review";
export const confirmation = z.strictObject({
  id: z.uuid(),
  confirmed: z.literal(true),
  consentVersion: z.literal(consentVersion),
  consentAt: z.iso.datetime(),
  rows,
  proof: z
    .strictObject({
      size: z.int().min(1).max(limits.bytes),
      expiry: z.int(),
      signature: z.string().regex(/^[a-f0-9]{64}$/),
    })
    .optional(),
  document: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .optional(),
  complete: z.boolean(),
});
export function snake(input: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(input).map(([k, v]) => [
      k.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase()),
      v,
    ]),
  );
}
export function buildPayload(
  uid: string,
  request: unknown,
  original: Extraction | null = null,
  size?: number,
) {
  const job = confirmation.parse(request),
    stamp = new Date().toISOString();
  if (
    !!job.document !== !!original ||
    Date.parse(job.consentAt) > Date.now() + 60000 ||
    Date.now() - Date.parse(job.consentAt) > limits.ttl
  )
    throw Error("Expired");
  const result = review(job.rows, original, uid, stamp, crypto.randomUUID());
  if (!result.report || !result.profile) throw Error("Review required");
  const status = advance("requires-review", "confirmed");
  const { accounts, enquiries, paymentHistory, scoreRecord, ...r } =
    result.report;
  if (!job.complete) r.coverage = "partial";
  const child = (v: Record<string, unknown>) =>
    snake({ ...v, createdAt: stamp, updatedAt: stamp });
  return {
    id: job.id,
    confirmed: status === "confirmed",
    consentVersion,
    consentAt: job.consentAt,
    fingerprint:
      job.document ??
      createHash("sha256")
        .update("manual/" + job.id)
        .digest("hex"),
    parser: original?.parser ?? "manual-1",
    format: original?.detection.format ?? null,
    mime: original ? "application/pdf" : null,
    size: size ?? null,
    report: snake(r),
    profile: snake({ ...result.profile, createdAt: stamp }),
    accounts: accounts.map(child),
    history: paymentHistory.map(child),
    enquiries: enquiries.map(child),
    score: child(scoreRecord!),
    provenance: {
      fields: result.fields
        .filter((f) => f.section !== "profile")
        .map((f) => ({
          ...f,
          raw: f.raw && f.corrected ? "[corrected]" : null,
          normalized: undefined,
        })),
      changes: result.changes,
      complete: job.complete,
      links: {
        accounts: job.rows
          .filter((r) => r.section === "account")
          .map((r, i) => [r.id, accounts[i].id]),
        payments: job.rows
          .filter((r) => r.section === "payment")
          .map((r, i) => [r.id, paymentHistory[i].id]),
        enquiries: job.rows
          .filter((r) => r.section === "enquiry")
          .map((r, i) => [r.id, enquiries[i].id]),
      },
    },
  };
}
