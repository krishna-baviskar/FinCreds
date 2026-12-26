import { simulate } from "@/lib/engines/simulation";
import type { Simulation } from "@/lib/validation/simulation";
import { ScoreFactorsBreakdown, factors } from "./ScoreFactorsBreakdown";
export function AIAnalysisPanel({ data }: { data: Simulation }) {
  const end = simulate(data)[23].score;
  return (
    <div className="space-y-4">
      <h2>Scenario analysis</h2>
      <p>
        Starting at {data.baseScore}, this exercise ends at {end}. Change over
        24 months: {end - data.baseScore} points.
      </p>
      <h3>Compare actions</h3>
      {data.scenarios.length === 0 && <p>Add an action to see its effect.</p>}
      {data.scenarios.map((s) => {
        const without = simulate({
          ...data,
          scenarios: data.scenarios.filter((x) => x.id !== s.id),
        })[23].score;
        return (
          <details key={s.id} className="border-l-4 border-teal-600 pl-4">
            <summary>
              {s.action} · {end - without} points
            </summary>
            <p>{s.description}</p>
            <p>Without this action the exercise ends at {without}.</p>
          </details>
        );
      })}
      <ScoreFactorsBreakdown rows={data.scenarios} />
      <h3>Recommendations</h3>
      {[...new Set(data.scenarios.map((s) => s.type))].map((t) => (
        <p key={t}>{factors[t][1]}</p>
      ))}
    </div>
  );
}
