import { rupeesToPaise } from "../domain/money";
import { date } from "../domain/rates";
export const absent = (s: string) =>
  /^(?:|n\/?a|not reported|unknown|[-—–]+)$/i.test(s.trim());
export function parseMoney(s: string) {
  if (absent(s)) return null;
  const v = s.trim().replace(/^(?:₹|inr|rs\.?)\s*/i, "");
  if (
    !/^-?(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})(?:\.\d{1,2})?$/.test(
      v,
    )
  )
    throw Error("Invalid grouping");
  return rupeesToPaise(v.replaceAll(",", ""));
}
const months = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
export function parseDay(s: string, dmy = false) {
  if (absent(s)) return null;
  const v = s.trim(),
    n = /^(\d\d)([/-])(\d\d)\2(\d{4})$/.exec(v),
    m = /^(\d\d) ([a-z]{3}) (\d{4})$/i.exec(v);
  if (n && !dmy && +n[1] <= 12 && n[1] !== n[3]) throw Error("Ambiguous day");
  return date.parse(
    n
      ? n[4] + "-" + n[3] + "-" + n[1]
      : m
        ? m[3] +
          "-" +
          String(months.indexOf(m[2].toLowerCase()) + 1).padStart(2, "0") +
          "-" +
          m[1]
        : v,
  );
}
export function month(s: string) {
  const v = /^\d{4}-\d\d$/.test(s) ? s + "-01" : "01 " + s;
  return date.parse(parseDay(v)).slice(0, 7);
}
export function safeText(value: string) {
  return (
    /^[\p{L} .&'-]{1,70}$/u.test(value) &&
    !/\b(address|aadhaar|pan|mobile|phone|email)\b/i.test(value)
  );
}
