import { bureaus } from "../domain/credit";
import type { Block } from "./pdf-extractor";
import { blank, type Row } from "../documents/model";
import { safeText } from "../documents/normalize";
import { detect, codes } from "./bureau-detector";
export const parserVersion = "FC1.1";
const labels: Record<string, string> = {
  "Report date": "reportDate",
  Score: "reportedScore",
  "Minimum score": "rangeMin",
  "Maximum score": "rangeMax",
  Accounts: "accounts",
  Enquiries: "enquiries",
  "Total balance": "totalPaise",
  Lender: "lenderName",
  Reference: "maskedAccountReference",
  Type: "accountType",
  Facility: "creditFacilityType",
  Owner: "ownershipType",
  Status: "accountStatus",
  Opened: "openedAt",
  Closed: "closedAt",
  Sanctioned: "sanctionedAmountPaise",
  Limit: "creditLimitPaise",
  Balance: "outstandingBalancePaise",
  Overdue: "overdueAmountPaise",
  "Included arrears": "overdueIncludedPaise",
  "Minimum due": "minimumDuePaise",
  EMI: "emiAmountPaise",
  Rate: "interestRate",
  "Rate type": "interestRateType",
  Tenure: "remainingTenureMonths",
  "Next due": "nextDueDate",
  "Days past due": "daysPastDue",
  Reported: "lastReportedAt",
  "Enquiry date": "enquiryDate",
  Purpose: "enquiryPurpose",
  Requested: "requestedAmountPaise",
  "Enquiry type": "enquiryType",
};
export function layout(blocks: Block[]) {
  const sorted = blocks
    .slice()
    .sort((a, b) => a.page - b.page || b.y - a.y || a.x - b.x);
  const lines: { page: number; y: number; cells: Block[] }[] = [];
  const repeated = new Set<string>();
  for (const b of sorted) {
    if (
      (b.y > 740 || b.y < 40) &&
      sorted.some((c) => c.page !== b.page && c.text === b.text)
    )
      repeated.add(b.text);
    if (b.y > 740 || b.y < 40) continue;
    let line = lines.at(-1);
    if (!line || line.page !== b.page || Math.abs(b.y - line.y) > 2) {
      line = { page: b.page, y: b.y, cells: [] };
      lines.push(line);
    }
    line.cells.push(b);
  }
  return {
    lines: lines.map((l) => ({
      page: l.page,
      parts: l.cells.sort((a, b) => a.x - b.x).map((c) => c.text),
    })),
    repeated: repeated.size,
  };
}
export type Extraction = {
  rows: Row[];
  pages: Record<string, number>;
  warnings: string[];
  detection: ReturnType<typeof detect>;
  parser: string;
};
function normalize(blocks: Block[]): Extraction {
  const { lines } = layout(blocks),
    detection = detect(lines.map((l) => l.parts[0]));
  if (!detection.format) throw Error("Unsupported layout. Use manual entry.");
  const report = blank("report", "R"),
    rows = [report],
    pages: Record<string, number> = {},
    warnings: string[] = [];
  let row = report,
    grid = "",
    n = 0;
  function put(r: Row, k: string, v: string, p: number) {
    if (Object.hasOwn(r.values, k)) {
      warnings.push("Repeated field requires review");
      return;
    }
    if (
      ["lenderName", "enquiryPurpose"].includes(k)
        ? !safeText(v)
        : k === "maskedAccountReference"
          ? !/^\*{4}\d{1,4}$/.test(v)
          : /[@]|[A-Z]{5}\d{4}[A-Z]|\d{8,}/i.test(v) && !k.endsWith("Paise")
    ) {
      warnings.push("Sensitive or unsupported value omitted");
      return;
    }
    r.values[k] = v;
    pages[r.id + "." + k] = p;
  }
  if (detection.bureau) put(report, "bureau", detection.bureau, lines[0].page);
  else
    warnings.push(
      "Unknown bureau. Select the source after checking the document.",
    );
  for (const {
    parts: [key, v],
    page,
  } of lines) {
    if (!v) {
      grid = "";
      if (key === "Report") row = report;
      else if (/^Account [A-Z]( continued)?$/.test(key)) {
        const id = key.split(" ")[1];
        const prior = rows.find((x) => x.id === id);
        if (prior && !key.endsWith(" continued"))
          throw Error("Duplicate section");
        row = prior ?? blank("account", id);
        if (!prior) rows.push(row);
      } else if (/^Payment grid [A-Z]$/.test(key)) grid = key.slice(-1);
      else if (key === "Enquiry") {
        row = blank("enquiry", "E" + ++n);
        rows.push(row);
      }
      continue;
    }
    if (grid) {
      const payment = blank("payment", "P" + ++n);
      put(payment, "account", grid, page);
      put(payment, "reportingMonth", key, page);
      put(payment, "rawStatusCode", v, page);
      if (/^\d{3}$/.test(v)) {
        put(payment, "daysPastDue", String(+v), page);
        put(
          payment,
          "paymentStatus",
          v === "000" ? "paid-on-time" : "paid-late",
          page,
        );
      } else
        warnings.push(
          "Unmapped synthetic payment code. Check the reported month.",
        );
      rows.push(payment);
    } else if (Object.hasOwn(labels, key)) put(row, labels[key], v, page);
  }
  return { rows, pages, warnings, detection, parser: parserVersion };
}
function adapter(bureau: (typeof bureaus)[number] | null, identifier: string) {
  return {
    bureau,
    identifier,
    parserVersion,
    versions: ["FC1"],
    limitations: ["Experimental synthetic layout only"],
    required: ["Report", "Account"],
    optional: ["Enquiry", "Payment grid"],
    detectFormat: detect,
    supportsDocument: (d: ReturnType<typeof detect>) =>
      d.bureau === bureau && d.format === "FC1",
    extractReportMetadata: (x: Extraction) => x.rows[0],
    extractScoreRecord: (x: Extraction) =>
      x.rows[0].values.reportedScore ?? null,
    extractAccounts: (x: Extraction) =>
      x.rows.filter((r) => r.section === "account"),
    extractPaymentHistory: (x: Extraction) =>
      x.rows.filter((r) => r.section === "payment"),
    extractEnquiries: (x: Extraction) =>
      x.rows.filter((r) => r.section === "enquiry"),
    extractWarnings: (x: Extraction) => x.warnings,
    normalizeResult: normalize,
  };
}
export type BureauParser = ReturnType<typeof adapter>;
export const registry = [
  ...bureaus.map((b, i) => adapter(b, codes[i])),
  adapter(null, "GN"),
];
export function parseBlocks(blocks: Block[]) {
  const identity = detect(layout(blocks).lines.map((l) => l.parts[0]));
  const parser = registry.find((p) => p.supportsDocument(identity));
  if (!parser) throw Error("Unsupported format. Use manual entry.");
  return parser.normalizeResult(blocks);
}
