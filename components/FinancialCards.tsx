"use client";
import { formatINR } from "../lib/domain/money";
import type { ResponseData } from "../lib/ai/coach/orchestrator";
import type { Panel } from "../lib/ai/coach/context";
import { directory } from "../lib/guardian/disputes";
const format = (m: Panel["metrics"][number]) =>
  m.value === null
    ? "Unknown"
    : m.unit === "INR"
      ? formatINR(m.value)
      : m.value.toLocaleString("en-IN", { maximumFractionDigits: 2 }) +
        " " +
        m.unit;
export function FinancialCards({ data }: { data: ResponseData }) {
  return (
    <div className="min-w-0 space-y-3">
      <p className="text-xs font-bold uppercase tracking-wide text-teal-800">
        {data.mode === "ai-assisted"
          ? "AI-assisted emphasis · verified engine figures"
          : data.mode === "fallback"
            ? "Financial engine response · provider fallback"
            : "Financial engine response"}{" "}
        · {data.language}
      </p>
      <p>{data.summary}</p>
      {data.panels.map((p) => (
        <Card key={p.tool} p={p} />
      ))}
      {data.limitations.map((x) => (
        <p key={x} className="text-amber-900">
          {x}
        </p>
      ))}
      <details>
        <summary>Sources and execution</summary>
        <p>
          Report {data.source} · {data.reportDate ?? "date unavailable"} ·{" "}
          {data.usage.tools} tools · {Math.round(data.usage.duration)} ms ·
          provider {data.usage.provider} {data.usage.model} {data.usage.error}
        </p>
        {data.panels.map((p) => (
          <p key={p.tool}>
            {p.tool} · engine {p.engine} · {p.source} · evaluated {p.asOf}
          </p>
        ))}
      </details>
    </div>
  );
}
function Card({ p }: { p: Panel }) {
  const max = Math.max(1, ...p.metrics.map((x) => Math.abs(x.value ?? 0)));
  return (
    <section className="min-w-0 rounded-xl border border-teal-900/20 bg-white p-3">
      <h5 className="mb-2 font-semibold capitalize">{p.title}</h5>
      {p.kind === "comparison" ? (
        <table className="w-full table-fixed text-left">
          <caption>Repayment illustration</caption>
          <thead>
            <tr>
              <th>Measure</th>
              <th>Value</th>
            </tr>
          </thead>
          <tbody>
            {p.metrics.map((m, i) => (
              <tr key={i}>
                <td>{m.label}</td>
                <td>
                  {format(m)} · {m.verification}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div
          className={
            ["cash", "debt", "scenario"].includes(p.kind)
              ? "space-y-2"
              : "grid gap-2 sm:grid-cols-2"
          }
        >
          {p.metrics.map((m, i) => (
            <div className="min-w-0 rounded-lg bg-slate-50 p-2" key={i}>
              <div className="flex flex-wrap justify-between gap-1">
                <span>{m.label}</span>
                <strong>{format(m)}</strong>
              </div>
              {m.value !== null &&
                (p.kind === "progress" || p.kind === "utilization") &&
                m.unit === "%" && (
                  <progress
                    className="w-full accent-teal-800"
                    aria-label={m.label}
                    max={100}
                    value={Math.min(100, Math.max(0, m.value))}
                  />
                )}
              {m.value !== null &&
                ["cash", "debt", "scenario"].includes(p.kind) &&
                m.unit === "INR" && (
                  <div aria-hidden className="h-2 rounded bg-slate-200">
                    <div
                      className={
                        "h-full rounded " +
                        (m.value < 0 ? "bg-orange-800" : "bg-teal-700")
                      }
                      style={{ width: (Math.abs(m.value) * 100) / max + "%" }}
                    />
                  </div>
                )}
              <small>
                {m.verification} · {m.date ?? "date unknown"}
              </small>
            </div>
          ))}
        </div>
      )}
      {p.notes.map((x, i) =>
        p.kind === "draft" && i === 0 ? (
          <label key={i}>
            Editable copy · private, unsent
            <textarea className="min-h-52 w-full border" defaultValue={x} />
          </label>
        ) : (
          <p key={i} className="mt-2">
            {p.kind === "checklist" ? "• " : ""}
            {x}
          </p>
        ),
      )}
      {p.missing.map((x, i) => (
        <p className="mt-2 font-medium text-amber-900" key={i}>
          {x}
        </p>
      ))}
      {p.kind === "draft" && (
        <details>
          <summary>Official directory</summary>
          {directory.map(([label, url]) => (
            <a
              key={label}
              className="block underline"
              href={url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {label}
            </a>
          ))}
        </details>
      )}
    </section>
  );
}
