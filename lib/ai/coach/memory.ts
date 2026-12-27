import { z } from "zod";
import { request, response } from "./orchestrator";
import { language } from "./context";
export const title = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[\p{L}\p{N} ,.?_-]+$/u)
  .refine((x) => !/(?:\d[ -]*){6}|[a-z]{5}\d{4}[a-z]/i.test(x));
export const turn = z.strictObject({
  question: z.string().max(500),
  result: response,
});
export const thread = z.object({
  id: z.uuid(),
  title,
  revision: z.int().nonnegative(),
  language,
  turns: z.array(turn).max(30),
});
export type Thread = z.output<typeof thread>;
export function empty(id = crypto.randomUUID() as string): Thread {
  return {
    id,
    title: "New conversation",
    revision: 0,
    language: "English",
    turns: [],
  };
}
export function append(
  t: Thread,
  q: string,
  result: z.output<typeof response>,
) {
  if (t.id !== result.conversation) throw Error("Wrong thread");
  return thread.parse({
    ...t,
    revision: t.revision + 1,
    language: result.language,
    title: t.revision ? t.title : (result.intents[0] ?? "Financial review"),
    turns: [...t.turns, { question: q, result }].slice(-30),
  });
}
const base = { report: z.uuid(), id: z.uuid(), revision: z.int().min(0) };
export const job = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("list"),
    report: z.uuid(),
    offset: z.int().min(0).max(2000).default(0),
    search: title.optional(),
  }),
  z.strictObject({ action: z.literal("get"), report: z.uuid(), id: z.uuid() }),
  z.strictObject({ action: z.literal("ask"), ...base, input: request }),
  z.strictObject({
    action: z.literal("decide"),
    ...base,
    proposal: z.uuid(),
    approve: z.boolean(),
  }),
  z.strictObject({ action: z.literal("rename"), ...base, title }),
  z.strictObject({ action: z.literal("delete"), ...base }),
]);
