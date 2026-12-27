"use client";
import { useState } from "react";
import { choices } from "@/lib/engines/simulation/templates";
import { event, type Action } from "@/lib/engines/simulation/events";
import type { FinancialDigitalTwin } from "@/lib/engines/simulation/financial-simulator";
import { strategies } from "@/lib/domain/decisions";
import { rupeesToPaise } from "@/lib/domain/money";
const labels = {
  pay: "Extra payment",
  monthly: "Monthly extra payment",
  spend: "Card spending",
  limitUp: "Increase limit",
  limitDown: "Reduce limit",
  incomeUp: "Increase income",
  incomeDown: "Reduce income",
  essentialUp: "Increase essentials",
  essentialDown: "Reduce essentials",
  discretionary: "Set discretionary spending",
  reserve: "Set reserve contribution",
  withdraw: "Reserve withdrawal",
  unexpected: "Unexpected expense",
  rate: "Change annual rate",
  prepay: "Loan prepayment",
  borrow: "New loan",
  transfer: "Balance transfer",
  consolidate: "Consolidation",
  close: "Close account",
  delay: "Delay payment • risk only",
  strategy: "Change strategy",
};
export function FinancialActionBuilder({
  t,
  initial,
  save,
}: {
  t: FinancialDigitalTwin;
  initial?: Action;
  save: (a: Action) => void;
}) {
  const options = choices(t),
    [kind, select] = useState<keyof typeof options>(initial?.type ?? "pay"),
    [error, fail] = useState("");
  const fields: Record<string, unknown> =
    initial?.type === kind ? initial : options[kind];
  const accounts = t.data.report.accounts;
  const shock = /^(income|essential)/.test(kind);
  const keys = Object.keys(options[kind]).filter(
    (k) =>
      ![
        "frequency",
        "account",
        "accounts",
        "option",
        "strategy",
        "kind",
      ].includes(k),
  );
  const money = (k: string) =>
    !["percent", "months", "rate", "promo", "after"].includes(k);
  const allow = [
    "monthly",
    "pay",
    "prepay",
    "delay",
    "rate",
    "close",
    "transfer",
    "spend",
    "limitUp",
    "limitDown",
  ].includes(kind);
  const recur = [
    "prepay",
    "spend",
    "withdraw",
    "limitUp",
    "limitDown",
    "delay",
    "close",
  ].includes(kind);
  const [monthly, setMonthly] = useState(initial?.frequency === "monthly");
  return (
    <form
      className="space-y-3 rounded-xl bg-slate-50 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        try {
          const f = new FormData(e.currentTarget),
            read = (k: string) => String(f.get(k) ?? "");
          const draft: Record<string, unknown> = {
            id: initial?.id ?? crypto.randomUUID(),
            date: read("date"),
            type: kind,
            enabled: initial?.enabled ?? true,
            assumptions: read("assumptions"),
            frequency:
              kind === "monthly" || (recur && monthly) ? "monthly" : "once",
          };
          for (const k of [
            "until",
            "end",
            "kind",
            "account",
            "option",
            "strategy",
          ])
            if (read(k)) draft[k] = read(k);
          if (kind === "consolidate") draft.accounts = f.getAll("accounts");
          for (const k of keys) {
            const key = k === "percent" ? read("unit") : k;
            draft[key] = money(key) ? rupeesToPaise(read(k)) : Number(read(k));
          }
          const a = event.parse(draft);
          save(a);
          fail("");
        } catch {
          fail(
            "Check dates, amounts, rate, recurrence and account selection. Consolidation needs two or more debts.",
          );
        }
      }}
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <label>
          Financial action
          <select
            value={kind}
            onChange={(e) => {
              select(e.target.value as typeof kind);
              setMonthly(false);
            }}
          >
            {Object.entries(labels).map(([k, v]) => (
              <option value={k} key={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          Effective date
          <input
            name="date"
            type="date"
            required
            min={t.asOf}
            defaultValue={initial?.date ?? t.asOf}
          />
        </label>
        {allow && (
          <label key={kind}>
            Account
            <select name="account" defaultValue={String(fields.account ?? "")}>
              {["pay", "monthly"].includes(kind) && (
                <option value="">Portfolio strategy</option>
              )}
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.accountType} {a.maskedAccountReference ?? a.id.slice(-5)}
                </option>
              ))}
            </select>
          </label>
        )}
        {kind === "consolidate" && (
          <fieldset>
            <legend>Settle in full</legend>
            {accounts.map((a) => (
              <label key={a.id}>
                <input
                  name="accounts"
                  type="checkbox"
                  value={a.id}
                  defaultChecked={(fields.accounts as string[]).includes(a.id)}
                />{" "}
                {a.accountType} {a.maskedAccountReference}
              </label>
            ))}
          </fieldset>
        )}
        {shock && (
          <label>
            Change unit
            <select
              name="unit"
              defaultValue={fields.amount != null ? "amount" : "percent"}
            >
              <option value="percent">Percent</option>
              <option value="amount">Rupees</option>
            </select>
          </label>
        )}
        {keys.map((k) => (
          <label key={kind + k}>
            {(
              {
                after: "Post-promotion rate %",
                rate: "Annual rate %",
                promo: "Promotional months",
                percent: "Change",
                other: "Other fees",
              } as Record<string, string>
            )[k] ?? k}
            {money(k) ? " (₹)" : ""}
            <input
              type="number"
              required
              min="0"
              step={["promo", "months"].includes(k) ? 1 : 0.01}
              name={k}
              defaultValue={
                Number(fields[k] ?? fields.amount) /
                (money(k) || (k === "percent" && fields.amount != null)
                  ? 100
                  : 1)
              }
            />
          </label>
        ))}
        {(shock || ["reserve", "discretionary", "rate"].includes(kind)) && (
          <label>
            Recover from month
            <input
              name="until"
              type="date"
              defaultValue={String(fields.until ?? "")}
            />
          </label>
        )}
        {recur && (
          <label>
            <input
              type="checkbox"
              checked={monthly}
              onChange={(e) => setMonthly(e.target.checked)}
            />{" "}
            Repeat monthly
          </label>
        )}
        {(kind === "monthly" || (recur && monthly)) && (
          <label>
            Repeat through
            <input type="date" name="end" defaultValue={initial?.end} />
          </label>
        )}
        {["kind", "strategy", "option"]
          .filter((k) => k in options[kind])
          .map((k) => (
            <label key={k}>
              {k}
              <select name={k} defaultValue={String(fields[k])}>
                {(k === "strategy"
                  ? strategies
                  : k === "kind"
                    ? ["personal-loan", "home-loan", "vehicle-loan", "other"]
                    : ["tenure", "emi"]
                ).map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          ))}
        <label>
          Assumptions
          <input
            name="assumptions"
            maxLength={160}
            defaultValue={
              initial?.assumptions ?? "Hypothetical monthly settlement"
            }
          />
        </label>
      </div>
      {error && <p role="alert">{error}</p>}
      <button>{initial ? "Update action" : "Add financial action"}</button>
    </form>
  );
}
