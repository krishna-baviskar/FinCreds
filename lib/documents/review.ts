import {
  creditReport,
  financialProfile,
  reviewAccounts,
} from "../domain/credit";
import { addMoney } from "../domain/money";
import { indianCalendarDate } from "../domain/rates";
import { keys, rows, options, type ExtractedField, type Row } from "./model";
import { absent, month, parseDay, parseMoney, safeText } from "./normalize";
import type { Extraction } from "../parsers/registry";
const title = (k: string) =>
  k
    .replace(/Paise$/, " (₹)")
    .replace(/([A-Z])/g, " $1")
    .toLowerCase();
export { title };
function convert(k: string, text: string, original: boolean) {
  const s = text.trim();
  if (k === "rawStatusCode" && /^[\w-]{1,8}$/.test(s)) return s;
  if (k in options) {
    if (options[k].includes(s)) return s;
    if (!s || absent(s))
      return options[k].includes("unknown") ? "unknown" : null;
    throw Error();
  }
  if (absent(s)) return null;
  if (k.endsWith("Paise")) {
    const n = parseMoney(s);
    if (n === null || n < 0 || n > 1e12) throw Error();
    return n;
  }
  if (k === "reportingMonth") return month(s);
  if (/(At|Date)$/.test(k)) return parseDay(s, original);
  if (["lenderName", "enquiryPurpose"].includes(k) && safeText(s)) return s;
  if (k === "maskedAccountReference" && /^\*{4}\d{1,4}$/.test(s)) return s;
  if (k === "account" && /^[A-Z0-9-]{1,40}$/.test(s)) return s;
  if (
    !/^\d{1,7}$/.test(s) &&
    !(k === "interestRate" && /^\d{1,4}(\.\d{1,8})?$/.test(s))
  )
    throw Error();
  return Number(s);
}
export function review(
  input: Row[],
  original: Extraction | null,
  uid: string,
  stamp: string,
  id: string,
  demo = false,
) {
  const data = rows.parse(input),
    today = indianCalendarDate(stamp);
  const warnings = [...(original?.warnings ?? [])],
    errors: string[] = [],
    fields: ExtractedField[] = [];
  const source = demo
    ? "synthetic-demo"
    : original
      ? "uploaded-report"
      : "manual-entry";
  const changes: string[] = [];
  const normalized = data.map((r) => {
    const before = original?.rows.find(
      (x) => x.id === r.id && x.section === r.section,
    );
    const values: Record<string, string | number | null> = {};
    for (const k of keys[r.section]) {
      const key = r.id + "." + k,
        s = r.values[k] ?? "",
        raw = before?.values[k] ?? null;
      let normalized: string | number | null = null,
        invalid = false;
      try {
        normalized = convert(k, s, raw !== null && raw === s);
      } catch {
        invalid = true;
        errors.push(r.id + " · check " + title(k));
      }
      values[k] = normalized;
      const corrected = !!original && s !== (raw ?? "");
      if (corrected) changes.push(key);
      const status = invalid
        ? "invalid"
        : normalized === null
          ? "missing"
          : normalized === "unknown"
            ? "review"
            : "valid";
      fields.push({
        id: key,
        raw:
          raw === null
            ? null
            : ["lenderName", "enquiryPurpose"].includes(k)
              ? "[redacted]"
              : raw,
        normalized,
        page: original?.pages[key] ?? null,
        section: r.section,
        method: raw === null ? "manual" : "pdf-text",
        source,
        version: original?.parser ?? "manual-1",
        confidence: invalid
          ? "low"
          : raw === null || status === "missing"
            ? "unknown"
            : status === "review"
              ? "low"
              : r.section === "payment"
                ? "medium"
                : "high",
        validation: status,
        corrected,
      });
    }
    return { ...r, values };
  });
  for (const r of original?.rows ?? [])
    if (!data.some((x) => x.id === r.id && x.section === r.section))
      changes.push("removed." + r.id);
  const find = (section: Row["section"]) =>
    normalized.filter((r) => r.section === section);
  const meta = find("report")[0].values;
  const { bureau, reportDate, reportedScore, rangeMin, rangeMax } = meta;
  if (!bureau) errors.push("Select the source bureau");
  if (!reportDate || reportDate > today)
    errors.push("Enter a valid non-future report date");
  if (reportedScore !== null && (rangeMin === null || rangeMax === null))
    errors.push("Enter the reported score range or leave the score unknown");
  const common = { userId: uid, source, verificationStatus: "user-confirmed" };
  const child = () => ({ ...common, id: crypto.randomUUID(), reportId: id });
  const ids = new Map<string, string>();
  const accounts = find("account").map((r) => {
    const a = { ...child(), ...r.values };
    ids.set(r.id, a.id);
    const v = r.values;
    if (v.accountStatus === "active" && v.closedAt)
      errors.push(r.id + " · active account has a closing date");
    if (
      v.overdueAmountPaise !== null &&
      v.outstandingBalancePaise !== null &&
      v.overdueAmountPaise > v.outstandingBalancePaise
    )
      errors.push(r.id + " · arrears exceed reported balance");
    if (!v.accountType) errors.push(r.id + " · select account type");
    if (v.openedAt && v.closedAt && v.closedAt < v.openedAt)
      errors.push(r.id + " · closing before opening");
    if (
      [v.openedAt, v.closedAt, v.lastReportedAt].some(
        (x) => x && reportDate && x > reportDate,
      )
    )
      errors.push(r.id + " · date later than report");
    if (v.creditFacilityType === "revolving" && !v.creditLimitPaise)
      warnings.push(r.id + " · missing usable credit limit");
    if (
      v.creditLimitPaise &&
      v.outstandingBalancePaise !== null &&
      v.outstandingBalancePaise > v.creditLimitPaise
    )
      warnings.push(r.id + " · over limit, verify statement");
    if (v.interestRate === null)
      warnings.push(r.id + " · missing rate limits cost projections");
    if (v.accountStatus === "closed" && v.outstandingBalancePaise)
      errors.push(r.id + " · check closed status and outstanding debt");
    if (v.overdueAmountPaise && v.overdueIncludedPaise === null)
      warnings.push(r.id + " · arrears overlap unknown");
    return a;
  });
  const enquiries = find("enquiry").map(({ values: v }) => {
    if (v.enquiryDate && reportDate && v.enquiryDate > reportDate)
      errors.push("Enquiry after report date");
    return {
      ...child(),
      ...v,
      classificationEvidence:
        v.enquiryType === "unknown" ? "none" : "source-provided",
    };
  });
  const paymentHistory = find("payment").map((r) => {
    const { account, ...v } = r.values;
    if (!ids.has(String(account)) || !v.reportingMonth)
      errors.push(r.id + " · link an account and month");
    if (
      reportDate &&
      ((v.reportingMonth &&
        v.reportingMonth > String(reportDate).slice(0, 7)) ||
        (v.paymentDate && v.paymentDate > reportDate))
    )
      errors.push("Payment history after report");
    if (v.paymentStatus === "paid-on-time" && Number(v.daysPastDue) > 0)
      warnings.push(r.id + " · payment status and days past due conflict");
    if (v.paymentStatus === "unknown")
      warnings.push(r.id + " · payment status unknown");
    return { ...child(), ...v, accountId: ids.get(String(account)) };
  });
  for (const account of find("account")) {
    const months = find("payment")
      .filter((p) => p.values.account === account.id && p.values.reportingMonth)
      .map((p) => String(p.values.reportingMonth))
      .sort();
    if (
      months.some(
        (m, i) =>
          i > 0 &&
          Date.parse(m + "-01") - Date.parse(months[i - 1] + "-01") >
            32 * 86400000,
      )
    )
      warnings.push(account.id + " · gaps in reporting history are unknown");
  }
  const total = (k: string) =>
    addMoney(...find("account").map((r) => Number(r.values[k] ?? 0)));
  const summary = {
    bureau,
    reportDate,
    reportedScore,
    accounts: accounts.length,
    enquiries: enquiries.length,
    history: paymentHistory.length,
    balance: find("account").some(
      (r) => r.values.outstandingBalancePaise !== null,
    )
      ? total("outstandingBalancePaise")
      : null,
    overdue: find("account").some((r) => r.values.overdueAmountPaise !== null)
      ? total("overdueAmountPaise")
      : null,
    missing: fields.filter(
      (f) => f.validation === "missing" || f.validation === "review",
    ).length,
  };
  for (const k of ["accounts", "enquiries"] as const)
    if (meta[k] !== null && meta[k] !== summary[k])
      warnings.push("Reported " + k + " count differs from reviewed rows");
  if (meta.totalPaise !== null && meta.totalPaise !== summary.balance)
    warnings.push("Reported balance differs from known subtotal");
  const seen = new Set<string>();
  for (const { values: v } of find("account")) {
    if (!v.maskedAccountReference) continue;
    const key = v.lenderName + "|" + v.maskedAccountReference;
    if (seen.has(key))
      warnings.push(
        "Similar masked references. Confirm each account separately.",
      );
    seen.add(key);
  }
  const report = creditReport.safeParse({
    ...common,
    id,
    bureau,
    reportDate,
    accounts,
    enquiries,
    paymentHistory,
    scoreRecord: {
      ...child(),
      bureau,
      reportDate,
      reportedScore,
      rangeMin,
      rangeMax,
      availability: reportedScore === null ? "unavailable" : "reported",
    },
    coverage:
      accounts.length &&
      !warnings.some((x) => /differs|Similar/.test(x)) &&
      find("account").every(
        ({ values: v }) =>
          v.outstandingBalancePaise !== null &&
          v.accountStatus !== "unknown" &&
          v.creditFacilityType !== "unknown",
      )
        ? "complete"
        : "partial",
    importedAt: stamp,
    createdAt: stamp,
    updatedAt: stamp,
    schemaVersion: 1,
  });
  if (!report.success)
    for (const e of report.error.issues.slice(0, 10))
      errors.push(
        "Check " + (e.path.join(".") || "linked records and payment months"),
      );
  else warnings.push(...reviewAccounts(report.data.accounts));
  const profile = financialProfile.safeParse({
    ...common,
    source: demo ? source : "manual-entry",
    id: crypto.randomUUID(),
    updatedAt: stamp,
    housingExpensesPaise: null,
    transportationExpensesPaise: null,
    insuranceExpensesPaise: null,
    dependentExpensesPaise: null,
    otherEssentialExpensesPaise: null,
    incomeFrequency: "unknown",
    incomeStability: "unknown",
    financialGoals: [],
    ...Object.fromEntries(keys.profile.map((k) => [k, null])),
    ...find("profile")[0]?.values,
  });
  if (!profile.success) errors.push("Check supplementary finances");
  return {
    summary,
    fields,
    errors: [...new Set(errors)],
    warnings: [...new Set(warnings)],
    changes,
    report: !errors.length && report.success ? report.data : null,
    profile: profile.data,
  };
}
