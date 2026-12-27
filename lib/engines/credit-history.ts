import { z } from "zod";
import {
  creditReport,
  statuses,
  type CreditReport,
  reviewAccounts,
} from "../domain/credit";
import { date } from "../domain/rates";
import { percent } from "../domain/money";
const windowDays = z.union([
  z.literal(30),
  z.literal(90),
  z.literal(180),
  z.literal(365),
]);
const monthIndex = (s: string) =>
  Number(s.slice(0, 4)) * 12 + Number(s.slice(5, 7));
export function creditHistory(
  input: CreditReport,
  asOf: string,
  window: z.infer<typeof windowDays> = 90,
) {
  const report = creditReport.parse(input),
    end = date.parse(asOf),
    days = windowDays.parse(window);
  if (report.reportDate && report.reportDate > end)
    throw RangeError("Report after as-of date");
  const accounts = report.accounts.filter(
    (a) => !a.openedAt || a.openedAt <= end,
  );
  const ages = accounts.flatMap((a) =>
    a.openedAt ? [monthIndex(end) - monthIndex(a.openedAt)] : [],
  );
  const distribution = Object.fromEntries(
    statuses.map((s) => [
      s,
      accounts.filter((a) => a.accountStatus === s).length,
    ]),
  );
  const recent = report.enquiries.filter(
    (e) =>
      e.enquiryDate &&
      e.enquiryDate <= end &&
      Date.parse(end) - Date.parse(e.enquiryDate) < days * 86400000,
  );
  const counts = { hard: 0, soft: 0, unknown: 0 };
  for (const e of recent) counts[e.enquiryType]++;
  const eligible = new Set(accounts.map((a) => a.id));
  const spans = new Map<
    string,
    { first: number; last: number; count: number }
  >();
  let late = 0,
    onTime = 0,
    missed = 0,
    unknown = 0,
    gaps = 0;
  for (const p of report.paymentHistory) {
    if (!eligible.has(p.accountId) || p.reportingMonth > end.slice(0, 7))
      continue;
    const n = monthIndex(p.reportingMonth),
      span = spans.get(p.accountId) ?? { first: n, last: n, count: 0 };
    span.first = Math.min(span.first, n);
    span.last = Math.max(span.last, n);
    span.count++;
    spans.set(p.accountId, span);
    if (
      (p.paymentDate && p.paymentDate > end) ||
      (p.paymentStatus === "paid-on-time" &&
        p.daysPastDue !== null &&
        p.daysPastDue > 0)
    )
      unknown++;
    else if (p.paymentStatus === "paid-on-time") onTime++;
    else if (p.paymentStatus === "paid-late") late++;
    else if (p.paymentStatus === "missed") missed++;
    else unknown++;
  }
  for (const s of spans.values()) gaps += s.last - s.first + 1 - s.count;
  const known = onTime + late + missed;
  return {
    asOf: end,
    windowDays: days,
    oldestMonths: ages.length ? Math.max(...ages) : null,
    newestMonths: ages.length ? Math.min(...ages) : null,
    averageMonths: ages.length
      ? ages.reduce((a, b) => a + b, 0) / ages.length
      : null,
    missingAges: accounts.length - ages.length,
    active: distribution.active,
    closed: distribution.closed,
    revolving: accounts.filter((a) => a.creditFacilityType === "revolving")
      .length,
    installment: accounts.filter((a) => a.creditFacilityType === "installment")
      .length,
    distribution,
    late,
    missed,
    onTime,
    knownPeriods: known,
    unknownPeriods: unknown + gaps,
    gaps,
    accountsWithoutHistory: accounts.length - spans.size,
    punctualityPercent: percent(onTime, known),
    recentEnquiries: recent.length,
    enquiryTypes: counts,
    undatedEnquiries: report.enquiries.filter((e) => !e.enquiryDate).length,
    warnings: reviewAccounts(accounts),
  };
}
