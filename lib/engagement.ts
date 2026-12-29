import { z } from "zod";
import { rupeesToPaise } from "./domain/money";
const amount = z.string().regex(/^(\d{1,10}(\.\d{1,2})?)?$/);
const date = z.union([z.literal(""), z.iso.date()]);
export const emptyDebt = {
  kind: "Card",
  balance: "",
  limit: "",
  minimum: "",
  due: "",
  late: "",
};
export const finnyAccessorySchema = z.enum([
  "none",
  "scarf-lavender",
  "scarf-mint",
  "glasses",
  "hat-cap",
]);
export const finnyBackdropSchema = z.enum(["none", "aurora", "paper"]);
export const companionPrefsSchema = z.strictObject({
  minimized: z.boolean().optional(),
  textOnly: z.boolean().optional(),
  reduceAnimations: z.boolean().optional(),
  accessory: finnyAccessorySchema.optional(),
  backdrop: finnyBackdropSchema.optional(),
  completedTours: z.array(z.string().max(48)).max(20).optional(),
  pausedTour: z.string().max(48).optional(),
});
export const profileSchema = z.strictObject({
  payment: z
    .strictObject({
      report: z.string().max(128),
      id: z.string().max(128),
      amount: z.int().positive(),
      day: z.iso.date().optional(),
      balance: z.int().nonnegative().optional(),
    })
    .optional(),
  preferredName: z.string().trim().max(40).optional(),
  scoreUnknown: z.boolean().optional(),
  companion: companionPrefsSchema.optional(),
  start: date,
  goals: z.array(z.int().min(0).max(7)).max(8),
  target: z.string().regex(/^\d{0,4}$/),
  score: z.string().regex(/^\d{0,4}$/),
  bureau: z.enum(["Unknown", "CIBIL", "Experian", "Equifax", "CRIF High Mark"]),
  date,
  debts: z
    .array(
      z.strictObject({
        kind: z.enum(["Card", "Loan", "Other"]),
        balance: amount,
        limit: amount,
        minimum: amount,
        due: date,
        late: amount,
      }),
    )
    .max(20),
  income: amount,
  essential: amount,
  other: amount,
  required: amount,
  reserve: amount,
  cap: amount,
  review: z.string().max(128),
  weekly: date,
  monthly: date,
  muted: z.boolean(),
  checks: z.int().nonnegative(),
});
export type Profile = z.infer<typeof profileSchema>;
export function blank(): Profile {
  return {
    preferredName: "",
    scoreUnknown: false,
    companion: {
      minimized: false,
      textOnly: false,
      reduceAnimations: false,
      accessory: "scarf-lavender",
      backdrop: "none",
      completedTours: [],
    },
    start: "",
    goals: [],
    target: "",
    score: "",
    bureau: "Unknown",
    date: "",
    debts: [],
    income: "",
    essential: "",
    other: "",
    required: "",
    reserve: "",
    cap: "",
    review: "",
    weekly: "",
    monthly: "",
    muted: false,
    checks: 0,
  };
}
export function cash(p: Profile) {
  const fields = [p.income, p.essential, p.other, p.required, p.reserve];
  if (fields.some((x) => !x || !amount.safeParse(x).success)) return null;
  const [income, ...expenses] = fields.map((x) => rupeesToPaise(x));
  const minimum = p.debts.reduce(
    (sum, d) =>
      sum +
      (d.minimum && amount.safeParse(d.minimum).success
        ? rupeesToPaise(d.minimum)
        : 0),
    0,
  );
  if (rupeesToPaise(p.required) < minimum) return null;
  return income - expenses.reduce((a, b) => a + b, 0);
}
export function days(from: string, to: string) {
  return from ? Math.floor((Date.parse(to) - Date.parse(from)) / 86400000) : 0;
}
export function limit(net: number | null | undefined, cap: string) {
  if (net == null || !amount.safeParse(cap).success) return null;
  return Math.max(0, Math.min(net, cap ? rupeesToPaise(cap) : net));
}
