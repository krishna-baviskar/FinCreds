import { z } from "zod";
import type { CreditReport } from "../domain/credit";
import { date, indianCalendarDate } from "../domain/rates";
import { amount, shortText, dayPlus } from "../engines/planning/model";
import type { Book, Journal } from "../engines/planning/state-machine";
import {
  obligation,
  allocate,
  dates,
  title,
  forecast,
  type FinancialObligation,
  type PaymentRecord,
} from "./payments";
import { preferences, schedule } from "./notifications";
import {
  type CreditDispute,
  categories,
  fields,
  statuses,
  evidence,
  reported,
  transitions,
  verifyChange,
  eligibility,
} from "./disputes";
const id = z.string().min(1).max(320),
  positive = z.int().positive().max(1e12);
const allocations = z.array(z.strictObject({ id, amount: positive })).max(32);
export const command = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("add"), item: obligation }),
  z.strictObject({
    kind: z.literal("edit"),
    id,
    state: z.enum(["open", "paused", "cancelled"]),
    due: date.nullable(),
    mandatory: amount.nullable(),
    series: z.boolean().default(false),
  }),
  z.strictObject({ kind: z.literal("cash"), amount: amount.nullable() }),
  z.strictObject({
    kind: z.literal("flow"),
    day: date,
    type: z.enum(["income", "essential", "reserve", "expense"]),
    amount: positive,
  }),
  z.strictObject({ kind: z.literal("remove"), id }),
  z.strictObject({
    kind: z.literal("pay"),
    amount: positive,
    day: date,
    allocations,
    note: shortText.optional(),
    reference: shortText.optional(),
  }),
  z.strictObject({ kind: z.literal("correct"), payment: id, allocations }),
  z.strictObject({ kind: z.literal("reverse"), payment: id }),
  z.strictObject({
    kind: z.literal("preferences"),
    value: preferences,
    review: date,
  }),
  z.strictObject({ kind: z.literal("read"), id }),
  z.strictObject({
    kind: z.literal("open"),
    account: z.uuid(),
    category: z.enum(categories),
    claim: title,
    explanation: title,
    confirmed: z.literal(true),
  }),
  z.strictObject({ kind: z.literal("evidence"), id, item: evidence }),
  z.strictObject({
    kind: z.literal("letter"),
    id,
    text: z
      .string()
      .trim()
      .min(1)
      .max(2400)
      .refine((s) => !/[<>]|(?:\d[ -]*){12}|[a-z]{5}\d{4}[a-z]/i.test(s)),
  }),
  z.strictObject({
    kind: z.literal("transition"),
    id,
    to: z.enum(statuses),
    day: date.optional(),
    note: shortText.optional(),
    channel: shortText.optional(),
    reference: shortText.optional(),
  }),
  z.strictObject({ kind: z.literal("follow"), id, day: date }),
  z.strictObject({ kind: z.literal("verify"), id, report: z.uuid() }),
]);
export type Command = z.input<typeof command>;
export type State = {
  userId: string;
  report: string;
  revision: number;
  cash: number | null;
  cashDate: string;
  flows: { id: string; day: string; type: string; amount: number }[];
  obligations: FinancialObligation[];
  payments: PaymentRecord[];
  disputes: CreditDispute[];
  preferences: z.output<typeof preferences>;
  nextReview: string;
  read: string[];
  review: string;
  journal: Journal[];
  receipts: Record<string, string>;
};
export function guardian(r: CreditReport, now: string, demo = false): State {
  const today = indianCalendarDate(now);
  const b: State = {
    userId: r.userId,
    report: r.id,
    revision: 0,
    cashDate: today,
    cash: demo ? 800000 : null,
    flows: [],
    obligations: [],
    payments: [],
    disputes: [],
    preferences: preferences.parse({}),
    nextReview: dayPlus(today, 7),
    read: [],
    review: "",
    journal: [],
    receipts: {},
  };
  if (demo)
    for (const [i, type] of (["card", "emi"] as const).entries()) {
      const a =
        r.accounts.find(
          (x) => x.creditFacilityType === (i ? "installment" : "revolving"),
        ) ?? r.accounts[i];
      const due = dayPlus(today, i ? 5 : 3);
      b.obligations.push({
        ...obligation.parse({
          type,
          account: a?.id ?? null,
          title: i ? "Practice EMI" : "Practice card",
          mandatory: i ? 600000 : 400000,
          total: i ? 600000 : 2000000,
          due,
        }),
        period: due.slice(0, 7),
        lender: a?.lenderName ?? null,
        id: "sample" + i,
        series: "sample" + i,
        userId: r.userId,
        source: "synthetic",
        reference: r.id,
        currency: "INR",
        verification: "practice",
        state: "open",
        created: now,
        updated: now,
      });
    }
  return b;
}
export function reduce(
  input: State,
  raw: unknown,
  key: string,
  now: string,
  r: CreditReport,
  later?: CreditReport,
  plan?: Book,
) {
  const c = command.parse(raw),
    day = indianCalendarDate(now),
    uid = r.userId;
  z.uuid().parse(key);
  if (
    input.userId !== uid ||
    r.id !== input.report ||
    input.obligations.some((x) => x.userId !== uid) ||
    input.payments.some((x) => x.userId !== uid) ||
    input.disputes.some((x) => x.userId !== uid)
  )
    throw Error("Owner mismatch");
  if (input.receipts[key]) {
    if (input.receipts[key] !== JSON.stringify(c))
      throw Error("Request conflict");
    return input;
  }
  const b = structuredClone(input);
  if (++b.revision > 500) throw Error("Event limit");
  b.receipts[key] = JSON.stringify(c);
  const log = (type: string, details: Partial<Journal> = {}) =>
    b.journal.push({
      id: key + "/" + b.journal.length,
      userId: uid,
      planId: plan?.plan.id ?? r.id,
      date: day,
      created: now,
      type,
      source: "user-reported",
      verification: "user-confirmed",
      reportId: r.id,
      ...details,
    });
  const before = schedule(input, now);
  if (b.cashDate !== day) b.cash = null;
  if (c.kind === "add") {
    const x = c.item,
      a = r.accounts.find((y) => y.id === x.account);
    if (
      (x.account && !a) ||
      (x.total !== null && x.mandatory !== null && x.total < x.mandatory) ||
      (x.statement && x.due && x.statement > x.due) ||
      (!x.due && x.cycle !== "once")
    )
      throw Error("Check dates, account and amounts");
    if (x.action) {
      const t = plan?.plan.actions.find((y) => y.id === x.action);
      if (
        !t ||
        plan?.plan.userId !== uid ||
        plan.plan.reportId !== r.id ||
        plan.plan.status !== "active" ||
        t.paid ||
        t.status === "cancelled" ||
        t.status === "skipped" ||
        (t.bucket === "extra") !== (x.type === "additional") ||
        t.account !== x.account ||
        t.amount !== x.mandatory ||
        !["extra", "mandatory"].includes(t.bucket) ||
        x.cycle !== "once" ||
        b.obligations.some((o) => o.action === x.action)
      )
        throw Error("Check active action");
    }
    if (x.type !== "card" && x.total !== x.mandatory)
      throw Error("Use one scheduled installment amount");
    if (x.overdue !== null && x.overdue > (x.mandatory ?? 0))
      throw Error("Check overdue inclusion");
    const list = x.due
      ? dates(x.due, x.cycle, x.count, x.policy, x.interval, x.end)
      : [null];
    if (!list.length || b.obligations.length + list.length > 200)
      throw Error("Schedule limit");
    for (const [i, due] of list.entries()) {
      b.obligations.push({
        ...x,
        due,
        id: key + "/" + i,
        series: key,
        lender: a?.lenderName ?? null,
        userId: uid,
        period: due?.slice(0, 7) ?? null,
        currency: "INR",
        source: x.action ? "plan" : i ? "projected schedule" : "user",
        reference: x.action ?? r.id,
        verification: i ? "projected" : "user-confirmed",
        state: "open",
        created: now,
        updated: now,
      });
    }
    log("obligation-created", { account: x.account, action: x.action });
  } else if (c.kind === "edit") {
    const o = b.obligations.find((x) => x.id === c.id);
    if (
      !o ||
      o.state === "cancelled" ||
      o.userId !== uid ||
      (o.action && o.mandatory !== c.mandatory) ||
      (o.type === "card" && o.total !== null && (c.mandatory ?? 0) > o.total)
    )
      throw Error("Invalid edit");
    o.due = c.due;
    o.period = c.due?.slice(0, 7) ?? null;
    o.mandatory = c.mandatory;
    if (
      (o.statement && o.due && o.statement > o.due) ||
      (o.overdue !== null && o.overdue > (o.mandatory ?? 0))
    )
      throw Error("Check schedule");
    if (o.type !== "card") o.total = c.mandatory;
    o.verification = "user-confirmed";
    for (const x of b.obligations)
      if (
        x === o ||
        (c.series && x.series === o.series && x.state !== "cancelled")
      ) {
        x.state = c.state;
        x.updated = now;
      }
    log("obligation-updated", { account: o.account });
  } else if (c.kind === "pay" || c.kind === "correct" || c.kind === "reverse") {
    if (c.kind === "pay") {
      if (c.day > day || !c.allocations.length || b.payments.length >= 300)
        throw Error("Check date and allocation");
      const p: PaymentRecord = {
        id: key,
        userId: uid,
        account:
          b.obligations.find((x) => x.id === c.allocations[0].id)?.account ??
          null,
        amount: c.amount,
        day: c.day,
        created: now,
        source: "manual",
        verification: "user-reported",
        allocations: c.allocations,
        actions: [],
        reference: c.reference,
        note: c.note,
      };
      allocate(b, p);
      b.payments.push(p);
      b.cash = null;
      log("payment-recorded", {
        date: p.day,
        amount: p.amount,
        account: p.account,
        action: p.actions[0],
      });
    } else {
      const index = b.payments.findIndex(
        (x) => x.id === c.payment && !x.reversal && x.userId === uid,
      );
      if (index < 0) throw Error("Payment unavailable");
      const p = b.payments[index];
      if (c.kind === "reverse") {
        p.reversal = key;
        b.cash = null;
        log("payment-reversed", { amount: p.amount, account: p.account });
      } else {
        const copy = { ...p, allocations: c.allocations };
        b.payments.splice(index, 1);
        allocate(b, copy);
        b.payments.splice(index, 0, copy);
        log("payment-allocation-corrected", { account: p.account });
      }
    }
  } else if (c.kind === "cash") {
    b.cash = c.amount;
    b.cashDate = day;
    log("cash-confirmed");
  } else if (c.kind === "flow") {
    if (b.flows.length >= 200 || c.day < day) throw Error("Flow limit");
    b.flows.push({ ...c, id: key });
    log("cash-flow-added");
  } else if (c.kind === "remove") {
    if (!b.flows.some((x) => x.id === c.id)) throw Error("Unknown flow");
    b.flows = b.flows.filter((x) => x.id !== c.id);
    log("cash-flow-removed");
  } else if (c.kind === "preferences") {
    b.preferences = c.value;
    b.nextReview = c.review;
    log("preferences-updated");
  } else if (c.kind === "read") {
    const visible = before.filter(
      (x) => x.scheduled <= now && (c.id === "all" || x.key === c.id),
    );
    if (!visible.length) throw Error("Notification unavailable");
    b.read = [...new Set([...b.read, ...visible.map((x) => x.key)])].slice(
      -1500,
    );
    log("notification-read");
  } else if (c.kind === "open") {
    if (b.disputes.length >= 30) throw Error("Case limit");
    const info = reported(r, c.account, c.category);
    b.disputes.push({
      ...c,
      id: key,
      userId: uid,
      report: r.id,
      bureau: r.bureau,
      reportDate: r.reportDate,
      lender: info.lender,
      field: fields[c.category],
      reported: info.value,
      verification: "user-reported",
      created: now,
      updated: now,
      evidence: [],
      drafts: [],
      observations: [],
      timeline: [{ status: "draft", day }],
      status: "draft",
    });
    log("dispute-created");
  } else {
    const x = b.disputes.find((x) => x.id === c.id && x.userId === uid);
    if (!x || x.status === "archived") throw Error("Case unavailable");
    x.updated = now;
    if (c.kind === "evidence") {
      if (c.item.day > day || x.evidence.length >= 12)
        throw Error("Check evidence date or limit");
      x.evidence.push(c.item);
      x.verification = "supporting-evidence-provided";
      log("evidence-organized");
    } else if (c.kind === "letter") {
      if (x.drafts.length >= 8) throw Error("Draft limit");
      x.drafts.push(c.text);
      log("communication-prepared");
    } else if (c.kind === "follow") {
      if (c.day < day || c.day < (x.submitted ?? day))
        throw Error("Check date");
      x.follow = c.day;
      log("dispute-follow-up-scheduled");
    } else if (c.kind === "verify") {
      if (!later || later.id !== c.report)
        throw Error("Updated report unavailable");
      const note = verifyChange(x, r, later);
      x.observations.push(note);
      if (/^(Changed|Unchanged)/.test(note))
        x.verification =
          later.source === "manual-entry" ? "user-reported" : "report-observed";
      log(
        note.startsWith("Changed")
          ? "dispute-change-observed"
          : "dispute-comparison",
        {
          reportId: later.id,
          source:
            x.verification === "report-observed"
              ? "report-observed"
              : "user-supplied",
        },
      );
    } else {
      const at = c.day ?? day;
      if (
        !transitions[x.status].includes(c.to) ||
        at > day ||
        at < (x.timeline.at(-1)?.day ?? day) ||
        (["response-received", "resolved"].includes(c.to) && !c.note)
      )
        throw Error("Check transition and response");
      if (c.to === "evidence-ready" && eligibility(x) !== "ready-for-review")
        throw Error("Confirm source and supporting evidence");
      if (c.to === "submitted-by-user") {
        if (!c.day || !c.channel || !c.reference)
          throw Error("Submission details required");
        x.channel = c.channel;
        x.reference = c.reference;
        x.submitted = at;
      }
      x.status = c.to;
      x.timeline.push({ status: c.to, day: at, note: c.note });
      log("dispute-" + c.to, { date: at });
    }
  }
  for (const o of b.obligations) {
    const allocated = b.payments
      .filter((p) => !p.reversal)
      .flatMap((p) => p.allocations)
      .reduce((s, a) => s + (o.id === a.id ? a.amount : 0), 0);
    if (
      allocated &&
      (o.mandatory === null ||
        o.state === "cancelled" ||
        allocated > (o.total ?? o.mandatory))
    )
      throw Error("Correct or reverse prior allocations before this change");
  }
  const seen = new Set<string>();
  for (const o of b.obligations) {
    if (!o.account || o.state !== "open" || o.type === "custom") continue;
    const cycle = [
      o.account,
      o.type === "additional" ? "extra" : "due",
      o.type === "card" || o.type === "overdue" ? o.period : o.due,
    ].join("/");
    if (
      seen.has(cycle) ||
      (o.type !== "additional" &&
        b.obligations.some(
          (y) =>
            y !== o &&
            y.account === o.account &&
            y.state === "open" &&
            y.period === o.period &&
            y.type !== "additional" &&
            y.type !== "custom" &&
            (y.type === "overdue" ||
              o.type === "overdue" ||
              y.type === "card" ||
              o.type === "card"),
        ))
    )
      throw Error("Reconcile overlapping obligations");
    seen.add(cycle);
  }
  if (!["preferences", "read", "letter", "follow", "evidence"].includes(c.kind))
    b.review =
      "Review the active plan after " +
      c.kind +
      ". Reconcile payments before a revision. No automatic changes.";
  if (
    forecast(b, day, 90).shortfalls.length &&
    !forecast(input, day, 90).shortfalls.length
  )
    log("payment-shortfall-identified");
  const after = schedule(b, now);
  const prev = new Set(before.map((x) => x.key)),
    next = new Set(after.map((x) => x.key));
  if (before.some((x) => !next.has(x.key))) log("reminder-cancelled");
  if (after.some((x) => !prev.has(x.key))) log("reminder-scheduled");
  return b;
}
