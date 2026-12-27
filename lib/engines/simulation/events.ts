import { z } from "zod";
import { date, rate, anchoredMonth } from "../../domain/rates";
import { strategies } from "../../domain/decisions";
export const value = z.int().min(0).max(1e12);
const amount = value.positive(),
  account = z.uuid(),
  percent = z.number().min(0).max(100);
const once = z.literal("once").default("once");
const base = z.strictObject({
  id: z.string().regex(/^[a-zA-Z0-9_-]{1,50}$/),
  date,
  frequency: z.enum(["once", "monthly"]).default("once"),
  end: date.optional(),
  enabled: z.boolean().default(true),
  assumptions: z.string().max(160).default("Hypothetical monthly settlement"),
});
const loan = {
  frequency: once,
  principal: amount,
  rate: rate.max(100),
  months: z.int().min(1).max(360),
  fee: value,
};
const change = {
  amount: amount.optional(),
  percent: percent.optional(),
  until: date.optional(),
  frequency: once,
};
export const event = z
  .discriminatedUnion("type", [
    base.extend({
      type: z.literal("pay"),
      amount,
      account: account.optional(),
      frequency: once,
    }),
    base.extend({
      type: z.literal("monthly"),
      amount,
      account: account.optional(),
      frequency: z.literal("monthly"),
    }),
    base.extend({ type: z.literal("spend"), amount, account }),
    base.extend({ type: z.literal(["limitUp", "limitDown"]), amount, account }),
    base.extend({
      type: z.literal([
        "incomeUp",
        "incomeDown",
        "essentialUp",
        "essentialDown",
      ]),
      ...change,
    }),
    base.extend({
      type: z.literal(["discretionary", "reserve"]),
      amount: value,
      frequency: once,
      until: date.optional(),
    }),
    base.extend({ type: z.literal("withdraw"), amount }),
    base.extend({ type: z.literal("unexpected"), amount, frequency: once }),
    base.extend({
      type: z.literal("rate"),
      account,
      rate,
      frequency: once,
      until: date.optional(),
    }),
    base.extend({
      type: z.literal("prepay"),
      account,
      amount,
      fee: value,
      option: z.enum(["tenure", "emi"]),
    }),
    base.extend({
      type: z.literal("borrow"),
      ...loan,
      kind: z.enum(["personal-loan", "vehicle-loan", "home-loan", "other"]),
    }),
    base.extend({
      type: z.literal("transfer"),
      frequency: once,
      account,
      amount,
      limit: amount,
      fee: value,
      tax: value,
      rate,
      promo: z.int().min(0).max(120),
      after: rate.nullable(),
      payment: amount,
    }),
    base.extend({
      type: z.literal("consolidate"),
      ...loan,
      accounts: z.array(account).min(2).max(20),
      foreclosure: value,
      other: value,
    }),
    base.extend({ type: z.literal(["close", "delay"]), account }),
    base.extend({
      type: z.literal("strategy"),
      strategy: z.enum(strategies),
      frequency: once,
    }),
  ])
  .superRefine((a, c) => {
    const bad = (message: string) => c.addIssue({ code: "custom", message });
    if (a.end && (a.frequency !== "monthly" || a.end < a.date))
      bad("Check recurrence dates");
    if ("until" in a && a.until && a.until <= a.date)
      bad("Recovery must follow start");
    if (
      "percent" in a ||
      ["incomeUp", "incomeDown", "essentialUp", "essentialDown"].includes(
        a.type,
      )
    ) {
      if (
        ("percent" in a && a.percent !== undefined) ===
        ("amount" in a && a.amount !== undefined)
      )
        bad("Supply either percent or amount");
    }
    if (
      a.type === "consolidate" &&
      new Set(a.accounts).size !== a.accounts.length
    )
      bad("Repeated debt");
  });
export type Action = z.output<typeof event>;
export const scenario = z
  .strictObject({
    name: z.string().trim().min(1).max(60).default("Proposal"),
    horizon: z.int().min(1).max(120),
    risk: z.boolean().default(false),
    strategy: z.enum(strategies).default("hybrid"),
    actions: z.array(event).max(100),
  })
  .refine(
    (p) => new Set(p.actions.map((a) => a.id)).size === p.actions.length,
    "Duplicate identifier",
  );
export type Scenario = z.output<typeof scenario>;
export function stage(a: Action) {
  if (a.type === "close") return 4;
  if (["pay", "monthly", "prepay"].includes(a.type)) return 3;
  if (["borrow", "transfer", "consolidate", "spend", "delay"].includes(a.type))
    return 2;
  return 1;
}
export function schedule(start: string, p: Scenario) {
  const events: Action[] = [],
    outside: Action[] = [];
  const last = anchoredMonth(start, p.horizon - 1).slice(0, 7);
  for (const a of p.actions) {
    if (!a.enabled) continue;
    if (a.date < start || a.date.slice(0, 7) > last) {
      outside.push(a);
      continue;
    }
    for (let i = 0; i < p.horizon; i++) {
      const date = anchoredMonth(a.date, i);
      if (date.slice(0, 7) > last || (a.end && date > a.end)) break;
      events.push({ ...a, date });
      if (events.length > 1200) throw Error("Event limit");
      if (a.frequency === "once") break;
    }
  }
  events.sort(
    (a, b) =>
      stage(a) - stage(b) ||
      a.date.localeCompare(b.date) ||
      a.id.localeCompare(b.id),
  );
  return { events, outside };
}
