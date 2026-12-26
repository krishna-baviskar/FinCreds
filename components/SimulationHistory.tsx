import { useState } from "react";
import { simulate } from "@/lib/engines/simulation";
import { indiaDate } from "@/lib/config";
import type { Simulation } from "@/lib/validation/simulation";
export type Entry = {
  fc_insights?: { kind: string; content: string }[];
  id: string;
  updated_at: string;
  snapshot: Simulation;
};
export function SimulationHistory({
  rows,
  active,
  load,
  discard,
  data,
}: {
  rows: Entry[];
  active?: string;
  load: (id: string) => void;
  discard: (id: string) => void;
  data: Simulation;
}) {
  const [compare, set] = useState("");
  const selected = rows.find((r) => r.id === compare);
  const chart = simulate(data);
  const saved = selected && simulate(selected.snapshot);
  return (
    <details className="mb-6 rounded-xl border bg-white p-4">
      <summary className="cursor-pointer font-semibold text-teal-900">
        Saved simulations ({rows.length})
      </summary>
      {!rows.length && (
        <p className="pt-3">Save a scenario to revisit or compare it here.</p>
      )}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((r) => {
          const t = simulate(r.snapshot);
          return (
            <article
              key={r.id}
              className="rounded-xl border p-4 space-y-2 break-words"
            >
              <small>
                {indiaDate(new Date(r.updated_at))}{" "}
                {r.id === active && " · Current"}
              </small>
              <h3>{r.snapshot.scenarios[0]?.action || "Empty exercise"}</h3>
              <p>
                {t[0].label} – {t[23].label} · {r.snapshot.scenarios.length}{" "}
                actions
              </p>
              <p>
                {r.snapshot.baseScore} → {t[23].score} hypothetical points
              </p>
              <details>
                <summary>Schedule</summary>
                {r.snapshot.scenarios.map((s) => (
                  <p key={s.id}>
                    {s.month} · {s.action} · {s.timeframe} mo · {s.frequency}
                  </p>
                ))}
              </details>
              <div className="flex gap-4 text-teal-800">
                <button onClick={() => load(r.id)}>Load</button>
                <button onClick={() => set(r.id)}>Compare</button>
                <button onClick={() => discard(r.id)}>Delete</button>
              </div>
            </article>
          );
        })}
      </div>
      {saved && (
        <div className="mt-4">
          <button onClick={() => set("")}>Close comparison</button>
          <table className="w-full text-sm">
            <caption>Relative month comparison</caption>
            <thead>
              <tr>
                <th>Month</th>
                <th>Saved</th>
                <th>Working</th>
                <th>Change</th>
              </tr>
            </thead>
            <tbody>
              {saved.map((p, i) => (
                <tr key={i} className="text-center odd:bg-teal-50">
                  <td>{i + 1}</td>
                  <td>{p.score}</td>
                  <td>{chart[i].score}</td>
                  <td>{chart[i].score - p.score}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </details>
  );
}
