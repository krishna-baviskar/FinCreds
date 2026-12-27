import { z } from "zod";
import { D, money } from "./money";
export const rate = z
  .number()
  .min(0)
  .max(1000)
  .refine((n) => new D(n).decimalPlaces() <= 8);
export const loanSchema = z.strictObject({
  principalPaise: money,
  nominalAnnualPercent: rate,
  months: z.int().min(1).max(1200),
});
export type Loan = z.input<typeof loanSchema>;
export const monthlyRate = (annual: number) =>
  new D(rate.parse(annual)).div(1200);
export const date = z.iso.date().refine((day) => day >= "1900-01-01");
export function anchoredMonth(first: string, index: number) {
  const d = new Date(first + "T00:00:00Z");
  const year = d.getUTCFullYear(),
    month = d.getUTCMonth();
  const end = (offset: number) =>
    new Date(Date.UTC(year, month + offset + 1, 0)).getUTCDate();
  const day =
    d.getUTCDate() === end(0)
      ? end(index)
      : Math.min(d.getUTCDate(), end(index));
  const result = new Date(Date.UTC(year, month + index, day))
    .toISOString()
    .slice(0, 10);
  return date.parse(result);
}

/** ISO business date for an instant, independent of the host time zone. */
export function indianCalendarDate(instant: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(instant));
  return ["year", "month", "day"]
    .map((type) => parts.find((p) => p.type === type)?.value)
    .join("-");
}
