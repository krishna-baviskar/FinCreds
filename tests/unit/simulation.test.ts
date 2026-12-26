import { expect, it } from "vitest";
import { simulate } from "../../lib/engines/simulation";
import { suggestion, type Scenario } from "../../lib/validation/simulation";
import { indiaMonth, formatINR } from "../../lib/config";
const action: Scenario = {
  id: crypto.randomUUID(),
  action: "Pay",
  description: "Synthetic",
  type: "payment",
  month: "2027-02",
  timeframe: 2,
  impact: 35,
  frequency: "once",
};
const run = (...scenarios: Scenario[]) =>
  simulate({ baseScore: 680, start: "2027-01", scenarios });
it("empty timeline", () =>
  expect(run().every((p) => p.score === 680)).toBe(true));
it("restores schedule and applies exactly 35 over two periods", () => {
  const timeline = run(action);
  expect(run(JSON.parse(JSON.stringify(action)))).toEqual(timeline);
  expect(timeline.slice(0, 4).map((p) => p.score)).toEqual([
    680, 698, 715, 715,
  ]);
  expect(timeline.flatMap((p) => p.events)).toHaveLength(1);
  expect(
    run({ ...action, frequency: "monthly" }).flatMap((p) => p.events),
  ).toHaveLength(2);
});
it.each([0, -1, 1.5, NaN, Infinity, 25])("rejects duration %s", (timeframe) =>
  expect(() => run({ ...action, timeframe })).toThrow(),
);
it("validates numbers, schedules, duplicate actions and AI output", () => {
  for (const impact of [NaN, Infinity, -Infinity, 151])
    expect(() => run({ ...action, impact })).toThrow();
  expect(() => run(action, action)).toThrow();
  expect(() => run(action, { ...action, id: crypto.randomUUID() })).toThrow();
  expect(() => run({ ...action, month: "2027-13" })).toThrow();
  expect(
    suggestion.safeParse({
      impactPoints: 35,
      timeframeMonths: 0,
      explanation: "Example",
    }).success,
  ).toBe(false);
});
it("uses Indian calendar and paise", () => {
  expect(indiaMonth(new Date("2026-12-31T20:00Z"))).toBe("2027-01");
  expect(formatINR(12345678)).toContain("1,23,456.78");
});

it("rejects overlapping executions across different schedules", () => {
  expect(() =>
    run(
      { ...action, frequency: "monthly" },
      { ...action, id: crypto.randomUUID(), month: "2027-03" },
    ),
  ).toThrow();
});
