import { expect, test } from "vitest";
import { blank, profileSchema, cash, days, limit } from "../../lib/engagement";
test("unknown inputs, deficits and payment ceilings", () => {
  const p = {
    ...blank(),
    income: "37100",
    essential: "25000",
    other: "5000",
    required: "100",
  };
  expect(cash(p)).toBeNull();
  expect(cash({ ...p, reserve: "5000" })).toBe(200000);
  expect(limit(200000, "500.25")).toBe(50025);
  expect(limit(-50, "200")).toBe(0);
  expect(limit(null, "0")).toBeNull();
});
test("storage rejects owner injection and invalid dates", () => {
  expect(
    profileSchema.safeParse({ ...blank(), owner_id: "another" }).success,
  ).toBe(false);
  expect(
    profileSchema.safeParse({ ...blank(), date: "2026-02-31" }).success,
  ).toBe(false);
  expect(days("2026-12-28", "2027-01-04")).toBe(7);
});

test("tracker cannot store a verification claim", () => {
  const payment = { report: "r", id: "a", amount: 50000, day: "2026-12-28" };
  expect(profileSchema.parse({ ...blank(), payment }).payment).toEqual(payment);
  expect(
    profileSchema.safeParse({
      ...blank(),
      payment: { ...payment, verified: true },
    }).success,
  ).toBe(false);
});

test("optional Finny memory fields validate and stay backward compatible", () => {
  const legacy = {
    start: "",
    goals: [0],
    target: "750",
    score: "652",
    bureau: "CIBIL" as const,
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
  expect(profileSchema.safeParse(legacy).success).toBe(true);
  const extended = profileSchema.parse({
    ...blank(),
    preferredName: "Krishna",
    scoreUnknown: false,
    companion: {
      textOnly: true,
      reduceAnimations: true,
      accessory: "scarf-lavender",
      backdrop: "aurora",
      completedTours: ["my-credit"],
    },
  });
  expect(extended.preferredName).toBe("Krishna");
  expect(extended.companion?.textOnly).toBe(true);
  expect(
    profileSchema.safeParse({
      ...blank(),
      companion: { extra: true },
    }).success,
  ).toBe(false);
  expect(
    profileSchema.safeParse({
      ...blank(),
      preferredName: "x".repeat(41),
    }).success,
  ).toBe(false);
});
