import { admin, publish } from "../../../../lib/push";
import { generate } from "../../../../lib/ai/gemini";
import { explanation } from "../../../../lib/validation/education";
export const maxDuration = 60;
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== "Bearer " + secret)
    return new Response(null, { status: 401 });
  try {
    const db = admin(),
      date = new Date().toISOString().slice(0, 10);
    let cursor = "",
      tip = "";
    for (;;) {
      const { data } = await db
        .from("advice_settings")
        .select("user_id")
        .eq("weekly", true)
        .gt("user_id", cursor || "00000000-0000-0000-0000-000000000000")
        .order("user_id")
        .limit(25)
        .throwOnError();
      if (!data.length) break;
      if (!tip) {
        tip = explanation.parse(
          (
            await generate(
              {
                topic: [
                  "statement review",
                  "payment calendars",
                  "credit report accuracy",
                  "budgeting",
                ][Math.floor(Date.now() / 604800000) % 4],
              },
              "Write a brief general credit education tip for Indian readers in plain English. No numbers, links, guarantees, predictions, product names or personalized claims. Two short sentences.",
              AbortSignal.timeout(15000),
              512,
            )
          ).text,
        );
        if (/https?:|www\.|@|[<>]/i.test(tip)) throw Error("Invalid tip");
      }
      for (let i = 0; i < data.length; i += 5)
        await Promise.all(
          data
            .slice(i, i + 5)
            .map((row) => publish(row.user_id, tip, "weekly-" + date)),
        );
      cursor = data[data.length - 1].user_id;
    }
    return Response.json({ ok: true });
  } catch {
    return new Response(null, { status: 503 });
  }
}
