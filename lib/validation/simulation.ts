import { z } from "zod";
import { differenceInCalendarMonths, parseISO } from "date-fns";
export const month = z.string().regex(/^20\d\d-(0[1-9]|1[012])$/);
export const score = z.int().min(300).max(850);
export const impact = z.int().min(-150).max(150);
export const duration = z.int().min(1).max(24);
export const category = z.enum([
  "payment",
  "credit_card",
  "loan",
  "inquiry",
  "account_age",
  "credit_limit",
]);
export const scenario = z.strictObject({
  id: z.uuid(),
  action: z.string().trim().min(1).max(100),
  description: z.string().trim().min(1).max(500),
  type: category,
  month,
  impact,
  timeframe: duration,
  frequency: z.enum(["once", "monthly"]),
});
export const offset = (start: string, target: string) =>
  differenceInCalendarMonths(parseISO(target), parseISO(start));
export const simulation = z
  .strictObject({
    start: month,
    baseScore: score,
    scenarios: z.array(scenario).max(32),
  })
  .refine(({ scenarios, start }) => {
    const ids = new Set<string>(),
      actions = new Set<string>();
    for (const s of scenarios) {
      const name = s.action.toLowerCase().replace(/\s+/g, " ");
      const at = offset(start, s.month);
      if (ids.has(s.id) || at < 0 || at + s.timeframe > 24) return false;
      ids.add(s.id);
      const count = s.frequency === "monthly" ? s.timeframe : 1;
      for (let i = 0; i < count; i++) {
        const key = at + i + ":" + name;
        if (actions.has(key)) return false;
        actions.add(key);
      }
    }
    return true;
  });
export type Scenario = z.infer<typeof scenario>;
export type Simulation = z.infer<typeof simulation>;
export const suggestion = z.strictObject({
  impactPoints: impact,
  timeframeMonths: duration,
  explanation: z.string().trim().min(1).max(500),
});
