import { scenario, event, type Scenario } from "./events";
import { twin, type FinancialDigitalTwin } from "./financial-simulator";
import { decisionExample } from "../../domain/decision-examples";
export function demoTwin(i = 6) {
  const input = decisionExample(i);
  if (i >= 6) input.report.accounts[2].remainingTenureMonths = 24;
  return twin(input, "DEMO");
}
export function choices(t: FinancialDigitalTwin) {
  const rows = t.data.report.accounts,
    cards = rows.filter((a) => a.creditFacilityType === "revolving"),
    account = cards[0]?.id ?? rows[0]?.id,
    loan =
      rows.find((a) => a.creditFacilityType === "installment")?.id ?? account;
  const amount = 500000,
    monthly = { frequency: "monthly", amount },
    debt = rows.filter((a) => a.outstandingBalancePaise).slice(0, 2);
  return {
    pay: { amount: 2000000, account },
    monthly,
    spend: { amount: 100000, account },
    limitUp: { amount: 5000000, account },
    limitDown: { amount, account },
    incomeUp: { percent: 10 },
    incomeDown: { percent: 20 },
    essentialUp: { amount },
    essentialDown: { amount },
    discretionary: { amount },
    reserve: { amount: 1000000 },
    withdraw: { amount },
    unexpected: { amount: 2500000 },
    rate: { account: loan, rate: 17 },
    prepay: { account: loan, option: "tenure", amount: 2000000, fee: 20000 },
    borrow: {
      kind: "personal-loan",
      principal: 50000000,
      rate: 12,
      months: 36,
      fee: 500000,
    },
    transfer: {
      account,
      amount: 3000000,
      limit: 5000000,
      rate: 0,
      promo: 6,
      after: 32,
      payment: 400000,
      fee: 60000,
      tax: 10800,
    },
    consolidate: {
      accounts: debt.map((a) => a.id),
      principal: debt.reduce((s, a) => s + (a.outstandingBalancePaise ?? 0), 0),
      rate: 13,
      months: 48,
      fee: 100000,
      foreclosure: 20000,
      other: 0,
    },
    close: { account },
    delay: { account },
    strategy: { strategy: "snowball" },
  };
}
export const names = [
  "Reduce card utilisation",
  "Pay ₹5,000 monthly",
  "Pay ₹10,000 monthly",
  "Avalanche vs snowball",
  "Personal loan prepayment",
  "Balance transfer",
  "Debt consolidation",
  "Income down 20%",
  "Unexpected ₹25,000 expense",
  "New personal loan",
  "Utilisation goal",
  "Three recovery paths",
  "Sensitivity range",
];
export function templates(t: FinancialDigitalTwin, i: number, horizon = 12) {
  const c = choices(t);
  function make(
    name: string,
    k: keyof typeof c,
    overrides: object = {},
    strategy = "hybrid",
  ) {
    const action = event.parse({
      type: k,
      ...c[k],
      ...overrides,
      id: "a1",
      date: t.asOf,
    });
    return scenario.parse({ name, horizon, strategy, actions: [action] });
  }
  const monthly = (n: number, s = "hybrid", name = s) =>
    make(name, "monthly", { amount: n * 100 }, s);
  const name = names[i];
  switch (i) {
    case 0:
      return [make(name, "pay")];
    case 1:
      return [monthly(5000, "hybrid", name)];
    case 2:
      return [monthly(10000, "hybrid", name)];
    case 3:
      return [monthly(10000, "avalanche"), monthly(10000, "snowball")];
    case 4:
      return [
        make("Reduce tenure", "prepay"),
        make("Reduce EMI", "prepay", { option: "emi" }),
      ];
    case 5:
      return [make(name, "transfer")];
    case 6:
      return [make(name, "consolidate")];
    case 7:
      return [make(name, "incomeDown")];
    case 8:
      return [make(name, "unexpected")];
    case 9:
      return [make(name, "borrow")];
    case 10:
      return [monthly(10000, "utilization-first", name)];
    case 11:
      return [
        monthly(5000, "snowball"),
        monthly(10000, "hybrid"),
        monthly(15000, "avalanche"),
      ];
    default:
      return [
        monthly(12000, "hybrid", "Optimistic"),
        monthly(10000, "hybrid", "Base"),
        monthly(7000, "hybrid", "Adverse"),
      ];
  }
}
export function duplicate(p: Scenario) {
  return { ...structuredClone(p), name: p.name.slice(0, 50) + " copy" };
}
