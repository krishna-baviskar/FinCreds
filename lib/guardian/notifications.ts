import { z } from "zod";
import { indianCalendarDate } from "../domain/rates";
import { dayPlus } from "../engines/planning/model";
import { calendar, forecast } from "./payments";
import type { State } from "./state";
const hour = z.int().min(0).max(23);
export const preferences = z.strictObject({
  enabled: z.boolean().default(true),
  payments: z.boolean().default(true),
  reviews: z.boolean().default(true),
  disputes: z.boolean().default(true),
  statement: z.boolean().default(false),
  details: z.boolean().default(false),
  offsets: z
    .array(z.int().min(-7).max(30))
    .min(1)
    .max(10)
    .default([7, 3, 1, 0, -1]),
  zone: z.enum(["Asia/Kolkata", "UTC"]).default("Asia/Kolkata"),
  at: hour.default(9),
  quiet: hour.default(21),
  resume: hour.default(8),
});
export type Notification = {
  userId: string;
  key: string;
  entity: string;
  type: string;
  title: string;
  message: string;
  severity: string;
  scheduled: string;
  created: string;
  updated: string;
  expires: string;
  channel: "in-app";
  status: string;
  attempts: number;
  read: boolean;
  delivered?: string;
};
export function schedule(b: State, now: string) {
  const p = b.preferences,
    today = indianCalendarDate(now),
    jobs = new Map<string, Notification>();
  if (!p.enabled) return [];
  function add(
    entity: string,
    type: string,
    day: string,
    detail: string,
    severity = "informational",
  ) {
    if (day < dayPlus(today, -6) || day > dayPlus(today, 90)) return;
    let h = p.at;
    if (
      p.quiet !== p.resume &&
      (p.quiet < p.resume
        ? h >= p.quiet && h < p.resume
        : h >= p.quiet || h < p.resume)
    ) {
      if (h >= p.quiet && p.quiet > p.resume) day = dayPlus(day, 1);
      h = p.resume;
    }
    const scheduled = new Date(
      day +
        "T" +
        String(h).padStart(2, "0") +
        ":00:00" +
        (p.zone === "UTC" ? "Z" : "+05:30"),
    ).toISOString();
    const key = [b.userId, b.report, entity, type, scheduled, "in-app"].join(
      "|",
    );
    jobs.set(key, {
      userId: b.userId,
      key,
      entity,
      type,
      title: type,
      message: p.details ? detail : "Open FinCreds to review this item.",
      severity,
      scheduled,
      created: now,
      updated: now,
      expires: new Date(Date.parse(scheduled) + 604800000).toISOString(),
      channel: "in-app",
      status: "scheduled",
      attempts: 0,
      read: b.read.includes(key),
    });
  }
  if (p.payments) {
    for (const o of calendar(b, today)) {
      if (!o.due || o.state !== "open" || o.remaining === null) continue;
      const statement = p.statement && o.type === "card" && o.statementLeft;
      if (!o.remaining && !statement) continue;
      for (const n of p.offsets) {
        if (!o.remaining && n < 0) continue;
        add(
          o.id,
          !o.remaining
            ? "Statement review"
            : n < 0
              ? "Overdue"
              : o.action
                ? "Plan action"
                : "Payment",
          dayPlus(o.due, -n),
          o.title,
          n <= 0 ? "high" : "moderate",
        );
      }
    }
    const gap = forecast(b, today, 90).shortfalls[0];
    if (gap)
      add(
        b.report,
        "Cash warning",
        gap.day,
        "Recheck scheduled funds",
        "critical",
      );
  }
  if (p.disputes)
    for (const x of b.disputes)
      if (x.follow && !["archived", "withdrawn", "resolved"].includes(x.status))
        add(
          x.id,
          x.status === "correction-reported"
            ? "Updated report review"
            : "Dispute follow-up",
          x.follow,
          x.field,
        );
  if (p.reviews)
    add(
      b.report,
      "Financial review",
      b.nextReview,
      "Review goals and obligations",
    );
  if (jobs.size > 2202) throw Error("Reduce reminder frequency");
  return [...jobs.values()].sort((a, b) =>
    a.scheduled.localeCompare(b.scheduled),
  );
}
export function retry(attempts: number, now: string) {
  return attempts >= 4
    ? null
    : new Date(
        Date.parse(now) + 60000 * 2 ** Math.max(0, attempts - 1),
      ).toISOString();
}
type Provider = {
  validateConfiguration: () => boolean;
  getCapabilities: () => string[];
  send: (job: Notification) => Promise<string>;
};
const disabled: Provider = {
  validateConfiguration: () => false,
  getCapabilities: () => [],
  send: async () => {
    throw Error("External delivery disabled");
  },
};
export const providers: Record<string, Provider> = {
  email: disabled,
  "web-push": disabled,
  "in-app": {
    validateConfiguration: () => true,
    getCapabilities: () => ["inbox"],
    send: async () => "queued",
  },
  test: {
    validateConfiguration: () => true,
    getCapabilities: () => ["simulation only"],
    send: async () => "simulated",
  },
};
