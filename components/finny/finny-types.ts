export type FinnyMood =
  | "wave"
  | "tilt"
  | "idle"
  | "thinking"
  | "jump"
  | "supportive"
  | "point"
  | "celebrate"
  | "notebook";

export type FinnyAccessory =
  | "none"
  | "scarf-lavender"
  | "scarf-mint"
  | "glasses"
  | "hat-cap";

export type FinnyBackdrop = "none" | "aurora" | "paper";

export type FinnySize = "sm" | "md" | "lg" | "hero";

export const FINNY_SIZES: Record<FinnySize, number> = {
  sm: 56,
  md: 96,
  lg: 144,
  hero: 184,
};

export const FINNY_GOAL_REACTIONS: Record<number, string> = {
  0: "Building steady credit habits takes time, and we can break it into calm steps.",
  1: "Checking overdue entries first helps you know exactly where you stand.",
  2: "Mapping balances beside your real budget keeps repayment manageable.",
  3: "Reviewing current EMIs early gives you a clearer picture before applying.",
  4: "Checking affordability first helps avoid stretching your monthly cash flow.",
  5: "Starting from scratch is totally fine — we'll cover how reports work first.",
  6: "We'll inspect entries carefully so you can verify anything that looks off.",
  7: "Keeping an eye on upcoming dates and utilization helps preserve stability.",
};

export function greetName(name?: string | null): string {
  const clean = name?.trim();
  return clean ? clean : "";
}
