"use client";
import { CoachLink } from "./CoachLink";
import { useState, type FormEvent } from "react";
import type { CreditReport, FinancialProfile } from "@/lib/domain/credit";
import { formatINR, rupeesToPaise } from "@/lib/domain/money";
import { dayPlus } from "@/lib/engines/planning/model";
import type { Book } from "@/lib/engines/planning/state-machine";
import {
  guardian,
  reduce,
  type Command,
  type State,
} from "@/lib/guardian/state";
import {
  calendar,
  cycles,
  kinds,
  forecast,
  risks,
  suggest,
} from "@/lib/guardian/payments";
import { schedule } from "@/lib/guardian/notifications";
import { DisputeCenter } from "./DisputeCenter";
export const money = (n?: number | null) =>
  n == null ? "Unknown" : formatINR(n);
export const value = (f: FormData, k: string) => String(f.get(k) ?? "");
const cash = (f: FormData, k: string) =>
  value(f, k) ? rupeesToPaise(value(f, k)) : null;
function Amount({
  name,
  label,
  n,
  required = false,
}: {
  name: string;
  label: string;
  n?: number | null;
  required?: boolean;
}) {
  return (
    <label>
      {label} ₹
      <input
        name={name}
        type="number"
        step="0.01"
        min="0"
        max="10000000000"
        required={required}
        defaultValue={n == null ? "" : n / 100}
      />
    </label>
  );
}
export type Controls = {
  b: State;
  r: CreditReport;
  day: string;
  demo: boolean;
  send: (c: Command, later?: CreditReport) => void;
};
export function Guardian({
  initialClock,
  initialTab = "Calendar",
  state,
  set,
  r,
  profile,
  day,
  demo,
  plan,
  older,
}: {
  initialClock?: string;
  initialTab?: string;
  r: CreditReport;
  profile: FinancialProfile;
  day: string;
  demo: boolean;
  state?: State;
  set: (v: State) => void;
  plan?: Book;
  older?: CreditReport;
}) {
  const [error, say] = useState(""),
    [busy, wait] = useState(false),
    [at, stamp] = useState(day + "T06:00:00.000Z"),
    [tab, open] = useState(initialTab),
    [start, move] = useState(day),
    [days, range] = useState(30),
    [filter, choose] = useState(""),
    [search, find] = useState(""),
    [page, turn] = useState(0),
    [view, mode] = useState(""),
    [selected, pick] = useState("");
  async function send(c?: Command, later?: CreditReport) {
    wait(true);
    say("");
    try {
      const now =
          demo && initialClock ? initialClock : new Date().toISOString(),
        key = crypto.randomUUID();
      if (demo)
        set(
          c && state
            ? reduce(state, c, key, now, r, later, plan)
            : guardian(r, now, true),
        );
      else {
        const res = await fetch("/api/finance/guardian", {
          method: "POST",
          cache: "no-store",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(
            c
              ? {
                  action: "change",
                  command: c,
                  request: key,
                  report: r.id,
                  revision: state?.revision,
                }
              : { action: "load", report: r.id },
          ),
        });
        const result = await res.json();
        if (!res.ok) throw Error(result.error.message);
        set(result.data);
      }
      stamp(now);
    } catch (e) {
      say(
        e instanceof Error && e.message.length < 135
          ? e.message
          : "Check dates, references and amounts. Avoid sensitive identifiers.",
      );
    } finally {
      wait(false);
    }
  }
  const b = state;
  if (!b)
    return (
      <div>
        <button type="button" disabled={busy} onClick={() => send()}>
          Open Payment Guardian and disputes
        </button>
        <p role="status">{error}</p>
      </div>
    );
  const rows = calendar(b, day),
    end = dayPlus(start, days - 1),
    projected = forecast(b, day, days),
    issues = risks(b, day);
  const filtered = rows.filter(
    (x) =>
      (!filter ||
        (filter === "urgent"
          ? x.status === "overdue" || x.status === "due-today"
          : x.status === filter ||
            x.type === filter ||
            x.account === filter)) &&
      (!x.due || (x.due >= start && x.due <= end) || x.status === "overdue") &&
      [x.title, x.lender, x.type]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const total = (n: number) =>
    rows.reduce(
      (s, x) =>
        s +
        (x.state === "open" &&
        x.type !== "additional" &&
        x.due &&
        x.due >= day &&
        x.due < dayPlus(day, n)
          ? (x.remaining ?? 0)
          : 0),
      0,
    );
  const jobs = schedule(b, at),
    inbox = jobs.filter((x) => x.scheduled <= at),
    unread = inbox.filter((x) => !x.read);
  const visible = jobs.filter((x) =>
    view === "Unread" ? unread.includes(x) : !view || x.type === view,
  );
  const account = (id: string | null) => r.accounts.find((x) => x.id === id);
  const openRows = rows.filter(
    (x) =>
      x.state === "open" &&
      x.mandatory !== null &&
      (x.statementLeft ?? x.remaining),
  );
  const target = openRows.find((x) => x.id === selected) ?? openRows[0];
  function form(fn: (f: FormData) => Command) {
    return (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      try {
        send(fn(new FormData(e.currentTarget)));
      } catch {
        say("Check the amounts and dates");
      }
    };
  }
  const actions =
    plan?.plan.status === "active"
      ? (plan.plan.actions.filter(
          (x) =>
            x.account &&
            x.amount &&
            !x.paid &&
            !["cancelled", "completed", "skipped"].includes(x.status),
        ) ?? [])
      : [];
  const history = b.payments
    .filter(
      (x) =>
        !search ||
        [x.day, x.reference, x.note, account(x.account)?.maskedAccountReference]
          .join(" ")
          .includes(search),
    )
    .reverse();
  return (
    <fieldset
      disabled={busy}
      className="min-w-0 space-y-4 rounded-2xl border p-3 [overflow-wrap:anywhere] [&_button]:min-h-11 [&_button]:bg-teal-50 [&_button]:text-teal-950 [&_button[aria-pressed=true]]:bg-teal-200 [&_form]:grid [&_form]:gap-3 [&_input]:block [&_input]:min-h-10 [&_input]:rounded-md [&_input]:p-1 [&_label]:min-w-0 [&_select]:min-h-11 [&_textarea]:w-full [&_textarea]:border [&_summary]:cursor-pointer [&_summary]:py-3 [&_summary]:font-semibold"
    >
      <h3 className="text-xl font-bold">Payment Guardian</h3>
      <p>
        {demo
          ? "Synthetic practice · no saved records"
          : "Selected report workspace"}{" "}
        · India dates · recording never moves funds. Never enter credentials,
        identity numbers or full references.
      </p>
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-teal-950 p-4 text-white">
        <p>
          Known dues · 7 days
          <br />
          {money(total(7))}
        </p>
        <p>
          30 days
          <br />
          {money(total(30))}
        </p>
        <p>
          Overdue
          <br />
          {money(
            rows.reduce(
              (s, x) => s + (x.status === "overdue" ? (x.remaining ?? 0) : 0),
              0,
            ),
          )}
        </p>
        <p>
          Recorded
          <br />
          {money(
            b.payments.reduce((s, x) => s + (x.reversal ? 0 : x.amount), 0),
          )}
        </p>
      </div>
      {projected.shortfalls[0] && (
        <p className="rounded-xl bg-amber-100 p-3 font-bold">
          Projected shortfall {money(projected.shortfalls[0].gap)} ·{" "}
          {projected.shortfalls[0].day}. Protect essentials and review optional
          payments.
        </p>
      )}
      <CoachLink
        label="Ask about cash flow"
        topic={{ message: "How can I address this shortfall?" }}
      />
      {projected.missing.length > 0 && (
        <p>Conditional forecast · missing {projected.missing.join(", ")}</p>
      )}
      {b.review && (
        <p>{b.review} Use the plan builder above to compare a new draft.</p>
      )}
      <details>
        <summary>Review risks and plan links ({issues.length})</summary>
        {issues.map((x, i) => (
          <p key={i}>
            {x.level} · {x.reason} · {x.date} · {money(x.amount)} {x.action}
          </p>
        ))}
      </details>
      <div className="flex flex-wrap gap-1">
        {[
          "Calendar",
          "Record payment",
          "Forecast",
          "Inbox",
          "Disputes",
          "Journal",
        ].map((t) => (
          <button
            key={t}
            aria-pressed={tab === t}
            onClick={() => {
              open(t);
              turn(0);
              find("");
              say("");
            }}
          >
            {t}
            {t === "Inbox" ? " (" + unread.length + ")" : ""}
          </button>
        ))}
      </div>
      {!demo && <button onClick={() => send()}>Reload Guardian</button>}
      <p role="status">{busy ? "Working…" : error}</p>
      {tab === "Calendar" && (
        <>
          <div className="grid gap-2 sm:grid-cols-2">
            <label>
              From date
              <input
                type="date"
                value={start}
                onChange={(e) => {
                  move(e.target.value || day);
                  turn(0);
                }}
              />
            </label>
            <label>
              Calendar window
              <select
                value={days}
                onChange={(e) => {
                  range(+e.target.value);
                  turn(0);
                }}
              >
                {[1, 7, 15, 30, 60, 90].map((n) => (
                  <option key={n} value={n}>
                    {n === 1
                      ? "Daily"
                      : n === 7
                        ? "Weekly"
                        : n === 30
                          ? "Monthly · 30 days"
                          : n + " days"}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Account, type or priority
              <select
                value={filter}
                onChange={(e) => {
                  choose(e.target.value);
                  turn(0);
                }}
              >
                <option value="">All obligations</option>
                {[
                  ...new Set([
                    "urgent",
                    ...kinds,
                    ...rows.map((x) => x.status),
                  ]),
                ].map((t) => (
                  <option key={t}>{t}</option>
                ))}
                {r.accounts.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.maskedAccountReference ?? x.accountType}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Search lender or title
              <input
                value={search}
                onChange={(e) => {
                  find(e.target.value);
                  turn(0);
                }}
              />
            </label>
          </div>
          <p>
            Includes outstanding overdue and undated items. Minimum payment does
            not guarantee interest relief. Extra repayments do not change the
            next EMI here.
          </p>
          {filtered.slice(page * 10, page * 10 + 10).map((x) => (
            <details
              key={x.id + x.updated}
              id={"due-" + x.id}
              className="rounded-xl border p-2"
            >
              <summary>
                {x.due ?? "Confirm date"} · {x.title} · {x.status} · remaining{" "}
                {money(x.remaining)}
              </summary>
              <p>
                {x.lender} {account(x.account)?.maskedAccountReference} ·{" "}
                {x.source} · {x.verification} · {x.cycle} · {x.action}
              </p>
              <p>
                Reported outstanding{" "}
                {money(account(x.account)?.outstandingBalancePaise)} · mandatory{" "}
                {money(x.mandatory)} · total {money(x.total)} · overdue included{" "}
                {money(x.overdue)} · paid {money(x.paid)} · total left{" "}
                {money(x.statementLeft)}
              </p>
              {x.state !== "cancelled" && (
                <form
                  onSubmit={form((f) => ({
                    kind: "edit",
                    id: x.id,
                    mandatory: cash(f, "amount"),
                    state: value(f, "state") as "open",
                    due: value(f, "due") || null,
                    series: f.has("series"),
                  }))}
                >
                  <Amount
                    label="Required amount"
                    name="amount"
                    n={x.mandatory}
                  />
                  <label>
                    Adjusted date
                    <input type="date" name="due" defaultValue={x.due ?? ""} />
                  </label>
                  <label>
                    Schedule state
                    <select name="state" defaultValue={x.state}>
                      <option>open</option>
                      <option>paused</option>
                      <option>cancelled</option>
                    </select>
                  </label>
                  <label>
                    <input type="checkbox" name="series" />
                    Apply state to series
                  </label>
                  <button>Confirm schedule change</button>
                </form>
              )}
            </details>
          ))}
          <Pages page={page} size={filtered.length} turn={turn} />
          <details>
            <summary>Add obligation or schedule</summary>
            <form
              onSubmit={form((f) => {
                const a = actions.find((x) => x.id === value(f, "action")),
                  type = a
                    ? a.bucket === "extra"
                      ? "additional"
                      : "emi"
                    : (value(f, "type") as "card");
                return {
                  kind: "add",
                  item: {
                    title: value(f, "title"),
                    type,
                    account: a?.account ?? (value(f, "account") || null),
                    action: a?.id,
                    mandatory: a?.amount ?? cash(f, "amount"),
                    total:
                      type === "card"
                        ? cash(f, "total")
                        : (a?.amount ?? cash(f, "amount")),
                    statement: value(f, "statement") || null,
                    overdue: cash(f, "arrears"),
                    due: value(f, "due") || null,
                    cycle: value(f, "cycle") as "once",
                    policy: value(f, "policy") as "skip",
                    count: +value(f, "count"),
                    interval: +value(f, "interval"),
                    end: value(f, "end") || null,
                  },
                };
              })}
            >
              <label>
                Obligation title
                <input name="title" required maxLength={80} />
              </label>
              <label>
                Related account
                <select name="account">
                  <option value="">Other obligation</option>
                  {r.accounts.map((a) => (
                    <option value={a.id} key={a.id}>
                      {a.maskedAccountReference} · reported due{" "}
                      {a.nextDueDate ?? "unknown"} ·{" "}
                      {money(a.minimumDuePaise ?? a.emiAmountPaise)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Obligation type
                <select name="type">
                  {kinds.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                Link unpaid active action (uses its account and amount)
                <select name="action">
                  <option value="">No link</option>
                  {actions.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.scheduled} · {a.title}
                    </option>
                  ))}
                </select>
              </label>
              <Amount name="amount" label="Mandatory amount or card minimum" />
              <Amount name="total" label="Card statement balance" />
              <Amount name="arrears" label="Arrears already included" />
              {["statement", "due", "end"].map((x) => (
                <label key={x}>
                  {x} date
                  <input type="date" name={x} />
                </label>
              ))}
              <label>
                Repeat
                <select name="cycle">
                  {cycles.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                Short months
                <select name="policy">
                  <option>skip</option>
                  <option>clamp</option>
                </select>
              </label>
              <label>
                Periods
                <input
                  type="number"
                  name="count"
                  min="1"
                  max="60"
                  defaultValue="1"
                  required
                />
              </label>
              <label>
                Custom interval in days
                <input
                  type="number"
                  name="interval"
                  min="1"
                  max="365"
                  defaultValue="14"
                  required
                />
              </label>
              <button>Confirm obligation</button>
            </form>
          </details>
        </>
      )}
      {tab === "Record payment" && (
        <>
          <p>
            Enter each payment once. These are self-reported allocations.
            Reconfirm available cash after recording. Lender accounting may
            differ.
          </p>
          {target && (
            <form
              key={b.revision}
              onSubmit={form((f) => {
                const amount = cash(f, "amount")!,
                  n = cash(f, "apply") ?? amount;
                return {
                  kind: "pay",
                  amount,
                  day: value(f, "day"),
                  allocations: f.has("auto")
                    ? suggest(b, target.account, amount)
                    : [{ id: target.id, amount: n }],
                  reference: value(f, "ref"),
                  note: value(f, "note"),
                };
              })}
            >
              <label>
                Pay against
                <select
                  value={target.id}
                  onChange={(e) => pick(e.target.value)}
                >
                  {openRows.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.title} · {x.due} · {money(x.remaining)} ·{" "}
                      {account(x.account)?.maskedAccountReference}
                    </option>
                  ))}
                </select>
              </label>
              <Amount name="amount" label="Payment recorded" required />
              <Amount
                name="apply"
                label="Allocate to chosen item (blank for full amount)"
              />
              <label>
                <input type="checkbox" name="auto" />
                Instead split across known dues on this account, mandatory first
              </label>
              <label>
                Payment date
                <input
                  type="date"
                  name="day"
                  required
                  max={day}
                  defaultValue={day}
                />
              </label>
              <label>
                Masked reference label
                <input name="ref" maxLength={30} />
              </label>
              <label>
                Payment note
                <input name="note" maxLength={160} />
              </label>
              <label>
                <input type="checkbox" required />I confirm this record is
                accurate and new
              </label>
              <button>Save payment record</button>
            </form>
          )}
          <label>
            Filter ledger by date, note or reference
            <input
              value={search}
              onChange={(e) => {
                find(e.target.value);
                turn(0);
              }}
            />
          </label>
          {history.slice(page * 10, page * 10 + 10).map((p) => (
            <details key={p.id}>
              <summary>
                {p.day} · {money(p.amount)} ·{" "}
                {p.reversal ? "reversed" : "user-reported"} · unallocated{" "}
                {money(
                  p.amount - p.allocations.reduce((s, x) => s + x.amount, 0),
                )}
              </summary>
              <p>
                {p.note} {p.reference} {p.actions.join(", ")}
              </p>
              {p.allocations.map((a) => (
                <p key={a.id}>
                  {rows.find((o) => o.id === a.id)?.title} · {money(a.amount)}
                </p>
              ))}
              {!p.reversal && (
                <form
                  onSubmit={form((f) => ({
                    kind: "correct",
                    payment: p.id,
                    allocations: [
                      { id: value(f, "item"), amount: cash(f, "n")! },
                    ],
                  }))}
                >
                  <label>
                    Replace allocation
                    <select name="item">
                      {rows
                        .filter((x) => x.account === p.account)
                        .map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.title} · {o.due}
                          </option>
                        ))}
                    </select>
                  </label>
                  <Amount name="n" label="Corrected allocation" required />
                  <button>Replace allocations</button>
                  <button
                    type="button"
                    onClick={() => send({ kind: "reverse", payment: p.id })}
                  >
                    Reverse record
                  </button>
                </form>
              )}
            </details>
          ))}
          <Pages page={page} size={history.length} turn={turn} />
        </>
      )}
      {tab === "Forecast" && (
        <>
          <p>
            Conditional projection · confirm current cash after all recorded
            payments. Same-day income precedes debits. Enter dated expenses and
            reserve separately. Profile essentials{" "}
            {money(profile.essentialExpensesPaise)} · reserve{" "}
            {money(profile.emergencyReserveContributionPaise)}.
          </p>
          <form
            onSubmit={form((f) => ({
              kind: "cash",
              amount: cash(f, "opening"),
            }))}
          >
            <Amount
              name="opening"
              label="Available cash today"
              key={b.revision}
              n={b.cashDate === day ? b.cash : null}
            />
            <button>Update available cash</button>
          </form>
          <form
            onSubmit={form((f) => ({
              kind: "flow",
              day: value(f, "day"),
              type: value(f, "type") as "income",
              amount: cash(f, "amount")!,
            }))}
          >
            <label>
              Cash event
              <select name="type">
                {["income", "essential", "expense", "reserve"].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label>
              Event date
              <input type="date" name="day" min={day} required />
            </label>
            <Amount name="amount" label="Cash event amount" required />
            <button>Add cash event</button>
          </form>
          {b.flows.map((x) => (
            <button
              key={x.id}
              onClick={() => send({ kind: "remove", id: x.id })}
            >
              Remove {x.day} · {x.type} · {money(x.amount)}
            </button>
          ))}
          <label>
            Forecast days
            <select value={days} onChange={(e) => range(+e.target.value)}>
              {[1, 7, 15, 30, 60, 90].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <p>Lowest projected cash {money(projected.low)}</p>
          {(["daily", "weekly", "monthly"] as const).map((t) => (
            <details key={t}>
              <summary>{t} closing positions</summary>
              {projected[t].map((x) => (
                <p key={x.day}>
                  {x.day} · {money(x.cash)}{" "}
                  {t === "daily" && (
                    <>
                      · income {money(x.income)} · essentials and expenses{" "}
                      {money(x.fixed)} · mandatory {money(x.mandatory)} ·
                      additional {money(x.extra)} · gap {money(x.gap)}
                    </>
                  )}
                </p>
              ))}
            </details>
          ))}
        </>
      )}
      {tab === "Inbox" && (
        <>
          <p>
            In-app only ·{" "}
            {demo ? "practice preview" : "refresh to check due items"}. Hosted
            scheduling unverified. Email and web push disabled.
          </p>
          <button
            disabled={!unread.length}
            onClick={() => send({ kind: "read", id: "all" })}
          >
            Mark all as read
          </button>
          <label>
            Reminder filter
            <select
              value={view}
              onChange={(e) => {
                mode(e.target.value);
                turn(0);
              }}
            >
              <option value="">All</option>
              <option>Unread</option>
              {[...new Set(jobs.map((x) => x.type))].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          {visible.slice(page * 10, page * 10 + 10).map((x) => (
            <div key={x.key}>
              <b>
                {x.title} · {x.severity}
              </b>{" "}
              ·{" "}
              {new Date(x.scheduled).toLocaleString("en-IN", {
                timeZone: b.preferences.zone,
              })}{" "}
              · {x.scheduled > at ? "scheduled" : x.read ? "read" : "unread"}
              <p>{x.message}</p>
              {x.scheduled <= at && !x.read && (
                <button onClick={() => send({ kind: "read", id: x.key })}>
                  Mark read
                </button>
              )}
              <button
                onClick={() => {
                  const o = rows.find((y) => y.id === x.entity);
                  open(
                    o
                      ? "Calendar"
                      : x.type.includes("Dispute") || x.type.includes("report")
                        ? "Disputes"
                        : "Forecast",
                  );
                  choose(o?.account ?? "");
                  move(o?.due ?? day);
                  turn(0);
                }}
              >
                Review related item
              </button>
            </div>
          ))}
          <Pages page={page} size={visible.length} turn={turn} />
          <details>
            <summary>Reminder settings</summary>
            <form
              onSubmit={form((f) => ({
                kind: "preferences",
                value: {
                  enabled: f.has("enabled"),
                  payments: f.has("payments"),
                  reviews: f.has("reviews"),
                  disputes: f.has("disputes"),
                  statement: f.has("statement"),
                  details: f.has("details"),
                  zone: value(f, "zone") as "UTC",
                  quiet: +value(f, "quiet"),
                  resume: +value(f, "resume"),
                  at: +value(f, "at"),
                  offsets: value(f, "offsets").split(",").map(Number),
                },
                review: value(f, "review"),
              }))}
            >
              {(
                [
                  "enabled",
                  "payments",
                  "reviews",
                  "disputes",
                  "statement",
                  "details",
                ] as const
              ).map((k) => (
                <label key={k}>
                  <input
                    type="checkbox"
                    name={k}
                    defaultChecked={b.preferences[k]}
                  />
                  {k}
                </label>
              ))}
              <label>
                Days before due, negative after
                <input
                  name="offsets"
                  required
                  defaultValue={b.preferences.offsets.join(",")}
                />
              </label>
              <label>
                Time zone
                <select name="zone" defaultValue={b.preferences.zone}>
                  <option>Asia/Kolkata</option>
                  <option>UTC</option>
                </select>
              </label>
              {(["at", "quiet", "resume"] as const).map((k) => (
                <label key={k}>
                  {k} hour
                  <input
                    name={k}
                    type="number"
                    defaultValue={b.preferences[k]}
                    min={0}
                    max={23}
                    required
                  />
                </label>
              ))}
              <label>
                Next review
                <input
                  name="review"
                  type="date"
                  required
                  defaultValue={b.nextReview}
                />
              </label>
              <button>Save preferences</button>
            </form>
          </details>
        </>
      )}
      {tab === "Disputes" && (
        <DisputeCenter {...{ b, r, day, demo, send, older }} />
      )}
      {tab === "Journal" && (
        <>
          {b.journal
            .slice()
            .reverse()
            .slice(page * 10, page * 10 + 10)
            .map((x) => (
              <p key={x.id}>
                {x.date} · {x.type} · {x.source} ·{" "}
                {x.amount != null && money(x.amount)}
              </p>
            ))}
          <Pages page={page} size={b.journal.length} turn={turn} />
        </>
      )}
    </fieldset>
  );
}
function Pages({
  page,
  size,
  turn,
}: {
  page: number;
  size: number;
  turn: (n: number) => void;
}) {
  return (
    <div>
      {page > 0 && (
        <button onClick={() => turn(page - 1)}>Previous records</button>
      )}
      {(page + 1) * 10 < size && (
        <button onClick={() => turn(page + 1)}>More records</button>
      )}
    </div>
  );
}
