import {
  creditReport,
  type CreditReport,
  type CreditAccount,
  reviewAccounts,
} from "../domain/credit";
import { snapshot } from "./optimization/allocation";
function key(a: CreditAccount) {
  return a.lenderName && a.maskedAccountReference && a.openedAt
    ? [
        a.lenderName.trim().toLowerCase(),
        a.maskedAccountReference,
        a.accountType,
        a.openedAt,
      ].join("|")
    : null;
}
function delta(
  old: number | null | undefined,
  current: number | null | undefined,
) {
  return old == null || current == null ? null : current - old;
}
export function compareReports(first: CreditReport, second: CreditReport) {
  const a = creditReport.parse(first),
    b = creditReport.parse(second);
  if (
    a.userId !== b.userId ||
    a.bureau !== b.bureau ||
    !a.reportDate ||
    !b.reportDate ||
    a.reportDate >= b.reportDate
  )
    throw Error("Select earlier and later reports from one bureau and owner");
  const old = snapshot(a.accounts, 30),
    current = snapshot(b.accounts, 30);
  const left = a.accounts,
    right = b.accounts;
  const unique = (list: CreditAccount[], id: string | null) =>
    id !== null && list.filter((x) => key(x) === id).length === 1;
  const pairs = left.flatMap((x) => {
    const id = key(x);
    if (!unique(left, id) || !unique(right, id)) return [];
    const y = right.find((y) => key(y) === id)!;
    const previous = a.paymentHistory.filter((r) => r.accountId === x.id);
    return [
      {
        from: x.id,
        to: y.id,
        reference: y.maskedAccountReference,
        lender: y.lenderName,
        status: [x.accountStatus, y.accountStatus],
        balance: delta(x.outstandingBalancePaise, y.outstandingBalancePaise),
        limit: delta(x.creditLimitPaise, y.creditLimitPaise),
        overdue: delta(x.overdueAmountPaise, y.overdueAmountPaise),
        use: delta(
          old.individual.find((v) => v.accountId === x.id)?.percent,
          current.individual.find((v) => v.accountId === y.id)?.percent,
        ),
        newMonths: b.paymentHistory
          .filter(
            (r) =>
              r.accountId === y.id &&
              !previous.some((v) => v.reportingMonth === r.reportingMonth),
          )
          .map((r) => r.reportingMonth),
      },
    ];
  });
  const prior = a.enquiries.slice();
  const enquiries = b.enquiries.filter((q) => {
    const idx = prior.findIndex(
      (x) =>
        x.lenderName === q.lenderName &&
        x.enquiryDate === q.enquiryDate &&
        x.enquiryPurpose === q.enquiryPurpose &&
        x.requestedAmountPaise === q.requestedAmountPaise &&
        x.enquiryType === q.enquiryType,
    );
    if (idx < 0) return true;
    prior.splice(idx, 1);
    return false;
  });
  const s = a.scoreRecord,
    t = b.scoreRecord;
  return {
    score:
      s && t && s.rangeMin === t.rangeMin && s.rangeMax === t.rangeMax
        ? delta(s.reportedScore, t.reportedScore)
        : null,
    utilization:
      old.complete && current.complete
        ? delta(old.combined, current.combined)
        : null,
    pairs,
    newlyReported: right.filter((x) => !pairs.some((p) => p.to === x.id)),
    missing: left.filter((x) => !pairs.some((p) => p.from === x.id)),
    enquiries,
    newHistory: b.paymentHistory.filter(
      (x) => !pairs.some((p) => p.to === x.accountId),
    ),
    warnings: [...reviewAccounts(left), ...reviewAccounts(right)],
    notice:
      "Observed differences only. Check unmatched accounts and potential matches. Absence does not establish closure. Balance changes do not establish payment.",
  };
}
