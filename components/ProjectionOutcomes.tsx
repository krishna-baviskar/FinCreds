"use client";
import { useState } from "react";
import {
  LineChart,
  Line,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import type { analyze } from "@/lib/engines/simulation/analysis";
import { formatINR } from "@/lib/domain/money";
export const cash = (v?: number | null) => (v == null ? "—" : formatINR(v));
const pct = (v?: number | null) =>
  v == null ? "—" : Number(v.toFixed(2)) + "%";
const colors = ["#475569", "#0f766e", "#b45309", "#7c3aed", "#be123c"];
export function Outcomes({ data }: { data: ReturnType<typeof analyze> }) {
  const { baseline, results, ranges, goal } = data;
  const runs = [baseline, ...results.map((x) => x.run)];
  const [which, set] = useState(1),
    [at, seek] = useState(0),
    [metric, choose] = useState("debt");
  const r = runs[which] ?? baseline,
    m = r.months[at] ?? r.months[0],
    analysis = results[which - 1]?.analysis;
  const metrics = {
    debt: "Outstanding debt",
    combined: "Revolving use %",
    cash: "Cash after commitments",
    principal: "Principal and interest",
    cumulativeInterest: "Cumulative interest",
    accounts: "Balances by account",
    goal: "Goal reached",
  };
  const keys =
    metric === "accounts"
      ? (r.months.at(-1)?.accounts.map((a, i) => "Account " + (i + 1)) ?? [])
      : metric === "principal"
        ? ["Principal", "Interest"]
        : runs.map((x, i) => i + " · " + x.name);
  const plot = Array.from(
    { length: Math.max(...runs.map((x) => x.months.length)) },
    (_, i) => {
      const item = r.months[i];
      return {
        date: runs.find((x) => x.months[i])?.months[i].date,
        ...Object.fromEntries(
          keys.map((k, j) => {
            const row = runs[j]?.months[i],
              done = results[j - 1]?.completion;
            return [
              k,
              metric === "accounts"
                ? item?.accounts[j]?.balance
                : metric === "principal"
                  ? j
                    ? item?.interest
                    : item?.principal
                  : metric === "goal"
                    ? done && row
                      ? Number(row.date >= done)
                      : null
                    : row?.[metric as "debt"],
            ];
          }),
        ),
      };
    },
  );
  const summary = {
    debt: "Ending debt",
    principal: "Principal paid",
    interest: "Interest",
    fees: "Fees",
    payments: "Cash paid",
    combined: "Combined use",
    highest: "Highest use",
    cash: "Final cash",
    mandatory: "Final dues",
    cleared: "Debts cleared",
    duration: "Periods to payoff",
    funding: "Funding gap",
  };
  return (
    <section className="space-y-4">
      <h3 className="text-xl font-semibold">Simulated outcomes</h3>
      <p>
        Changes in brackets are relative to scheduled payments. A dash means
        unavailable or beyond the horizon.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full whitespace-nowrap text-right">
          <thead>
            <tr>
              <th>Metric</th>
              {runs.map((x, i) => (
                <th key={i}>
                  {x.name} · {x.status}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Object.entries(summary).map(([key, label]) => {
              const fmt = (v?: number | null) =>
                ["combined", "highest"].includes(key)
                  ? pct(v)
                  : ["duration", "cleared"].includes(key)
                    ? (v ?? "—")
                    : cash(v);
              return (
                <tr key={key}>
                  <th>{label}</th>
                  {runs.map((x, i) => (
                    <td key={i}>
                      {x.status === "incomplete"
                        ? "—"
                        : fmt(x.summary?.[key as "debt"])}{" "}
                      {results[i - 1]?.delta && (
                        <>({fmt(results[i - 1].delta?.[key])})</>
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
            <tr>
              <th>Goal reached</th>
              <td>—</td>
              {results.map((x, i) => (
                <td key={i}>{x.completion ?? "—"}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      {ranges.cost && (
        <p>
          Valid proposals · borrowing cost {ranges.cost.map(cash).join(" to ")}{" "}
          · debt {ranges.debt?.map(cash).join(" to ")} · observed payoff{" "}
          {ranges.duration?.join("–") ?? "—"} months. Assumption range only.
        </p>
      )}
      {goal && (
        <div className="rounded-lg bg-teal-50 p-3">
          <b>Goal planner · {goal.status}</b>
          {"reason" in goal ? (
            <p>{goal.reason}</p>
          ) : (
            <>
              <p>
                Tested monthly contribution {cash(goal.required)} · reached{" "}
                {goal.date ?? "—"} · budget gap {cash(goal.shortfall)} · fixed
                budget date {goal.fixed ?? "—"} · alternative{" "}
                {goal.alternative ?? "—"} · best tested reduction{" "}
                {cash(goal.maximum)}
              </p>
              <p>
                {goal.assumption} {goal.iterations} runs.
              </p>
            </>
          )}
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          Inspect projection
          <select value={which} onChange={(e) => set(+e.target.value)}>
            {runs.map((x, i) => (
              <option key={i} value={i}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Chart
          <select
            aria-label="Chart"
            value={metric}
            onChange={(e) => choose(e.target.value)}
          >
            {Object.entries(metrics).map(([k, n]) => (
              <option key={k} value={k}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </div>
      {[
        ...r.issues,
        ...r.warnings,
        ...r.rejected.map((e) => e.date + " · " + e.type + " · " + e.reason),
      ].map((x, i) => (
        <p className="text-amber-900" key={i}>
          {x}
        </p>
      ))}
      {r.recovery && <p>First recovery month {r.recovery}</p>}
      {results[which - 1]?.closureChanges.map((c) => (
        <p key={c.account}>
          Closure {c.account.slice(-5)} · baseline {c.baseline ?? "—"} ·
          proposal {c.proposed ?? "—"}
        </p>
      ))}
      {m && (
        <>
          <div
            className="h-72 min-w-0"
            role="group"
            aria-label={"Projected " + metrics[metric as "debt"]}
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={plot}>
                <CartesianGrid strokeDasharray="3 4" />
                <XAxis dataKey="date" minTickGap={40} />
                <YAxis
                  width={68}
                  tickFormatter={(n) =>
                    metric === "combined"
                      ? pct(n)
                      : metric === "goal"
                        ? n
                          ? "Yes"
                          : "No"
                        : "₹" +
                          Intl.NumberFormat("en-IN", {
                            notation: "compact",
                          }).format(n / 100)
                  }
                />
                <Tooltip
                  formatter={(n) =>
                    metric === "combined"
                      ? pct(Number(n))
                      : metric === "goal"
                        ? Number(n)
                          ? "Yes"
                          : "No"
                        : cash(Number(n))
                  }
                />
                <Legend />
                {keys.map((k, i) => (
                  <Line
                    key={k}
                    dataKey={k}
                    stroke={colors[i % 5]}
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
          <label>
            Projection month · {m.date}
            <input
              type="range"
              min={0}
              max={r.months.length - 1}
              value={at}
              onChange={(e) => seek(+e.target.value)}
            />
          </label>
          <p>
            Opening {cash(m.opening)} · income {cash(m.income)} · essentials{" "}
            {cash(m.essential)} · discretionary {cash(m.discretionary)} ·
            reserve saved {cash(m.contribution)} · savings {cash(m.reserve)}
          </p>
          <p>
            Due {cash(m.mandatory)} · paid {cash(m.paid)} · extra{" "}
            {cash(m.extra)} · interest {cash(m.interest)} · fees {cash(m.fees)}{" "}
            · spending {cash(m.spending)} · new debt {cash(m.borrowed)}
          </p>
          <p>
            Closing {cash(m.debt)} · available {cash(m.cash)} · overdue{" "}
            {cash(m.overdue)} · debt service {pct(m.dti)} · use{" "}
            {pct(m.combined)}
          </p>
          {r.executed
            .filter((x) => x.date.startsWith(m.date.slice(0, 7)))
            .map((e) => (
              <p key={e.id}>
                {e.date} · {e.type} · {e.reason}{" "}
                {e.applied != null && cash(e.applied)}
              </p>
            ))}
          {m.accounts.map((a, i) => (
            <p key={a.id}>
              Account {i + 1} ·{" "}
              {a.closed ? "Closed" : a.balance ? cash(a.balance) : "Paid off"} ·
              paid {cash(a.paid + a.extra)} · rate {pct(a.rate)} · limit{" "}
              {cash(a.limit)} · available {cash(a.available)} · {pct(a.ratio)}
            </p>
          ))}
          {analysis && (
            <div className="rounded-xl bg-slate-50 p-3">
              <b>Borrowing comparison</b>
              <p>
                Interest saved {cash(analysis.interestSaving)} · net saving{" "}
                {cash(analysis.netSaving)} · first break-even{" "}
                {analysis.breakEven ?? "not observed"}
              </p>
              <p>
                {analysis.scope} This month’s cash change{" "}
                {cash(analysis.path[at]?.cashChange)} and scheduled payment
                change {cash(analysis.path[at]?.paymentChange)}.
              </p>
              {analysis.lowerPaymentHigherCost && (
                <p>Lower payments in some months come with a higher cost.</p>
              )}
              {analysis.feesOffset && <p>Fees offset interest savings.</p>}
              {analysis.contracts.map((x) => (
                <p key={x.id}>
                  {x.type} · principal {cash(x.principal)} · EMI or scheduled
                  payment {cash(x.emi)} · fees {cash(x.fee)} · payoff{" "}
                  {x.months ?? "beyond horizon"} · previous dues{" "}
                  {cash(x.existingDue)} · contract cost{" "}
                  {cash(x.fullContractCost)}{" "}
                  {x.type === "transfer" && (
                    <>
                      · promotion end balance {cash(x.promoBalance)} · later
                      interest {cash(x.postPromoInterest)}
                    </>
                  )}
                </p>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
