import { z } from "zod";
// Reject pasted identifiers, amounts and URLs before any provider request.
export const question = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine(
    (t) =>
      !/[\d@₹$€£]|https?:|\b(?:pan|aadhaar|ifsc|otp|password|bank account|my name|address)\b/i.test(
        t,
      ),
  );
export const explanation = z
  .string()
  .trim()
  .min(1)
  .max(3500)
  .refine(
    (t) =>
      !/[\d₹$€£%]|guarantee|will (?:rise|improve|increase|fall)|bureau prediction/i.test(
        t,
      ),
  );
export const conversation = z
  .array(z.strictObject({ question, answer: explanation }))
  .max(4);
export type Turn = z.infer<typeof conversation>[number];
