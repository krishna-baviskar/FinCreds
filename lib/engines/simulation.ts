import { addMonths, format, parseISO } from "date-fns";
import Decimal from "decimal.js";
import { simulation, offset, type Simulation } from "../validation/simulation";
export function simulate(input: Simulation) {
  const { start, baseScore, scenarios } = simulation.parse(input);
  const scheduled = scenarios.map((s) => ({
    ...s,
    at: offset(start, s.month),
  }));
  return Array.from({ length: 24 }, (_, index) => {
    let points = new Decimal(baseScore);
    const events: string[] = [];
    for (const s of scheduled) {
      const elapsed = index - s.at;
      if (elapsed < 0) continue;
      if (elapsed === 0 || (s.frequency === "monthly" && elapsed < s.timeframe))
        events.push(s.action);
      // Impact is the total for the whole schedule. Round only the displayed sum.
      const periods = Math.min(elapsed + 1, s.timeframe);
      points = points.plus(new Decimal(s.impact).mul(periods).div(s.timeframe));
    }
    return {
      label: format(addMonths(parseISO(start), index), "MMM yyyy"),
      score: Decimal.clamp(points, 300, 850).round().toNumber(),
      events,
    };
  });
}
