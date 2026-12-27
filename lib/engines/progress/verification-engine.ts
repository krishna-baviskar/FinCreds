import { decisionRequest, type RequestInput } from "../../domain/decisions";
import { compareReports } from "../report-comparison";
import type { CreditReport } from "../../domain/credit";
import { metrics } from "./goal-tracker";
import type { Book, Observation } from "../planning/state-machine";
import { current } from "../planning/state-machine";
export function observe(
  b: Book,
  initial: CreditReport,
  source: RequestInput,
  day: string,
  update?: { account: string; balance: number },
): Observation {
  const p = b.plan,
    r = source.report,
    prior = current(b);
  if (
    r.userId !== p.userId ||
    initial.id !== p.reportId ||
    initial.userId !== p.userId ||
    r.bureau !== initial.bureau ||
    (r.reportDate && prior.reportDate && r.reportDate < prior.reportDate)
  )
    throw Error("Incompatible evidence");
  const d = decisionRequest.parse({ ...source, terms: {}, asOf: day });
  if (update) {
    if (prior.reportId !== r.id) throw Error("Review the new report first");
    const a = d.report.accounts.find((x) => x.id === update.account);
    if (!a) throw Error("Unknown account");
    for (const x of d.report.accounts) {
      const v = prior.accounts.find((y) => y.id === x.id);
      if (v) x.outstandingBalancePaise = v.balance;
    }
    a.outstandingBalancePaise = update.balance;
  }
  const next = metrics(d),
    matched: string[] = [],
    warnings: string[] = [];
  if (initial.id !== r.id) {
    const report = compareReports(initial, r);
    warnings.push(...report.warnings);
    if (report.missing.length || report.newlyReported.length)
      warnings.push(
        "Unmatched accounts need review. Absence does not establish payoff.",
      );
    for (const x of report.pairs) {
      const a = next.accounts.find((y) => y.id === x.to);
      if (a) a.id = x.from;
      if (x.balance !== null && x.balance < 0) matched.push(x.from);
    }
  }
  return {
    day,
    metrics: next,
    matched,
    warnings,
    source:
      update || r.source === "manual-entry" || r.id === prior.reportId
        ? "user-supplied"
        : "report-observed",
  };
}
export function verify(b: Book, account: string) {
  const observation = b.observations.at(-1);
  const hit =
    observation?.matched.includes(account) &&
    observation.source === "report-observed";
  return {
    status: observation?.warnings.length
      ? "requires-review"
      : hit
        ? "evidence-matched"
        : observation
          ? "user-confirmed"
          : "unverified",
    reference: observation?.metrics.reportId,
    day: observation?.day,
    balance:
      observation?.metrics.accounts.find((a) => a.id === account)?.balance ??
      null,
    limitation:
      "Only the observed balance can be matched. Specific payments have no independent verification.",
  };
}
