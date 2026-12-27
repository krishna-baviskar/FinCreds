import { z } from "zod";
import { date } from "../domain/rates";
import { amount, shortText, dayPlus } from "../engines/planning/model";
import type { State } from "./state";
export const cycles = [
  "once",
  "weekly",
  "monthly",
  "quarterly",
  "annual",
  "custom",
] as const;
export const kinds = [
  "card",
  "emi",
  "overdue",
  "additional",
  "custom",
] as const;
export const title = shortText.refine((x) => x.length > 0);
export const obligation = z.strictObject({
  account: z.uuid().nullable(),
  title,
  type: z.enum(kinds),
  due: date.nullable(),
  mandatory: amount.nullable(),
  total: amount.nullable(),
  statement: date.nullable().default(null),
  overdue: amount.nullable().default(null),
  cycle: z.enum(cycles).default("once"),
  count: z.int().min(1).max(60).default(1),
  policy: z.enum(["skip", "clamp"]).default("skip"),
  interval: z.int().min(1).max(365).default(14),
  end: date.nullable().default(null),
  action: z.string().max(128).optional(),
});
export type FinancialObligation = z.output<typeof obligation> & {
  id: string;
  userId: string;
  lender: string | null;
  period: string | null;
  series: string;
  state: "open" | "paused" | "cancelled";
  source: string;
  reference: string;
  verification: string;
  currency: "INR";
  created: string;
  updated: string;
};
export function dates(
  start: string,
  cycle: FinancialObligation["cycle"],
  count: number,
  policy: "clamp" | "skip",
  interval = 14,
  end?: string | null,
) {
  date.parse(start);
  if (
    !Number.isInteger(count) ||
    count > 60 ||
    count < 1 ||
    interval < 1 ||
    interval > 365
  )
    throw Error("Invalid recurrence");
  const [y, m, d] = start.split("-").map(Number),
    out: string[] = [];
  for (let i = 0; i < (cycle === "once" ? 1 : count); i++) {
    let at = start;
    if (cycle === "weekly" || cycle === "custom")
      at = dayPlus(start, i * (cycle === "weekly" ? 7 : interval));
    else {
      const month =
          m - 1 + i * (cycle === "annual" ? 12 : cycle === "quarterly" ? 3 : 1),
        last = new Date(Date.UTC(y, month + 1, 0)).getUTCDate();
      if (last < d && policy === "skip") continue;
      at = new Date(Date.UTC(y, month, Math.min(last, d)))
        .toISOString()
        .slice(0, 10);
    }
    if (end && at > end) break;
    out.push(date.parse(at));
  }
  return out;
}
export type Allocation = { id: string; amount: number };
export type PaymentRecord = {
  id: string;
  userId: string;
  account: string | null;
  amount: number;
  day: string;
  created: string;
  source: string;
  verification: string;
  allocations: Allocation[];
  actions: string[];
  reference?: string;
  note?: string;
  reversal?: string;
};
export function calendar(b: State, day: string) {
  const paid = new Map<string, number>();
  for (const p of b.payments)
    if (!p.reversal && p.day <= day)
      for (const a of p.allocations)
        paid.set(a.id, (paid.get(a.id) ?? 0) + a.amount);
  return b.obligations
    .map((o) => {
      const n = paid.get(o.id) ?? 0,
        remaining = o.mandatory === null ? null : Math.max(0, o.mandatory - n),
        statementLeft = o.total === null ? null : Math.max(0, o.total - n);
      const status =
        o.state !== "open"
          ? o.state
          : remaining === null
            ? "requires-confirmation"
            : remaining === 0
              ? o.type === "card" && statementLeft !== 0
                ? "minimum-satisfied"
                : "fully-paid"
              : !o.due
                ? "requires-confirmation"
                : o.due < day
                  ? "overdue"
                  : n
                    ? "partially-paid"
                    : o.due === day
                      ? "due-today"
                      : "upcoming";
      return { ...o, paid: n, remaining, statementLeft, status };
    })
    .sort((x, y) => (x.due ?? "z").localeCompare(y.due ?? "z"));
}
export function suggest(b: State, account: string | null, n: number) {
  const out: Allocation[] = [];
  for (const o of calendar(b, "9999-12-31").sort(
    (a, b) => Number(a.type === "additional") - Number(b.type === "additional"),
  )) {
    if (o.account !== account || o.state !== "open" || !o.remaining || !n)
      continue;
    const amount = Math.min(n, o.remaining);
    out.push({ id: o.id, amount });
    n -= amount;
  }
  return out;
}
export function allocate(b: State, p: PaymentRecord) {
  const rows = calendar(b, "9999-12-31");
  let left = p.amount;
  p.actions = [];
  for (const a of p.allocations) {
    const o = rows.find((x) => x.id === a.id);
    if (
      !o ||
      o.userId !== p.userId ||
      o.state !== "open" ||
      o.mandatory === null ||
      o.account !== p.account ||
      a.amount <= 0 ||
      a.amount > left ||
      a.amount > (o.statementLeft ?? o.remaining ?? 0) ||
      p.allocations.filter((x) => x.id === a.id).length !== 1
    )
      throw Error("Check allocation, account and remaining amount");
    left -= a.amount;
    if (o.action) p.actions.push(o.action);
  }
  return left;
}
export function forecast(b: State, start: string, days: number) {
  if (!Number.isInteger(days) || days < 1 || days > 90)
    throw Error("Forecast limit");
  const rows = calendar(b, start).filter(
    (x) => x.state === "open" && x.remaining !== 0,
  );
  const missing = rows
    .filter((x) => !x.due || x.remaining === null)
    .map((x) => x.title);
  if (b.cash === null || b.cashDate !== start) missing.push("Opening cash");
  let cash = b.cashDate === start ? b.cash : null;
  const daily = Array.from({ length: days }, (_, i) => {
    const day = dayPlus(start, i),
      due = rows.filter((x) => x.due && (x.due === day || (!i && x.due < day))),
      flows = b.flows.filter((x) => x.day === day);
    const income = flows.reduce(
      (s, x) => s + (x.type === "income" ? x.amount : 0),
      0,
    );
    const fixed = flows.reduce(
      (s, x) => s + (x.type === "income" ? 0 : x.amount),
      0,
    );
    const mandatory = due.reduce(
        (s, x) => s + (x.type === "additional" ? 0 : (x.remaining ?? 0)),
        0,
      ),
      extra = due.reduce(
        (s, x) => s + (x.type === "additional" ? (x.remaining ?? 0) : 0),
        0,
      );
    const available = cash === null ? null : cash + income,
      required = mandatory + extra + fixed;
    cash = available === null ? null : available - required;
    return {
      day,
      available,
      income,
      fixed,
      mandatory,
      extra,
      required,
      cash,
      due: due.map((x) => x.id),
      gap: cash === null ? null : Math.max(0, -cash),
    };
  });
  return {
    daily,
    missing,
    low:
      b.cashDate !== start || b.cash === null
        ? null
        : Math.min(b.cash, ...daily.map((x) => x.cash!)),
    shortfalls: daily.filter((x) => x.gap),
    weekly: daily.filter((x, i) => i % 7 === 6 || i === days - 1),
    monthly: daily.filter(
      (x, i) => x.day.slice(0, 7) !== daily[i + 1]?.day.slice(0, 7),
    ),
  };
}
export function risks(b: State, day: string) {
  const f = forecast(b, day, 90),
    rows = calendar(b, day).filter(
      (x) => x.state === "open" && x.remaining !== 0,
    );
  const items = rows.map((x) => ({
    entity: x.id,
    action: x.action,
    amount: x.remaining,
    date: x.due,
    level:
      x.status === "overdue"
        ? "critical"
        : !x.due || x.remaining === null
          ? "high"
          : x.due <= dayPlus(day, 7)
            ? "moderate"
            : "low",
    reason:
      x.title +
      " · " +
      (x.status === "overdue"
        ? "Check overdue amount and contact lender for options"
        : !x.due || x.remaining === null
          ? "Confirm due date and amount"
          : "Confirm available funds and lender schedule"),
  }));
  const push = (
    reason: string,
    level: string,
    amount: number | null,
    date: string,
  ) =>
    items.unshift({
      entity: b.report,
      amount,
      date,
      level,
      reason,
      action: undefined,
    });
  const first = f.shortfalls[0];
  if (first)
    push(
      "Shortfall · protect essentials, reconsider optional payments and review plan",
      "critical",
      first.gap,
      first.day,
    );
  if (f.missing.length)
    push(
      "Conditional forecast · confirm " + f.missing.join(", "),
      "high",
      null,
      day,
    );
  if (rows.filter((x) => x.status === "overdue").length > 1)
    push(
      "Multiple overdue items · reconcile statements",
      "critical",
      null,
      day,
    );
  const next = b.flows
    .filter((x) => x.type === "income" && x.day >= day)
    .map((x) => x.day)
    .sort()[0];
  if (
    rows.filter((x) => x.due && x.due < (next ?? dayPlus(day, 31))).length > 1
  )
    push(
      "Several dues before next known income · check cash",
      "moderate",
      null,
      day,
    );
  const future = b.flows
    .filter((x) => x.day >= day)
    .sort((a, b) => a.day.localeCompare(b.day));
  for (const type of ["income", "essential"]) {
    const series = future.filter((x) => x.type === type);
    for (let i = 1; i < series.length; i++) {
      const delta = series[i].amount - series[i - 1].amount;
      if (type === "income" ? delta < 0 : delta > 0)
        push(
          type === "income"
            ? "Lower scheduled income · revisit plan"
            : "Higher essential expense · protect essentials",
          "high",
          Math.abs(delta),
          series[i].day,
        );
    }
  }
  const optional = f.daily.find((x) => x.extra && x.gap);
  if (optional)
    push(
      "Reconsider additional repayments before committing funds",
      "critical",
      optional.extra,
      optional.day,
    );
  if (b.review) push(b.review, "informational", null, day);
  return items;
}
