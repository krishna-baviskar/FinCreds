import "server-only";
import { z } from "zod";
export const appUrl = z
  .url({ protocol: /^https?$/ })
  .safeParse(process.env.NEXT_PUBLIC_APP_URL);
export const aiKey = () =>
  z
    .string()
    .trim()
    .min(10)
    .safeParse(
      process.env.OPENROUTER_API_KEY?.trim() || process.env.GEMINI_API_KEY,
    );
export const quota = z.coerce
  .number()
  .int()
  .min(1)
  .max(30)
  .catch(5)
  .parse(process.env.AI_REQUESTS_PER_MINUTE);
