import { z } from "zod";
import { coach } from "@/lib/ai/mobile-coach";
import { mobileSession, json } from "@/lib/ai/mobile-session";
import { mobileLimit } from "@/lib/security/mobile-limit";
import { body } from "@/lib/security/request-body";
export async function POST(req: Request) {
  const session = await mobileSession(req);
  if (!session) return json({}, 401);
  const blocked = await mobileLimit(session);
  if (blocked) return blocked;
  const data = z
    .strictObject({
      topic: z.enum([
        "setup",
        "overdue",
        "payment",
        "review",
        "utilisation",
        "score",
        "spending",
        "monitor",
      ]),
      goal: z.int().min(0).max(7).optional(),
      check: z.boolean().optional(),
      brief: z.boolean().optional(),
    })
    .safeParse(await body(req).catch(() => null));
  if (!data.success) return json({}, 400);
  const { topic, goal, check, brief } = data.data;
  const result = await coach(
    {
      message: brief
        ? "One generic reminder under 110 characters. No digits, names, amounts or links."
        : "Explain one practical check in under 65 words. No predictions.",
      topic,
      goal:
        goal === undefined
          ? undefined
          : [
              "score",
              "missed payments",
              "debt",
              "home loan",
              "personal loan",
              "history",
              "report error",
              "maintenance",
            ][goal],
      reviewSpending: check,
    },
    true,
  );
  return json({ explanation: result.answer }, result.status);
}
