import { anchoredMonth, indianCalendarDate } from "../../domain/rates";
import { dayPlus } from "./model";
export function schedule(now: string, days: number) {
  const start = indianCalendarDate(now),
    end = dayPlus(start, days - 1);
  let count = 1;
  while (count < 12 && anchoredMonth(start, count) <= end) count++;
  return { start, end, count };
}
