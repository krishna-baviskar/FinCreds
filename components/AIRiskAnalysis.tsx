import type { Simulation } from "@/lib/validation/simulation";
import { simulate } from "@/lib/engines/simulation";
import { factors } from "./ScoreFactorsBreakdown";
export function AIRiskAnalysis({ data }: { data: Simulation }) {
  const risks = data.scenarios.filter((s) => s.impact < 0);
  const low = simulate(data).reduce((a, b) => (a.score <= b.score ? a : b));
  return (
    <div className="space-y-4">
      <h2>Risk review</h2>
      <p>
        Lowest hypothetical point · {low.score} in {low.label}
      </p>
      <p>
        {risks.length
          ? risks.length + " negative assumptions to inspect"
          : "No negative assumptions selected. Real-world risk is unknown."}
      </p>
      {risks
        .sort((a, b) => a.impact - b.impact)
        .map((s, i) => (
          <details
            key={s.id}
            open={i === 0}
            className="rounded-lg bg-amber-50 p-4"
          >
            <summary>
              {i === 0 ? "Review first" : "Review"} · {s.action}
            </summary>
            <p>
              {s.month} · {s.impact} points over {s.timeframe} months
            </p>
            <p>{s.description}</p>
            <strong>Mitigation</strong>
            <p>{factors[s.type][1]}</p>
          </details>
        ))}
      <h3>Protective measures</h3>
      <p>
        Compare a version without the negative assumptions. Check for
        overlapping commitments before acting on a real payment schedule.
      </p>
    </div>
  );
}
