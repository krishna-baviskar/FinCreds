import Decimal from "decimal.js";
import { z } from "zod";
export const D = Decimal.clone({
  precision: 64,
  rounding: Decimal.ROUND_HALF_UP,
});
export const money = z.int().nonnegative();
export const validateMoney = (value: unknown) => money.parse(value);
function decimal(value: string | number | Decimal) {
  if (typeof value === "string" && !/^-?\d{1,18}(\.\d{1,18})?$/.test(value))
    throw new RangeError("Invalid decimal");
  if (
    typeof value === "number" &&
    (!Number.isFinite(value) || Math.abs(value) > Number.MAX_SAFE_INTEGER)
  )
    throw new RangeError("Unsafe number");
  if (
    typeof value !== "number" &&
    typeof value !== "string" &&
    !Decimal.isDecimal(value)
  )
    throw new TypeError("Invalid amount");
  return new D(value);
}
export function roundMoney(value: string | number | Decimal) {
  const rounded = decimal(value).toDecimalPlaces(0, D.ROUND_HALF_UP);
  if (!rounded.isFinite() || rounded.abs().gt(Number.MAX_SAFE_INTEGER))
    throw new RangeError("Money overflow");
  return rounded.isZero() ? 0 : rounded.toNumber();
}
export const addMoney = (...values: number[]) =>
  roundMoney(values.reduce((sum, n) => sum.add(z.int().parse(n)), new D(0)));
export const subtractMoney = (a: number, b: number) =>
  addMoney(a, -z.int().parse(b));
export const multiplyMoney = (amount: number, factor: string | number) =>
  roundMoney(new D(z.int().parse(amount)).mul(decimal(factor)));
export const divideMoney = (amount: number, divisor: string | number) =>
  roundMoney(new D(z.int().parse(amount)).div(decimal(divisor)));
export const rupeesToPaise = (value: string | number) =>
  roundMoney(decimal(value).mul(100));
export const paiseToRupees = (amount: number) =>
  new D(z.int().parse(amount)).div(100).toFixed(2);
export function formatINR(amount: number) {
  const [whole, fraction] = paiseToRupees(amount).split(".");
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" })
    .formatToParts(Number(whole))
    .map((part) => (part.type === "fraction" ? fraction : part.value))
    .join("");
}
export const percent = (num: number, den: number) =>
  den === 0
    ? null
    : new D(num).times(100).div(den).toDecimalPlaces(6).toNumber();
