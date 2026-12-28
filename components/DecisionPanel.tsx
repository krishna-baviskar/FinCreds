"use client";
import { useState } from "react";
import {
  cases,
  decisionExample,
  defaults,
} from "@/lib/domain/decision-examples";
import {
  goals,
  modes,
  strategies,
  type Settings,
} from "@/lib/domain/decisions";
import { formatINR, rupeesToPaise } from "@/lib/domain/money";
import { evaluate, type Evaluation } from "@/lib/engines/recommendations";
import { Button } from "./ui/button";
const money = (n: number | null) => (n === null ? "Unknown" : formatINR(n));
const ratio = (n: number | null) =>
  n === null ? "Unknown" : Number(n.toFixed(2)) + "%";
const names = [
  "Diagnosis",
  "Repayments",
  "Compare strategies",
  "Stress test",
  "Loan readiness",
] as const;
type Report = { id: string; report_date: string | null; bureau: string };
function Results({ data, strategy }: { data: Evaluation; strategy: string }) {
  const [tab, setTab] = useState<string>(names[0]),
    [shock, select] = useState(0);
  const { diagnosis, plans, loan, accounts } = data;
  const plan = plans.find((p) => p.strategy === strategy);
  const stress = diagnosis.stress[shock];
  function label(id: string | null) {
    const a = accounts.find((a) => a.id === id);
    return a
      ? a.type + " " + (a.reference || "Reference unavailable")
      : "Portfolio";
  }
  return (
    <div className="mt-6 space-y-5 break-words">
      <div className="flex flex-wrap gap-2">
        {names.map((n) => (
          <button
            key={n}
            onClick={() => setTab(n)}
            aria-pressed={tab === n}
            className="rounded-full border px-3 py-2 text-sm aria-pressed:bg-teal-900 aria-pressed:text-white"
          >
            {n}
          </button>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-3 rounded-xl bg-teal-50 p-4 text-sm">
        <p>
          Report date
          <br />
          <b>{data.reportDate || "Unknown"}</b>
        </p>
        <p>
          Monthly cash flow
          <br />
          <b>{money(diagnosis.cash.cashFlowPaise)}</b>
        </p>
        <p>
          Extra capacity
          <br />
          <b>{money(plan?.capacityPaise ?? null)}</b>
        </p>
      </div>
      {tab === "Diagnosis" && (
        <section className="space-y-2">
          <h3>Findings by urgency</h3>
          {!diagnosis.findings.length && (
            <p>No matching findings in the supplied records.</p>
          )}
          {diagnosis.findings.map((f) => (
            <details className="rounded-lg border p-3" key={f.id}>
              <summary>
                <strong>
                  P{f.priority} · {f.title}
                </strong>{" "}
                · {f.severity} · {label(f.accountId)}
              </summary>
              <p className="my-2">
                {f.description} {f.priorityReason}
              </p>
              <p className="font-medium text-teal-800">
                {f.recommendedActions.join(" ")}
              </p>
              <ul className="mt-2 text-sm">
                {f.evidence.map((e, i) => (
                  <li key={i}>
                    {e.field} ·{" "}
                    {e.value === null
                      ? "Unknown"
                      : e.unit.startsWith("paise") &&
                          typeof e.value === "number"
                        ? money(e.value)
                        : String(e.value) + " " + e.unit}{" "}
                    · {e.observedAt || "Undated"} · {e.method} ·{" "}
                    {e.verificationStatus}
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </section>
      )}
      {tab === "Repayments" && plan && (
        <section className="space-y-3">
          <h3>
            {plan.strategy} · {plan.status}
          </h3>
          <p>
            {plan.tradeoff} Required {money(plan.requiredPaise)} · Extra{" "}
            {money(plan.additionalPaise)} · Unused {money(plan.unusedPaise)}
          </p>
          {plan.status !== "valid" && (
            <p role="status">
              Review only. Check{" "}
              {plan.errors.map((e) => e.code).join(", ") || "missing terms"}{" "}
              before using any estimates.
            </p>
          )}
          {plan.warnings.map((w) => (
            <p key={w}>{w}</p>
          ))}
          {accounts.map((a) => {
            const row = plan.allocations.find((x) => x.accountId === a.id);
            return (
              <article key={a.id} className="rounded-xl border p-4">
                <b>
                  {label(a.id)} · {money(a.balance)}
                </b>
                {row && (
                  <>
                    <p>
                      Required {money(row.requiredPaise)} · Extra{" "}
                      {money(row.additionalPaise)} · Balance after payment{" "}
                      {money(row.remainingPaise)}
                    </p>
                    <small>{row.reasons.join(" ")}</small>
                  </>
                )}
              </article>
            );
          })}
          <details>
            <summary>Monthly estimate and assumptions</summary>
            {plan.assumptions.map((s) => (
              <p key={s}>{s}</p>
            ))}
            {plan.months.map((m) => (
              <p key={m.month}>
                {m.date} · Interest {money(m.interestPaise)} · Closing{" "}
                {money(m.closingPaise)} · Used{" "}
                {money(m.requiredPaise + m.additionalPaise)}
              </p>
            ))}
          </details>
          <h3>Review steps</h3>
          {data.recommendations.slice(0, 12).map((r) => (
            <p key={r.id}>
              {r.proposedAction} {r.expectedEffect}
            </p>
          ))}
        </section>
      )}
      {tab === "Compare strategies" && (
        <section className="space-y-3">
          <h3>Same budget, different objectives</h3>
          <p>
            With unchanged limits, equal total revolving repayments reduce
            combined utilisation equally.
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            {plans.map((p) => (
              <article key={p.strategy} className="rounded-xl border p-4">
                <h4>
                  {p.strategy} · {p.status}
                </h4>
                <p>
                  Estimated interest {money(p.interestPaise)} · Fees{" "}
                  {money(p.feesPaise)}
                </p>
                <p>
                  {p.duration
                    ? "Repaid by period " + p.duration
                    : p.months.length
                      ? "No payoff shown in " + p.months.length + " periods"
                      : "No projection"}{" "}
                  · Remaining {money(p.remainingPaise)}
                </p>
                <p>
                  After first payment · Combined {ratio(p.after.combined)} ·
                  Highest {ratio(p.after.highest)}
                </p>
                <p>
                  {p.paidOff} paid off · First unused {money(p.unusedPaise)}
                </p>
                <small>
                  {p.tradeoff} {p.warnings.join(" ")}
                </small>
              </article>
            ))}
          </div>
        </section>
      )}
      {tab === "Stress test" && (
        <section className="space-y-3">
          <h3>Monthly resilience</h3>
          <label>
            Shock{" "}
            <select
              className="max-w-full rounded border p-2"
              value={shock}
              onChange={(e) => select(Number(e.target.value))}
            >
              {diagnosis.stress.map((s, i) => (
                <option key={i} value={i}>
                  {s.scenario.name}
                </option>
              ))}
            </select>
          </label>
          <p>
            Income cut {stress.scenario.income}% · Essential increase{" "}
            {stress.scenario.expense}% · One-off {money(stress.scenario.once)} ·
            Rate rise {stress.scenario.rate} pp
          </p>
          <p>
            Projected cash flow {money(stress.cashFlowPaise)} · Deficit{" "}
            {money(stress.deficitPaise)} · Required payment gap{" "}
            {money(stress.requiredShortfallPaise)}
          </p>
          <p>{stress.explanation}</p>
          <p>
            Affected obligations ·{" "}
            {stress.affected.map(label).join(", ") || "None identified"}
          </p>
        </section>
      )}
      {tab === "Loan readiness" && loan && (
        <section className="space-y-2">
          <h3>Budget check · {loan.assessment}</h3>
          <p>
            Estimated EMI {money(loan.emiPaise)} · Remaining cash flow{" "}
            {money(loan.remainingPaise)}
          </p>
          <p>{loan.concerns.join(" ")}</p>
          <p>
            Missing information · {loan.missing.join(", ") || "None identified"}
          </p>
          <p>Review · {loan.checklist.join(", ")}</p>
          <p>This does not predict lender approval.</p>
        </section>
      )}
    </div>
  );
}
export function DecisionPanel({ reports }: { reports?: Report[] }) {
  const [open, toggle] = useState(false),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const [result, show] = useState<{
    data: Evaluation;
    strategy: string;
    runId?: string;
  }>();
  const [known, remember] = useState<Evaluation["accounts"]>([]);
  const [selected, set] = useState(reports?.[0]?.id ?? "6");
  const [revision, bump] = useState(0);
  async function calculate(form: HTMLFormElement) {
    const fields = new FormData(form);
    const get = (key: string) => String(fields.get(key));
    const demo = reports ? null : decisionExample(Number(selected));
    wait(true);
    fail("");
    show(undefined);
    try {
      const settings: Settings = {
        ...defaults(),
        budgetPaise: rupeesToPaise(get("budget")),
        strategy: strategies[Number(get("strategy"))],
        horizon: Number(get("horizon")),
        budgetMode: modes[Number(get("mode"))],
        targetPercent: Number(get("target")),
        preference: goals[Number(get("goal"))],
        unexpectedPaise: rupeesToPaise(get("shock")),
        asOf: get("asOf"),
        proposed: {
          principalPaise: rupeesToPaise(get("loan")),
          months: Number(get("months")),
          nominalAnnualPercent: Number(get("rate")),
        },
      };
      let data: Evaluation & { runId?: string };
      if (demo) data = evaluate({ ...demo, ...settings, terms: demo.terms });
      else {
        for (const { id } of known)
          settings.terms[id] = {
            prepayment: fields.has(id) ? "allowed" : "restricted",
            monthlyFeePaise: fields.has("fees") ? 0 : null,
            minimumPercent: 5,
          };
        const res = await fetch("/api/finance/repayment/compare", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reportId: selected,
            settings,
            persist: fields.has("persist"),
          }),
        });
        if (!res.ok) {
          fail(
            res.status === 429
              ? "Request limit reached. Retry later."
              : "Unable to load or save this assessment. Check your session, report and profile.",
          );
          return;
        }
        data = (await res.json()).data;
        remember(data.accounts);
      }
      show({ data, strategy: settings.strategy, runId: data.runId });
      bump((n) => n + 1);
    } catch {
      fail("Check the financial inputs, dates and supported limits.");
    } finally {
      wait(false);
    }
  }
  return (
    <div className="max-w-7xl mx-auto px-4 pt-4 text-teal-950">
      <button
        className="w-full rounded-xl bg-teal-100 px-5 py-3 font-semibold text-left"
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        Review credit and compare repayment plans {open ? "−" : "+"}
      </button>
      {open && (
        <section className="p-4 sm:p-6 rounded-xl border bg-white space-y-4">
          <h2>Repayment planning</h2>
          <p>
            {reports
              ? "Uses your saved report and monthly profile. First load your account list, then confirm terms."
              : "Synthetic examples only. No information goes to AI."}{" "}
            Estimates only. No payments are sent.
          </p>
          <form
            onChange={() => {
              show(undefined);
              fail("");
            }}
            onSubmit={(e) => {
              e.preventDefault();
              void calculate(e.currentTarget);
            }}
          >
            <fieldset
              disabled={busy}
              className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 [&_label]:grid [&_input]:min-w-0 [&_select]:min-w-0 [&_input]:rounded [&_select]:rounded [&_select]:border [&_input]:border [&_input]:p-2 [&_select]:p-2"
            >
              <label>
                {reports ? "Report" : "Planning example"}
                <select
                  value={selected}
                  onChange={(e) => {
                    set(e.target.value);
                    remember([]);
                  }}
                >
                  {reports
                    ? reports.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.bureau} · {r.report_date}
                        </option>
                      ))
                    : cases.map((c, i) => (
                        <option key={c} value={i}>
                          {c}
                        </option>
                      ))}
                </select>
              </label>
              <label>
                As of
                <input
                  type="date"
                  name="asOf"
                  required
                  defaultValue={
                    reports
                      ? new Date().toISOString().slice(0, 10)
                      : defaults().asOf
                  }
                />
              </label>
              <label>
                Monthly budget (₹)
                <input
                  type="number"
                  name="budget"
                  required
                  min="0"
                  step=".01"
                  defaultValue="10000"
                />
              </label>
              <label>
                Budget includes
                <select name="mode" defaultValue="1">
                  <option value="0">All payments</option>
                  <option value="1">Extra payments only</option>
                </select>
              </label>
              <details className="col-span-full rounded-xl border p-4">
                <summary className="cursor-pointer font-semibold">
                  Strategy, loan and stress test settings
                </summary>
                <p className="my-2 text-sm">
                  Review the assumptions for the projection, extra expense and
                  loan estimate.
                </p>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <label>
                    Strategy
                    <select name="strategy" defaultValue="3">
                      {strategies.map((s, i) => (
                        <option key={s} value={i}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Hybrid objective
                    <select name="goal">
                      {goals.map((s, i) => (
                        <option key={s} value={i}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                  {(
                    [
                      ["horizon", "Months to project", 6, 1, 36],
                      ["target", "Target utilisation (%)", 30, 0, 100],
                      ["shock", "One-off expense (₹)", 10000, 0, 100000000],
                      ["loan", "Proposed loan (₹)", 500000, 1, 100000000],
                      ["rate", "Annual rate (%)", 12, 0, 100],
                      ["months", "Loan term in months", 36, 1, 600],
                    ] as const
                  ).map(([key, text, n, min, max]) => (
                    <label key={key}>
                      {text}
                      <input
                        name={key}
                        type="number"
                        step={key === "rate" ? ".01" : "1"}
                        required
                        min={min}
                        max={max}
                        defaultValue={n}
                      />
                    </label>
                  ))}
                </div>
              </details>
              {reports && (
                <>
                  <label>
                    Save assessment
                    <input type="checkbox" name="persist" />
                  </label>
                  {known.length > 0 && (
                    <>
                      <label>
                        Assume no monthly fees and 5% future card minimums
                        <input type="checkbox" name="fees" />
                      </label>
                      {known.map(({ id, type, reference }, i) => (
                        <label key={id}>
                          Allow fee-free extras on {type} {reference || i + 1}
                          <input type="checkbox" name={id} />
                        </label>
                      ))}
                    </>
                  )}
                </>
              )}
              <Button>{busy ? "Calculating…" : "Calculate plan"}</Button>
            </fieldset>
          </form>
          {error && <p role="alert">{error}</p>}
          {result && (
            <>
              {result.runId && <p>Assessment saved.</p>}
              <Results
                key={revision}
                data={result.data}
                strategy={result.strategy}
              />
            </>
          )}
        </section>
      )}
    </div>
  );
}
