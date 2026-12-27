import { decisionRequest, type Decision } from "../../domain/decisions";
import { affordability } from "../affordability";
import { addMoney, D, multiplyMoney } from "../../domain/money";
import { emi } from "../emi-calculator";
import { required } from "../optimization/allocation";
export function protectedCash(d: Decision) {
  const r = d.profile.emergencyReserveContributionPaise;
  return affordability(
    {
      ...d.profile,
      emergencyReserveContributionPaise:
        r === null ? null : Math.max(d.reserveFloorPaise, r),
    },
    d.report.accounts,
  );
}
export function stressTest(input: unknown) {
  const d = decisionRequest.parse(input),
    cash = protectedCash(d);
  const scenarios = [
    { name: "Current", income: 0, expense: 0, once: 0, rate: 0 },
    {
      name: "Income reduction",
      income: d.incomeShock,
      expense: 0,
      once: 0,
      rate: 0,
    },
    { name: "Income down 20%", income: 20, expense: 0, once: 0, rate: 0 },
    {
      name: "Essential expense increase",
      income: 0,
      expense: d.expenseShock,
      once: 0,
      rate: 0,
    },
    {
      name: "Unexpected expense",
      income: 0,
      expense: 0,
      once: d.unexpectedPaise,
      rate: 0,
    },
    {
      name: "Floating rate rise",
      income: 0,
      expense: 0,
      once: 0,
      rate: d.rateShock,
    },
  ];
  return scenarios.map((s) => {
    const accounts = d.report.accounts.map((a) => ({ ...a }));
    const missing: string[] = [];
    if (d.report.coverage !== "complete" || !d.report.reportDate)
      missing.push("report coverage");
    if (s.rate)
      for (const a of accounts) {
        if (
          a.interestRateType !== "floating" ||
          a.outstandingBalancePaise === 0
        )
          continue;
        if (
          !a.remainingTenureMonths ||
          a.interestRate === null ||
          a.outstandingBalancePaise === null ||
          a.creditFacilityType !== "installment" ||
          a.interestRate + s.rate > 1000
        ) {
          missing.push("floating terms");
          continue;
        }
        a.emiAmountPaise = emi({
          principalPaise: a.outstandingBalancePaise,
          nominalAnnualPercent: new D(a.interestRate).add(s.rate).toNumber(),
          months: a.remainingTenureMonths,
        }).emiPaise;
      }
    const income =
      cash.incomePaise === null
        ? null
        : multiplyMoney(
            cash.incomePaise,
            new D(100).minus(s.income).div(100).toString(),
          );
    const expenses =
      cash.essentialPaise === null
        ? null
        : addMoney(
            multiplyMoney(
              cash.essentialPaise,
              new D(100).plus(s.expense).div(100).toString(),
            ),
            s.once,
          );
    const adjusted = affordability(
      {
        ...d.profile,
        monthlyNetIncomePaise: income,
        essentialExpensesPaise: expenses,
        housingExpensesPaise: null,
        transportationExpensesPaise: null,
        insuranceExpensesPaise: null,
        dependentExpensesPaise: null,
        otherEssentialExpensesPaise: null,
        emergencyReserveContributionPaise: cash.reservePaise,
      },
      accounts,
    );
    missing.push(...cash.warnings, ...adjusted.missing, ...adjusted.warnings);
    const complete = !missing.length && adjusted.cashFlowPaise !== null;
    const short =
      complete &&
      income !== null &&
      expenses !== null &&
      adjusted.mandatoryPaise !== null
        ? Math.max(0, adjusted.mandatoryPaise - Math.max(0, income - expenses))
        : null;
    const affected = accounts
      .filter(
        (a) =>
          (s.rate && a.interestRateType === "floating") ||
          (adjusted.shortfall && (required(a) ?? 0) > 0),
      )
      .map((a) => a.id);
    return {
      scenario: s,
      cashFlowPaise: complete ? adjusted.cashFlowPaise : null,
      deficitPaise: complete ? adjusted.deficitPaise : null,
      requiredShortfallPaise: short,
      affected,
      missing,
      complete,
      borrowingReported: d.borrowingForPayments,
      highBurden:
        adjusted.dtiPercent === null
          ? null
          : adjusted.dtiPercent > d.burdenPercent,
      explanation: !complete
        ? "Verify missing or conflicting inputs before planning."
        : short
          ? "Even before discretionary spending and reserve, mandatory payments are underfunded. Review due dates with lenders."
          : adjusted.shortfall
            ? "Monthly plan exceeds income after protected spending. Pause extras."
            : "Planned payments fit the monthly inputs. Check actual cash timing before each due date.",
    };
  });
}
