import type { CreditImprovementPlan } from "./improvement-plan-engine";
import { order } from "./dependency-resolver";
import { generation } from "./model";
export function validate(p: CreditImprovementPlan) {
  try {
    generation.parse(p.config);
    order(p.actions);
    const ids = new Set(p.baseline.accounts.map((a) => a.id));
    if (
      !p.actions.length ||
      p.id !== p.config.id ||
      p.budget > p.config.budget ||
      p.budget > (p.baseline.capacity ?? 0) ||
      p.budget < 0 ||
      p.actions.some(
        (a) =>
          a.userId !== p.userId ||
          a.planId !== p.id ||
          (a.account && !ids.has(a.account)) ||
          a.scheduled < p.start ||
          a.scheduled > p.end ||
          !Number.isSafeInteger(a.amount) ||
          a.amount < 0 ||
          (a.amount && (!p.periods[a.period] || a.bucket === "review")) ||
          (a.bucket === "extra" &&
            (!a.account ||
              p.config.terms[a.account]?.prepayment !== "allowed")),
      )
    )
      return "invalid";
    if (
      p.feasibility === "valid" &&
      (!p.periods.length || p.expected?.debt !== p.periods.at(-1)?.debt)
    )
      return "invalid";
    let debt = p.baseline.debt;
    for (const [i, m] of p.periods.entries()) {
      const rows = p.actions.filter((a) => a.period === i && a.amount);
      if (
        rows
          .filter((a) => a.bucket === "reserve")
          .reduce((s, a) => s + a.amount, 0) !== m.reserve ||
        m.extra > p.budget ||
        m.cash < 0 ||
        m.mandatory + m.extra + m.reserve + m.other + m.cash !== m.income
      )
        return "invalid";
      if (
        m.allocations.length !== ids.size ||
        new Set(m.allocations.map((x) => x.account)).size !== ids.size
      )
        return "invalid";
      for (const row of m.allocations) {
        if (!ids.has(row.account) || row.scheduled > row.due) return "invalid";
        for (const bucket of ["mandatory", "extra"]) {
          const found = rows.filter(
            (a) => a.account === row.account && a.bucket === bucket,
          );
          if (
            found.length > 1 ||
            (found[0]?.amount ?? 0) !==
              (bucket === "extra" ? row.extra : row.due - row.scheduled)
          )
            return "invalid";
        }
      }
      if (
        m.allocations.reduce((s, x) => s + x.due, 0) !== m.mandatory ||
        m.allocations.reduce((s, x) => s + x.extra, 0) !== m.extra
      )
        return "invalid";
      if (
        debt === null ||
        debt + m.interest + m.financedFees - m.mandatory - m.extra !== m.debt
      )
        return "invalid";
      debt = m.debt;
    }
    return p.feasibility;
  } catch {
    return "invalid";
  }
}
