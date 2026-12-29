import { z } from "zod";
import { sources } from "./domain/credit";
export { formatINR } from "./domain/money";
export const config = {
  name: "FinCreds",
  description: "A smarter path to better credit.",
  locales: ["en-IN"],
  zone: "Asia/Kolkata",
  currency: "INR",
  reportSources: sources,
  features: {
    reports: false,
    demo:
      process.env.NODE_ENV !== "production" &&
      process.env.NEXT_PUBLIC_DEMO === "true",
  },
  maxBytes: 32768,
  timeout: 20000,
} as const;
export const publicEnv = z
  .object({
    url: z
      .url()
      .refine((s) =>
        /^https:\/\/|^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(s),
      ),
    key: z
      .string()
      .min(10)
      .refine((value) => {
        if (value.startsWith("sb_publishable_")) return true;
        try {
          const payload = value
            .split(".")[1]
            .replaceAll("-", "+")
            .replaceAll("_", "/");
          return JSON.parse(atob(payload)).role === "anon";
        } catch {
          return false;
        }
      }),
  })
  .safeParse({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    key:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
export const indiaDate = (date: Date) =>
  new Intl.DateTimeFormat(config.locales[0], {
    timeZone: config.zone,
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
export function indiaMonth(date: Date) {
  const parts = new Intl.DateTimeFormat("en-IN", {
    year: "numeric",
    month: "2-digit",
    timeZone: config.zone,
  }).formatToParts(date);
  return (
    parts.find((p) => p.type === "year")?.value +
    "-" +
    parts.find((p) => p.type === "month")?.value
  );
}
