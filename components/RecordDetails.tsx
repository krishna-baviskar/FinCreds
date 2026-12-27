"use client";
import { CoachLink } from "./CoachLink";
import { RecoveryPlan } from "./RecoveryPlan";
import { useState } from "react";
import type { CreditReport, FinancialProfile } from "@/lib/domain/credit";
import { formatINR, rupeesToPaise } from "@/lib/domain/money";
import { inspectReport } from "@/lib/documents/analysis";
import { keys } from "@/lib/documents/model";
import { parseMoney } from "@/lib/documents/normalize";
import { title } from "@/lib/documents/review";
import { compareReports } from "@/lib/engines/report-comparison";
export type RecordView = { report: CreditReport; profile: FinancialProfile };
export const money = (n: number | null | undefined) =>
  n == null ? "Unknown" : formatINR(n);
export async function request(body: unknown) {
  const response = await fetch("/api/credit/reports", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!response.ok) throw Error("Request unavailable");
  return (await response.json()).data;
}
export function RecordDetails({
  current,
  older,
  demo,
  refresh,
}: {
  current: RecordView;
  older?: CreditReport;
  demo: boolean;
  refresh: () => Promise<void>;
}) {
  const { report: r, profile } = current;
  const [budget, change] = useState(demo ? "5000" : "0"),
    [allowed, allow] = useState(demo),
    [message, status] = useState("");
  const terms = allowed
    ? Object.fromEntries(
        r.accounts.map((a) => [
          a.id,
          { prepayment: "allowed" as const, monthlyFeePaise: 0 },
        ]),
      )
    : {};
  function calculate() {
    try {
      return inspectReport(r, profile, rupeesToPaise(budget || "0"), terms);
    } catch {
      return null;
    }
  }
  const analysis = calculate();
  function diff() {
    try {
      return older ? compareReports(older, r) : null;
    } catch {
      return null;
    }
  }
  const comparison = diff();
  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-teal-50 p-4">
        <h3 className="font-semibold text-lg">
          {r.bureau} · {r.reportDate}
        </h3>
        <p>
          Reported score {r.scoreRecord?.reportedScore ?? "unavailable"} ·{" "}
          {r.accounts.length} accounts · {r.source} · {r.verificationStatus} ·{" "}
          {r.coverage} coverage
        </p>
        <p>
          Imported {r.importedAt?.slice(0, 10) ?? "unknown"} ·{" "}
          {analysis?.health.completeness}
        </p>
      </div>
      {r.accounts.map((a) => (
        <details key={a.id}>
          <summary>
            {a.lenderName ?? a.accountType} {a.maskedAccountReference} ·{" "}
            {money(a.outstandingBalancePaise)}
          </summary>
          <div className="grid gap-1 sm:grid-cols-3">
            {keys.account.map((k) => {
              const v = a[k as keyof typeof a];
              return (
                <p key={k}>
                  {title(k)} ·{" "}
                  {k.endsWith("Paise")
                    ? money(v as number | null)
                    : (v ?? "Unknown")}
                </p>
              );
            })}
          </div>
          {r.paymentHistory
            .filter((x) => x.accountId === a.id)
            .map((p) => (
              <p key={p.id}>
                {p.reportingMonth} · {p.rawStatusCode} · {p.paymentStatus} ·
                days past due {p.daysPastDue ?? "unknown"}
              </p>
            ))}
        </details>
      ))}
      <p>Enquiries · {r.enquiries.length}</p>
      {r.enquiries.map((e) => (
        <p key={e.id}>
          {e.enquiryDate} · {e.lenderName} · {e.enquiryPurpose} ·{" "}
          {e.enquiryType} · {money(e.requestedAmountPaise)}
        </p>
      ))}
      {older && (
        <section className="rounded-xl border p-3">
          <h3>Compared with {older.reportDate}</h3>
          {comparison ? (
            <>
              <p>{comparison.notice}</p>
              <p>
                Score change {comparison.score ?? "unavailable"} · utilisation
                change {comparison.utilization ?? "unknown"} percentage points
              </p>
              {comparison.pairs.map((a) => (
                <p key={a.from}>
                  {a.lender} {a.reference} · {a.status.join(" → ")} · balance
                  change {money(a.balance)} · limit change {money(a.limit)} ·
                  overdue change {money(a.overdue)} · use change{" "}
                  {a.use ?? "unknown"} pp · new periods{" "}
                  {a.newMonths.join(", ") || "none"}
                </p>
              ))}
              <p>
                New or unmatched{" "}
                {comparison.newlyReported
                  .map((a) => a.maskedAccountReference ?? a.accountType)
                  .join(", ") || "none"}{" "}
                · absent or unmatched{" "}
                {comparison.missing
                  .map((a) => a.maskedAccountReference ?? a.accountType)
                  .join(", ") || "none"}{" "}
                · new enquiries {comparison.enquiries.length} · unmatched
                payment months {comparison.newHistory.length}
              </p>
              {comparison.warnings.map((w, i) => (
                <p key={i}>{w}</p>
              ))}
            </>
          ) : (
            <p>Choose an earlier report from the same bureau.</p>
          )}
        </section>
      )}
      <h3 className="text-lg font-semibold">Financial findings</h3>
      {analysis ? (
        <>
          <p>
            Revolving use {analysis.snapshot.usage.combined ?? "unknown"}% ·
            monthly capacity{" "}
            {r.coverage === "complete"
              ? money(analysis.snapshot.cash.capacityPaise)
              : "requires complete coverage"}
          </p>
          {analysis.decision.diagnosis.findings.slice(0, 8).map((f) => (
            <details key={f.id}>
              <summary>
                {f.priority} · {f.title}
              </summary>
              {f.priorityReason} {f.recommendedActions.join(" ")}{" "}
              {f.evidence.map((e, i) => (
                <p key={i}>
                  {e.field} · {String(e.value ?? "unknown")} {e.unit}
                </p>
              ))}
            </details>
          ))}
          <p>
            Missing information · {analysis.health.missing.join(", ") || "none"}
          </p>
          <details>
            <summary>Stress scenarios</summary>
            {analysis.snapshot.stress.map((s, i) => (
              <p key={i}>
                {s.scenario.name} · {money(s.cashFlowPaise)}
              </p>
            ))}
          </details>
        </>
      ) : (
        <p>Review amounts and dates before calculating.</p>
      )}
      {!demo && (
        <details>
          <summary>Complete monthly finances</summary>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              try {
                const changes = Object.fromEntries(
                  keys.profile
                    .filter((k) => f.get(k))
                    .map((k) => [
                      k.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase()),
                      parseMoney(String(f.get(k))),
                    ]),
                );
                if (!Object.keys(changes).length) throw Error();
                await request({ action: "profile", confirmed: true, changes });
                await refresh();
                status("Monthly profile updated.");
              } catch {
                status("Check amounts or profile permissions.");
              }
            }}
          >
            <p>
              Optional amounts in rupees update your shared manual profile.
              Blank fields keep current values.
            </p>
            {keys.profile.map((k) => (
              <label key={k}>
                {title(k)}
                <input
                  name={k}
                  placeholder={money(
                    profile[k as keyof FinancialProfile] as number | null,
                  )}
                  inputMode="decimal"
                />
              </label>
            ))}
            <button>Update my monthly profile</button>
            <p>{message}</p>
          </form>
        </details>
      )}
      <label>
        Extra monthly budget ₹
        <input
          type="number"
          min="0"
          step="0.01"
          value={budget}
          onChange={(e) => change(e.target.value)}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={allowed}
          onChange={(e) => allow(e.target.checked)}
        />{" "}
        {demo ? "Demo assumption" : "I confirm"} · all accounts allow extra
        payments and have zero monthly fees.
      </label>
      {!analysis?.projection ? (
        <p>
          Repayment and simulation need confirmed fees, known rates, complete
          account coverage and sufficient income after expenses and mandatory
          payments. Use the dashboard for individual terms.
        </p>
      ) : (
        <>
          <h4 className="font-semibold">Repayment strategies</h4>
          <CoachLink
            label="Ask about strategies"
            topic={{ message: "Compare repayment strategies" }}
          />
          {analysis.decision.plans.map((p) => (
            <p key={p.strategy}>
              {p.strategy} · {p.status} · extra {money(p.additionalPaise)} ·
              remaining {money(p.remainingPaise)}
            </p>
          ))}
          <p>
            Simulated six-month debt · {analysis.projection.status} ·{" "}
            {money(analysis.projection.summary?.debt)}
          </p>
        </>
      )}
      <p>
        Report ID · <span className="break-all">{r.id}</span>
      </p>
      <RecoveryPlan
        older={older}
        key={r.id}
        report={r}
        profile={profile}
        demo={demo}
        budget={budget}
        allowed={allowed}
      />
    </div>
  );
}
