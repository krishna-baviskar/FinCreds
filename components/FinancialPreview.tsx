"use client";

import { sample, profiles as fixtureNames } from "./companion-model";
import { asOf } from "@/lib/domain/synthetic";
import { financialHealth } from "@/lib/engines/financial-health";
import { affordability } from "@/lib/engines/affordability";
import { estimate } from "./demo-loan";
import { formatINR } from "@/lib/domain/money";
const money = (value: number | null) =>
  value === null ? "Unavailable" : formatINR(value);
const ratio = (value: number | null) =>
  value === null
    ? "Unavailable"
    : value.toLocaleString("en-IN", { maximumFractionDigits: 2 }) + "%";
export function FinancialPreview({
  edit,
  selected,
  set,
}: {
  edit?: import("./companion-model").BudgetEdit;
  selected: number;
  set: (i: number) => void;
}) {
  const { report, profile } = sample(selected, edit).d;
  const { metrics, completeness, missing, warnings } = financialHealth(
    report,
    profile,
    asOf,
  );
  const cash = affordability(profile, report.accounts);
  const cards = [
    ["Known debt", money(metrics.outstanding.value)],
    ["Known overdue", money(metrics.overdue.value)],
    ["Revolving utilisation", ratio(metrics.utilization.value)],
    ["Extra capacity / month", money(metrics.capacity.value)],
    ["Debt to income", ratio(metrics.dti.value)],
    ["Known punctuality", ratio(metrics.punctuality.value)],
  ];
  return (
    <details className="mx-auto max-w-7xl px-4 pt-4 text-teal-950">
      <summary className="rounded-xl bg-teal-950 text-white px-5 py-3 font-semibold">
        Explore synthetic financial profiles
      </summary>
      <section className="p-4 sm:p-6 space-y-5 border rounded-xl mt-2">
        <div>
          <h2>Monthly finances</h2>
          <p className="text-sm">
            Fictional accounts as of 31 December 2026.{" "}
            {report.scoreRecord?.reportedScore ?? "No reported score."}
            Independent of the points exercise below.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {fixtureNames.map((name, i) => (
            <button
              key={name}
              aria-pressed={i === selected}
              onClick={() => set(i)}
              className="rounded-full border py-2 px-3 text-sm aria-pressed:bg-teal-800 aria-pressed:text-white"
            >
              {name}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {cards.map(([title, value]) => (
              <div key={title} className="bg-teal-50 rounded-xl p-4">
                <dt className="text-sm">{title}</dt>
                <dd className="font-semibold text-xl tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          {cash.shortfall && (
            <p className="my-3 text-red-800">
              Monthly shortfall of {money(cash.deficitPaise)}
            </p>
          )}
          <p className="text-sm mt-3">
            Data coverage · {completeness}.{" "}
            {missing.includes("current score") && "Bureau score unavailable."}{" "}
            {warnings.length > 0 &&
              "Check possible duplicates and conflicting statuses. Known totals may include duplicates."}{" "}
            {selected === 3 && "Missing limit, balance and income."}
          </p>
        </div>
        <ul className="divide-y">
          {report.accounts.map((a) => (
            <li
              key={a.id}
              className="flex flex-wrap justify-between gap-2 py-3"
            >
              <span>
                {a.lenderName} {a.maskedAccountReference} · {a.accountType}
              </span>
              <strong>{money(a.outstandingBalancePaise)}</strong>
            </li>
          ))}
        </ul>
        <details>
          <summary className="font-semibold">
            Separate EMI example · {formatINR(estimate.emiPaise)} / month
          </summary>
          <p className="py-3">
            Estimate for ₹5,00,000 at 12% nominal annual interest over 36
            months. No fees. Total interest{" "}
            {formatINR(estimate.totalInterestPaise)}.
          </p>
          <div
            className="max-h-72 overflow-auto"
            role="region"
            aria-label="Installment schedule"
            tabIndex={0}
          >
            <table className="w-full text-sm tabular-nums whitespace-nowrap text-right [&_td]:p-2 [&_th]:p-2">
              <thead className="sticky top-0 bg-teal-950 text-white">
                <tr>
                  <th>Due date</th>
                  <th>Payment</th>
                  <th>Principal</th>
                  <th>Interest</th>
                  <th>Closing balance</th>
                </tr>
              </thead>
              <tbody>
                {estimate.rows.map((row) => (
                  <tr key={row.installment} className="even:bg-teal-50">
                    <td>{row.paymentDate}</td>
                    {[
                      row.scheduledPaymentPaise,
                      row.principalPaise,
                      row.interestPaise,
                      row.closingBalancePaise,
                    ].map((v, i) => (
                      <td key={i}>{money(v)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>
    </details>
  );
}
