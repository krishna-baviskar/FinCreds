import { category, type Simulation } from "@/lib/validation/simulation";
import { scenarioTemplates } from "./ScenarioBuilder";
export function ScenarioSelector({
  data,
  commit,
}: {
  data: Simulation;
  commit: (value: Simulation) => void;
}) {
  return (
    <details className="bg-white border p-4 rounded-xl">
      <summary className="font-semibold text-teal-900">
        Browse all actions
      </summary>
      <p className="py-3">
        Toggle a one-time action in the starting month. Use the editor to change
        its schedule.
      </p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {category.options.flatMap((type) =>
          scenarioTemplates[type].map((row) => {
            const match = data.scenarios.find(
              (s) => s.action === row.action && s.month === data.start,
            );
            return (
              <button
                key={row.action}
                aria-pressed={!!match}
                className="text-left border rounded-xl p-4 transition-colors aria-pressed:bg-teal-100"
                onClick={() =>
                  commit({
                    ...data,
                    scenarios: match
                      ? data.scenarios.filter((s) => s.id !== match.id)
                      : [
                          ...data.scenarios,
                          {
                            ...row,
                            id: crypto.randomUUID(),
                            month: data.start,
                            type,
                            frequency: "once",
                          },
                        ],
                  })
                }
              >
                <small>
                  {type.replaceAll("_", " ")} ·{" "}
                  {row.impact < 0 ? "Downside" : "Upside"} assumption
                </small>
                <strong className="block">{row.action}</strong>
                {row.description}
                <span className="block text-teal-900">
                  {row.impact} pts · {row.timeframe} mo
                </span>
              </button>
            );
          }),
        )}
      </div>
    </details>
  );
}
