"use client";
import { FinancialCoach } from "./FinancialCoach";
import { decisionRequest } from "@/lib/domain/decisions";
import { reconcile } from "@/lib/guardian/reconcile";
import type { State } from "@/lib/guardian/state";
import { Guardian } from "./Guardian";
import { useState } from "react";
import type { RecordView } from "./RecordDetails";
import { Board, cash } from "./PlanningBoard";
import { Progress } from "./PlanProgress";
import { apply, type Book } from "@/lib/engines/planning/state-machine";
import {
  options,
  objective,
  type Command,
  type Objective,
} from "@/lib/engines/planning/model";
import { draft, refreshed } from "@/lib/engines/adaptation/plan-recalculation";
import { diff } from "@/lib/engines/adaptation/change-detector";
import { observe } from "@/lib/engines/progress/verification-engine";
import { defaults } from "@/lib/domain/decision-examples";
import { strategies } from "@/lib/domain/decisions";
import { indianCalendarDate } from "@/lib/domain/rates";
import { rupeesToPaise } from "@/lib/domain/money";
type Header = Pick<Book["plan"], "id" | "version" | "status">;
async function api<T>(payload: unknown): Promise<T> {
  const r = await fetch("/api/credit/plans", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
    cache: "no-store",
  });
  const data = await r.json();
  if (!r.ok) throw Error(data.error?.message ?? "Plan unavailable");
  return data.data;
}
export function RecoveryPlan({
  older,
  report,
  profile,
  demo,
  budget,
  allowed,
}: RecordView & {
  older?: RecordView["report"];
  demo: boolean;
  budget: string;
  allowed: boolean;
}) {
  const [books, set] = useState<Record<string, Book>>({}),
    [key, select] = useState(""),
    [headers, list] = useState<Header[]>([]),
    [busy, wait] = useState(false),
    [error, say] = useState(""),
    [approved, approve] = useState(false),
    [cut, shock] = useState(false),
    [goals, update] = useState<Objective["type"][]>(["utilization"]),
    [parents, track] = useState<Record<string, number>>({});
  const [ledger, updateLedger] = useState<State>();
  const b = books[key],
    p = b?.plan,
    old = p?.parent ? books[p.parent] : undefined,
    change = old ? diff(old.plan, p) : null;
  const now = new Date().toISOString(),
    day = indianCalendarDate(now);
  function source(reduced = cut) {
    return {
      ...defaults(),
      proposed: undefined,
      asOf: day,
      report,
      profile: reduced
        ? { ...profile, monthlyNetIncomePaise: 4250000 }
        : profile,
    };
  }
  function localCoach() {
    if (!demo) return;
    const current = decisionRequest.safeParse({
      ...source(),
      budgetPaise: b?.plan.budget ?? 0,
      terms:
        b?.plan.config.terms ??
        (allowed
          ? Object.fromEntries(
              report.accounts.map((x) => [
                x.id,
                { prepayment: "allowed", monthlyFeePaise: 0 },
              ]),
            )
          : {}),
      strategy: b?.plan.config.strategy ?? "hybrid",
    });
    if (!current.success) return;
    return {
      d: current.data,
      uid: report.userId,
      demo: true,
      now,
      version: [
        report.id,
        day,
        key,
        b?.revision,
        ledger?.revision,
        cut,
        allowed,
      ].join("|"),
      plan: b?.plan.status === "active" ? b : undefined,
      previous: old,
      ledger,
      old: older,
    };
  }
  const context = localCoach();
  async function run(fn: () => Promise<void>) {
    wait(true);
    say("");
    try {
      await fn();
    } catch (e) {
      say(
        e instanceof Error && e.message.length < 150
          ? e.message
          : "Check the dates, goals and amounts.",
      );
    } finally {
      wait(false);
    }
  }
  function show(next: Book, related?: Book) {
    set({
      ...books,
      ...(related ? { [related.plan.id]: related } : {}),
      [next.plan.id]: next,
    });
    if (next.plan.id !== key) update(next.plan.config.goals.map((x) => x.type));
    select(next.plan.id);
    approve(false);
  }
  const displayed = b ? reconcile(b, ledger, day) : b;
  function send(c: Command, lower = false) {
    return run(async () => {
      if (
        c.kind === "action" &&
        ledger?.obligations.some(
          (o) => o.action === c.action && o.state !== "cancelled",
        )
      )
        throw Error("Manage linked payments in Guardian.");
      if (
        c.kind === "action" &&
        displayed.holds.length &&
        p.actions.some((a) => a.id === c.action && a.bucket === "extra") &&
        c.to === "completed"
      )
        throw Error("Review Guardian risks first.");
      const id = crypto.randomUUID(),
        stamp = new Date().toISOString();
      if (!demo) {
        show(
          await api<Book>({
            action: "change",
            id: key,
            revision: b.revision,
            command: c,
            requestId: id,
          }),
        );
        return;
      }
      const obs =
        c.kind === "observe" || c.kind === "balance"
          ? observe(
              b,
              report,
              refreshed(source(lower || cut), b),
              day,
              c.kind === "balance" ? c : undefined,
            )
          : undefined;
      const next = apply(b, c, id, stamp, obs);
      if (c.kind === "plan" && c.to === "active" && p.status === "draft") {
        const live = Object.values(books).find((x) =>
          ["active", "paused"].includes(x.plan.status),
        );
        if (
          live &&
          (live.plan.id !== p.parent || parents[key] !== live.revision)
        )
          throw Error("Generate a fresh revision from the current plan.");
        if (old && parents[key] !== old.revision)
          throw Error("Review the updated parent version.");
        if (live) {
          const prior = structuredClone(live);
          prior.plan.status = "superseded";
          prior.revision++;
          show(next, prior);
          return;
        }
      }
      if (lower) shock(true);
      show(next);
    });
  }
  async function load(id: string) {
    if (demo) {
      show(books[id]);
      return;
    }
    const x = await api<Book>({ action: "get", id });
    show(
      x,
      x.plan.parent
        ? await api<Book>({ action: "get", id: x.plan.parent })
        : undefined,
    );
  }
  return (
    <section className="my-6 min-w-0 space-y-4 rounded-2xl border border-teal-700 bg-white p-4 text-slate-900 [overflow-wrap:anywhere] [&_button]:rounded-lg [&_button]:border [&_button]:px-3 [&_button]:py-2 [&_button:disabled]:opacity-50 [&_input]:max-w-full [&_select]:max-w-full [&_select]:block [&_input]:border [&_select]:border [&_label]:min-w-0">
      <h3 className="text-xl font-bold">Credit improvement plan</h3>
      <p>
        {demo ? "Practice only · resets on exit. " : ""}Use the extra budget and
        prepayment confirmation above. Check current dues with your lender. No
        funds move here. Projections cannot predict a score.
      </p>
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        <details>
          <summary>Plan history</summary>
          {!demo && (
            <button
              onClick={() =>
                run(async () => list(await api({ action: "list" })))
              }
            >
              Refresh versions
            </button>
          )}
          {(demo ? Object.values(books).map((x) => x.plan) : headers).map(
            (h) => (
              <button key={h.id} onClick={() => run(() => load(h.id))}>
                V{h.version} · {books[h.id]?.plan.status ?? h.status} ·{" "}
                {h.id.slice(0, 6)}
              </button>
            ),
          )}
          {!demo && headers.length > 0 && headers.length % 20 === 0 && (
            <button
              onClick={() =>
                run(async () =>
                  list([
                    ...headers,
                    ...(await api<Header[]>({
                      action: "list",
                      offset: headers.length,
                    })),
                  ]),
                )
              }
            >
              Older plans
            </button>
          )}
        </details>
        <form
          key={"settings-" + key}
          className="grid gap-3 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget),
              v = (k: string) => String(f.get(k) ?? "");
            run(async () => {
              const opts = options.parse({
                budget: rupeesToPaise(budget || "0"),
                terms: allowed
                  ? Object.fromEntries(
                      report.accounts.map((a) => [
                        a.id,
                        { prepayment: "allowed", monthlyFeePaise: 0 },
                      ]),
                    )
                  : {},
                days: Number(v("days")),
                strategy: v("strategy"),
                incomeDate: v("income") || undefined,
                reason: p ? v("reason") : "initial",
                goals: goals.map((type, i) => ({
                  type,
                  target: ["utilization", "punctuality"].includes(type)
                    ? Number(v("t" + i))
                    : rupeesToPaise(v("t" + i) || "0"),
                  account: v("a" + i) || undefined,
                  deadline: v("d" + i) || undefined,
                })),
              });
              const id = crypto.randomUUID();
              const next = demo
                ? draft(
                    source(),
                    {
                      ...opts,
                      id,
                      now: new Date().toISOString(),
                      parent: key || null,
                      version: (p?.version ?? 0) + 1,
                    },
                    b,
                  )
                : await api<Book>({
                    action: "generate",
                    requestId: id,
                    reportId: report.id,
                    parent: key || undefined,
                    options: opts,
                  });
              if (b) track({ ...parents, [id]: b.revision });
              show(next);
            });
          }}
        >
          <label>
            Plan length in days
            <input
              type="number"
              name="days"
              min="1"
              max="365"
              list="lengths"
              defaultValue={p?.config.days ?? 90}
              required
            />
            <datalist id="lengths">
              {[1, 30, 60, 90, 180, 365].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </datalist>
          </label>
          <label>
            Repayment strategy
            <select
              name="strategy"
              defaultValue={p?.config.strategy ?? "avalanche"}
            >
              {strategies.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Next income date (optional)
            <input type="date" min={day} name="income" />
          </label>
          {p && (
            <label>
              Revision reason
              <select name="reason">
                {[
                  "new information",
                  "budget change",
                  "goal change",
                  "strategy change",
                  "reuse",
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          )}
          {goals.map((g, i) => (
            <div
              key={i}
              className="min-w-0 space-y-2 rounded-xl bg-slate-50 p-3"
            >
              <label>
                Goal {i + 1}
                <select
                  value={g}
                  onChange={(e) =>
                    update(
                      goals.map((t, j) =>
                        i === j ? (e.target.value as typeof g) : t,
                      ),
                    )
                  }
                >
                  {objective.shape.type.options.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              {g === "payoff" ? (
                <label>
                  Clear account
                  <select
                    name={"a" + i}
                    defaultValue={p?.config.goals[i]?.account}
                  >
                    {report.accounts.map((a, j) => (
                      <option key={a.id} value={a.id}>
                        Account {j + 1}
                      </option>
                    ))}
                  </select>
                </label>
              ) : g === "overdue" ? (
                "Clear all arrears"
              ) : (
                <label>
                  {g === "utilization"
                    ? "Target %"
                    : g === "punctuality"
                      ? "On-time periods"
                      : "Target ₹"}
                  <input
                    key={g}
                    type="number"
                    required
                    min={g === "punctuality" ? 1 : 0}
                    step={["utilization", "punctuality"].includes(g) ? 1 : 0.01}
                    name={"t" + i}
                    defaultValue={
                      p?.config.goals[i]?.type === g
                        ? p.config.goals[i].target /
                          (["utilization", "punctuality"].includes(g) ? 1 : 100)
                        : g === "utilization"
                          ? 30
                          : g === "punctuality"
                            ? 3
                            : 10000
                    }
                  />
                </label>
              )}
              <label>
                Optional target date
                <input
                  type="date"
                  min={day}
                  name={"d" + i}
                  defaultValue={p?.config.goals[i]?.deadline}
                />
              </label>
            </div>
          ))}
          <div>
            {goals.length < 4 && (
              <button type="button" onClick={() => update([...goals, "debt"])}>
                Add goal
              </button>
            )}
            {goals.length > 1 && (
              <button type="button" onClick={() => update(goals.slice(0, -1))}>
                Remove last goal
              </button>
            )}
          </div>
          <button className="bg-teal-900 text-white">
            {p ? "Generate revised draft" : "Generate plan"}
          </button>
        </form>
        <p role="status">{busy ? "Working…" : error}</p>
        {p && (
          <div className="space-y-4" key={key}>
            <h4 className="text-lg font-semibold">
              Version {p.version} · {p.status} · {p.feasibility}
            </h4>
            <p>
              {p.start} – {p.end} · {p.config.strategy} · monthly extra ceiling{" "}
              {cash(p.budget)} · simulated ending debt {cash(p.expected?.debt)}
            </p>
            <details>
              <summary>Funding and assumptions</summary>
              {p.assumptions.map((x, i) => (
                <p key={i}>{x}</p>
              ))}
              {p.periods.map((m) => (
                <p key={m.date}>
                  {m.date} · mandatory {cash(m.mandatory)} (scheduled{" "}
                  {cash(m.scheduled)}) · reserve {cash(m.reserve)} · extra{" "}
                  {cash(m.extra)} · remaining {cash(m.cash)}
                </p>
              ))}
            </details>
            {[...p.missing, ...p.risks, ...b.holds].map((x, i) => (
              <p key={i} className="text-amber-900">
                {x}
              </p>
            ))}
            {change && (
              <details open>
                <summary>Compare versions</summary>
                <p>
                  {change.reasons.join(" · ")} · {change.strategy.join(" → ")} ·{" "}
                  {change.target.join(" → ")}
                </p>
                <p>
                  Budget change {cash(change.budget)} · simulated debt change{" "}
                  {cash(change.debt)}
                </p>
                {(["added", "removed", "rescheduled", "risks"] as const).map(
                  (k) => (
                    <p key={k}>
                      {k} ({change[k].length}) {change[k].join(", ")}
                    </p>
                  ),
                )}
                <p>
                  {change.note}{" "}
                  {old?.plan.goals.map((g, i) => (
                    <span key={g.id}>
                      {" "}
                      {g.type} · {g.deadline} → {p.goals[i]?.type ?? "removed"}{" "}
                      {p.goals[i]?.deadline} · solver alternative{" "}
                      {p.goals[i]?.estimate?.alternative ?? "unavailable"}
                    </span>
                  ))}
                </p>
              </details>
            )}
            {!["archived", "superseded"].includes(p.status) && (
              <div>
                <label>
                  <input
                    type="checkbox"
                    checked={approved}
                    onChange={(e) => approve(e.target.checked)}
                  />{" "}
                  I approve this plan status change
                </label>
                {(p.status === "draft"
                  ? ["active", "cancelled", "archived"]
                  : p.status === "paused"
                    ? ["active", "cancelled", "archived"]
                    : p.status === "active"
                      ? ["paused", "completed", "cancelled"]
                      : ["archived"]
                ).map((to) => (
                  <button
                    key={to}
                    disabled={
                      !approved || (to === "active" && !!b.holds.length)
                    }
                    onClick={() =>
                      send({ kind: "plan", approved: true, to: to as "active" })
                    }
                  >
                    {to === "active" ? "Activate plan" : "Set " + to}
                  </button>
                ))}
              </div>
            )}
            {p.status === "active" && (
              <>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    send({
                      kind: "balance",
                      day,
                      account: String(f.get("account")),
                      balance: rupeesToPaise(String(f.get("balance"))),
                    });
                  }}
                >
                  <label>
                    Observed account
                    <select name="account">
                      {p.baseline.accounts.map((a, i) => (
                        <option key={a.id} value={a.id}>
                          {a.reference ?? a.type} · {i + 1}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Self-reported balance ₹
                    <input
                      name="balance"
                      type="number"
                      step="0.01"
                      min="0"
                      max="10000000000"
                      required
                    />
                  </label>
                  <button>Update balance</button>
                </form>
                <button
                  onClick={() => send({ kind: "observe", reportId: report.id })}
                >
                  Compare current report and profile
                </button>
                {demo && (
                  <button
                    disabled={cut}
                    onClick={() =>
                      send({ kind: "observe", reportId: report.id }, true)
                    }
                  >
                    {cut
                      ? "Practice income reduced to ₹42,500"
                      : "Model lower income"}
                  </button>
                )}
              </>
            )}
            <Progress b={displayed} day={day} send={send} />
            <Board b={displayed} day={day} send={send} />
          </div>
        )}
      </fieldset>
      {(!demo || context) && (
        <FinancialCoach
          report={report}
          plan={b}
          ledger={ledger}
          local={context}
          onChange={(next) => {
            if (next.ledger) updateLedger(next.ledger);
            if (next.pending) {
              if (b) track({ ...parents, [next.pending.plan.id]: b.revision });
              show(next.pending);
            } else if (next.plan && next.plan.plan.id !== key) show(next.plan);
          }}
        />
      )}
      <Guardian
        state={ledger}
        set={updateLedger}
        r={report}
        profile={profile}
        day={day}
        demo={demo}
        plan={b}
        older={older}
      />
    </section>
  );
}
