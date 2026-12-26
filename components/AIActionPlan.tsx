import { useState } from "react";
import { simulate } from "@/lib/engines/simulation";
import { score, type Simulation } from "@/lib/validation/simulation";
import { factors } from "./ScoreFactorsBreakdown";
export function AIActionPlan({ data }: { data: Simulation }) {
  const [target, set] = useState(String(Math.min(850, data.baseScore + 50)));
  const valid = score.safeParse(Number(target));
  const timeline = simulate(data);
  const reached = timeline.find((p) => p.score >= Number(target));
  return (
    <div className="space-y-4">
      <h2>Action plan</h2>
      <label>
        Practice target{" "}
        <input
          className="rounded border px-2"
          type="number"
          min="300"
          max="850"
          value={target}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <p role="status">
        {!valid.success
          ? "Choose a whole number from 300 to 850."
          : data.baseScore >= valid.data
            ? "Already met at the start."
            : reached
              ? "First reached in " + reached.label
              : "Outside this timeline. Final gap: " +
                (valid.data - timeline[23].score) +
                " points."}
      </p>
      <h3>Step-by-step review</h3>
      {!data.scenarios.length && <p>Add a scenario to build a plan.</p>}
      {[...data.scenarios]
        .sort((a, b) => a.month.localeCompare(b.month) || a.impact - b.impact)
        .map((s, i) => (
          <article className="rounded-xl border p-4" key={s.id}>
            <label>
              <input type="checkbox" /> {i + 1}. {s.action}
            </label>
            <p>
              {s.impact < 0 ? "Priority review" : "Review"} · {s.month} ·{" "}
              {s.frequency} · {s.timeframe} mo · {s.impact} hypothetical points
            </p>
            <p>{factors[s.type][1]}</p>
          </article>
        ))}
    </div>
  );
}
