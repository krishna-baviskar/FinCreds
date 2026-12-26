import { useState } from "react";
import {
  category,
  simulation,
  type Simulation,
  type Scenario,
} from "@/lib/validation/simulation";
import { Button } from "./ui/button";
export function ScenarioEditor({
  data,
  original,
  commit,
}: {
  data: Simulation;
  original?: Scenario;
  commit: (data: Simulation) => void;
}) {
  const [error, setError] = useState("");
  return (
    <details className="rounded-xl border bg-white p-4">
      <summary className="cursor-pointer font-semibold text-teal-900">
        {original ? "Edit scenario" : "Create custom scenario"}
      </summary>
      <form
        className="mt-4 grid gap-3 sm:grid-cols-2 [&_label]:grid [&_input]:min-w-0 [&_input]:border [&_input]:rounded [&_input]:p-2 [&_select]:border [&_select]:p-2"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const fields = Object.fromEntries(new FormData(form));
          const row = {
            ...fields,
            id: original?.id || crypto.randomUUID(),
            impact: Number(fields.impact),
            timeframe: Number(fields.timeframe),
          };
          const result = simulation.safeParse({
            ...data,
            scenarios: original
              ? data.scenarios.map((s) => (s.id === original.id ? row : s))
              : [...data.scenarios, row],
          });
          if (!result.success) {
            setError(
              "Check the 24-month window, duplicate actions, and all required fields.",
            );
            return;
          }
          commit(result.data);
          setError("");
          if (!original) form.reset();
          form.closest("details")?.removeAttribute("open");
        }}
      >
        <label>
          Action name
          <input
            name="action"
            required
            maxLength={100}
            defaultValue={original?.action}
          />
        </label>
        <label>
          Category
          <select name="type" defaultValue={original?.type}>
            {category.options.map((c) => (
              <option key={c} value={c}>
                {c.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </label>
        <label>
          Scheduled month
          <input
            type="month"
            required
            name="month"
            defaultValue={original?.month || data.start}
          />
        </label>
        <label>
          Duration in months
          <input
            required
            type="number"
            min="1"
            max="24"
            name="timeframe"
            defaultValue={original?.timeframe || 1}
          />
        </label>
        <label>
          Hypothetical total points
          <input
            name="impact"
            required
            min="-150"
            max="150"
            type="number"
            defaultValue={original?.impact}
          />
        </label>
        <label>
          Execution
          <select name="frequency" defaultValue={original?.frequency}>
            <option value="once">Once</option>
            <option value="monthly">Monthly</option>
          </select>
        </label>
        <label className="sm:col-span-2">
          Description
          <input
            name="description"
            required
            maxLength={500}
            defaultValue={original?.description}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <Button>{original ? "Apply changes" : "Add custom action"}</Button>
      </form>
    </details>
  );
}
