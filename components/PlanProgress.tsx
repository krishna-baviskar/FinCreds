"use client";
import { CoachLink } from "./CoachLink";
import { useState } from "react";
import { weekly } from "@/lib/engines/reviews/weekly-review";
import { monthly } from "@/lib/engines/reviews/monthly-review";
import { impact } from "@/lib/engines/progress/impact-measurement";
import type { Book } from "@/lib/engines/planning/state-machine";
import { verify } from "@/lib/engines/progress/verification-engine";
import { cash, pct, type Send } from "./PlanningBoard";
function Bars({
  title,
  rows,
  unit = cash,
}: {
  title: string;
  rows: [string, number | null][];
  unit?: (v: number | null) => string;
}) {
  const max = Math.max(1, ...rows.map((x) => Math.abs(x[1] ?? 0)));
  return (
    <figure className="min-w-0 rounded-xl bg-slate-50 p-3">
      <figcaption className="font-semibold">{title}</figcaption>
      {rows.map(([label, n], i) => (
        <div key={i}>
          <div>
            {label} · {unit(n)}
          </div>
          {n !== null && (
            <div aria-hidden className="h-2 rounded-full bg-slate-200">
              <div
                style={{ width: (Math.abs(n) / max) * 100 + "%" }}
                className={
                  "h-full rounded-full " +
                  (n < 0 ? "bg-amber-700" : "bg-teal-700")
                }
              />
            </div>
          )}
        </div>
      ))}
    </figure>
  );
}
export function Progress({
  b,
  day,
  send,
}: {
  b: Book;
  day: string;
  send: Send;
}) {
  const [days, range] = useState(7),
    [until, end] = useState(day),
    [type, filter] = useState(""),
    [page, move] = useState(0);
  const p = b.plan,
    to = until >= p.start ? until : day,
    r = (days === 7 ? weekly : monthly)(b, to),
    { from } = r,
    m = r.latest,
    delta = impact(p.baseline, m, r.forecast, r.observedDebt !== null);
  const entries = r.journal.filter((x) => !type || x.type === type).reverse();
  return (
    <section className="space-y-4">
      <h4 className="text-lg font-semibold">Goal progress and milestones</h4>
      {r.goals.map((g) => {
        const unit =
          g.unit === "percent"
            ? pct
            : g.unit === "months"
              ? (n: number | null) => (n === null ? "Unknown" : n + " months")
              : cash;
        return (
          <article key={g.id} className="rounded-xl border p-3">
            <b>
              {g.type === "interest" ? "Estimated monthly interest" : g.type} ·{" "}
              {g.status} · target {unit(g.target)} by {g.deadline}
            </b>
            <p>
              Baseline {unit(g.baseline)} · current {unit(g.current)} · progress{" "}
              {pct(g.progress.raw)}
            </p>
            {g.progress.display !== null && (
              <progress
                className="w-full accent-teal-800"
                aria-label={g.type + " goal progress"}
                value={g.progress.display}
                max={100}
              />
            )}
            <p>
              Milestone · {b.milestones[g.id]} · {r.points.at(-1)?.source} ·{" "}
              {g.method}
            </p>
            <CoachLink
              label="Explain goal progress"
              topic={{ message: "Explain goal progress", goal: g.id }}
            />
            {g.estimate ? (
              <p>
                Solver · {g.estimate.status} · monthly contribution{" "}
                {cash(g.estimate.required)} · available{" "}
                {cash(g.type === "reserve" ? 0 : p.budget)} · gap{" "}
                {cash(g.estimate.shortfall)} · alternative date{" "}
                {g.estimate.alternative ?? "unavailable"}
              </p>
            ) : (
              <p>Observation only. No separate funding estimate.</p>
            )}
            {p.status === "active" && (
              <button
                onClick={() =>
                  send({
                    kind: "goal",
                    goal: g.id,
                    paused: !b.paused.includes(g.id),
                  })
                }
              >
                {b.paused.includes(g.id) ? "Resume goal" : "Pause goal"}
              </button>
            )}
            <Bars
              title="Progress by observation"
              rows={g.trail.map((x) => [x.day + " " + x.source, x.raw])}
              unit={pct}
            />
          </article>
        );
      })}
      <h4 className="text-lg font-semibold">Financial review</h4>
      <div className="flex flex-wrap gap-2">
        {[7, 30].map((n) => (
          <button
            key={n}
            aria-pressed={days === n}
            className="aria-pressed:bg-teal-100"
            onClick={() => {
              range(n);
              move(0);
            }}
          >
            {n === 7 ? "Weekly review" : "Monthly review"}
          </button>
        ))}
      </div>
      <label>
        Review through
        <input
          type="date"
          min={p.start}
          max={day}
          value={to}
          onChange={(e) => {
            end(e.target.value);
            move(0);
          }}
        />
      </label>
      <p>
        {from} through {to} · {r.completed.length} completed · {r.remaining}{" "}
        remaining · {r.overdue.length} past due · {r.upcoming.length} upcoming
      </p>
      <p>
        Mandatory actions completed{" "}
        {r.mandatory.filter((x) => x === "completed").length} of{" "}
        {r.mandatory.length}. {r.next}
      </p>
      <p>
        Opening debt {cash(r.opening.debt)} · latest {cash(m.debt)} · change{" "}
        {cash(r.observedDebt)} · use change{" "}
        {r.observedUse === null ? "unknown" : r.observedUse.toFixed(2) + " pp"}
      </p>
      <p>
        Overdue {cash(m.overdue)} · capacity {cash(m.capacity)} · simulated debt{" "}
        {cash(r.forecast?.debt)} · simulated use {pct(r.forecast?.use)} ·
        simulated cash {cash(r.forecast?.cash)}
      </p>
      <p>
        Debt reduction from baseline · simulated {cash(delta.expectedReduction)}{" "}
        · observed {cash(delta.observedReduction)}. Window opening debt{" "}
        {cash(r.opening.debt)} · latest {cash(m.debt)} · utilization change{" "}
        {r.observedUse == null ? "unknown" : r.observedUse.toFixed(2) + " pp"}.
        Board counts reflect current action states. Recorded amounts are
        self-reported. A balance change does not prove a specific payment. No
        authorized source verification.
      </p>
      <div className="grid min-w-0 gap-2 md:grid-cols-2">
        <Bars
          title="Repayments in review window"
          rows={[
            ["Planned", r.planned],
            ["User-reported net of corrections", r.reported],
          ]}
        />
        <Bars
          title="Observed debt"
          rows={r.points.map((x) => [x.day + " " + x.source, x.metrics.debt])}
        />
        <Bars
          title="Observed revolving use"
          unit={pct}
          rows={r.points.map((x) => [
            x.day + " " + x.source,
            x.metrics.utilization,
          ])}
        />
        <Bars
          title="Monthly cash flow · bar length shows magnitude"
          rows={r.points.map((x) => [x.day + " " + x.source, x.metrics.cash])}
        />
      </div>
      {r.changes.map((x, i) => (
        <p key={i}>
          {x.level} · {x.reason}
        </p>
      ))}
      <details>
        <summary>Accounts and evidence</summary>
        {p.baseline.accounts.map((a) => {
          const proof = verify(b, a.id);
          return (
            <p key={a.id}>
              {a.type} {a.reference} · starting {cash(a.balance)} · later{" "}
              {cash(proof.balance)} · {proof.status} ·{" "}
              {proof.day ?? "no update"} · {proof.reference}
            </p>
          );
        })}
      </details>
      <h4>Reported score history · {m.bureau}</h4>
      {!r.scores.length && <p>No reported score.</p>}
      {r.scores.map((s) => (
        <p key={s.id}>
          {s.reportDate} · {s.reportedScore ?? "unavailable"} · range{" "}
          {s.rangeMin ?? "?"}–{s.rangeMax ?? "?"} · {s.source} ·{" "}
          {s.verificationStatus} · prior {s.previous ?? "unavailable"} ·
          difference {s.difference ?? "unavailable"} ·{" "}
          {Math.floor((Date.parse(to) - Date.parse(s.reportDate)) / 86400000)}{" "}
          days old · {s.reportId}
        </p>
      ))}
      <Bars
        title="Reported values only"
        rows={r.scores.map((x) => [
          x.reportDate + " " + x.bureau,
          x.reportedScore,
        ])}
        unit={(n) => String(n ?? "Unknown")}
      />
      <details>
        <summary>Financial journal · {entries.length} entries</summary>
        <label>
          Filter activity
          <select
            value={type}
            onChange={(e) => {
              filter(e.target.value);
              move(0);
            }}
          >
            <option value="">All activity</option>
            {[...new Set(r.journal.map((x) => x.type))].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        {entries.slice(page * 20, page * 20 + 20).map((e) => (
          <p key={e.id}>
            {e.date} · {e.type} · {e.source} · {e.verification}{" "}
            {e.amount != null && cash(e.amount)} {e.classification} {e.note}
          </p>
        ))}
        {page > 0 && <button onClick={() => move(page - 1)}>Newer</button>}
        {entries.length > (page + 1) * 20 && (
          <button onClick={() => move(page + 1)}>Older</button>
        )}
      </details>
    </section>
  );
}
