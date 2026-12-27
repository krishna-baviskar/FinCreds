import type { CreditReport, FinancialProfile } from "../domain/credit";
import { defaults } from "../domain/decision-examples";
import { financialHealth } from "../engines/financial-health";
import { evaluate } from "../engines/recommendations";
import { twin, simulate } from "../engines/simulation/financial-simulator";
import { indianCalendarDate } from "../domain/rates";
import type { Settings } from "../domain/decisions";
export function inspectReport(
  report: CreditReport,
  profile: FinancialProfile,
  budgetPaise = 0,
  terms: Settings["terms"] = {},
  today = indianCalendarDate(new Date().toISOString()),
) {
  const health = financialHealth(report, profile, today);
  const data = {
    ...defaults(),
    asOf: today,
    budgetPaise,
    terms,
    report,
    profile,
    proposed: undefined,
  };
  const snapshot = twin(
    data,
    report.source === "synthetic-demo" ? "DEMO" : "ACTUAL",
  );
  const ready =
    !snapshot.missing.length &&
    snapshot.cash.complete &&
    !snapshot.cash.shortfall;
  const decision = evaluate(data, ready ? "compare" : "diagnosis");
  const projection = ready
    ? simulate(snapshot, {
        horizon: 6,
        actions: budgetPaise
          ? [
              {
                id: "extra",
                type: "monthly",
                date: today,
                amount: budgetPaise,
                frequency: "monthly",
              },
            ]
          : [],
      })
    : null;
  return { health, decision, snapshot, projection };
}
