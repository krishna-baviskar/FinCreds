import { z } from "zod";
import {
  args,
  panel,
  authorize,
  language,
  type Context,
  type Panel,
} from "./context";
import { route } from "./intent";
import { registry, execute } from "./tools";
import { prepare, proposal, type Prepared } from "./approval";
import { firewall, routeProvider, scrub, type AIProvider } from "./provider";
export const request = z.strictObject({
  conversation: z.uuid(),
  question: z.string().trim().min(1).max(500),
  language: language.default("English"),
  arguments: args.default({ days: 7, months: 6 }),
  assist: z.boolean().default(false),
});
export const response = z.strictObject({
  id: z.uuid(),
  conversation: z.uuid(),
  summary: z.string().max(1500),
  mode: z.enum(["deterministic", "fallback", "ai-assisted"]),
  language,
  intents: z.array(z.string()),
  panels: z.array(panel).max(6),
  proposal: proposal.optional(),
  source: z.uuid(),
  reportDate: z.string().nullable(),
  version: z.string(),
  limitations: z.array(z.string()),
  follow: z.array(z.string()),
  usage: z.strictObject({
    provider: z.string(),
    model: z.string().optional(),
    input: z.number().optional(),
    output: z.number().optional(),
    calls: z.int(),
    tools: z.int(),
    duration: z.number(),
    error: z.string().optional(),
  }),
});
export type ResponseData = z.output<typeof response>;
export function verify(raw: unknown, evidence: Panel[]) {
  const x = z.array(panel).parse(raw);
  if (JSON.stringify(x) !== JSON.stringify(evidence))
    throw Error("Unsupported financial claim");
  return x;
}
const intros = {
  English: "Review the evidence below.",
  Hindi: "नीचे दिए गए वित्तीय तथ्यों की जाँच करें।",
  Marathi: "खालील आर्थिक माहिती तपासा.",
};
const focus = {
  cash: "Protect essentials before extra payments.",
  terms: "Confirm lender terms and fees.",
  review: "Compare the dates with your latest statements.",
  evidence: "Check the source and verification labels.",
  privacy: "Keep personal identifiers private.",
};
export const defaults = {
  tools: 6,
  models: 2,
  duration: 30000,
  timeout: 5000,
  input: 1200,
  output: 80,
};
export type Trace = { event: string; tool?: string; ms?: number };
export async function coach(
  c: Context,
  input: unknown,
  opt: {
    last?: string;
    signal?: AbortSignal;
    providers?: AIProvider[];
    limits?: Partial<typeof defaults>;
    trace?: (e: Trace) => void;
  } = {},
) {
  const start = performance.now(),
    limits = { ...defaults, ...opt.limits },
    signal = opt.signal ?? new AbortController().signal;
  const emit = (event: string, tool?: string, ms?: number) =>
    opt.trace?.({ event, tool, ms });
  const check = () => {
    if (signal.aborted) throw Error("Cancelled");
  };
  check();
  emit("request.started");
  const q = request.parse(input),
    path = route(q.question, opt.last);
  const a = args.parse({
    ...q.arguments,
    amount: q.arguments.amount ?? path.amount,
  });
  authorize(c, a);
  const evidence: Panel[] = [],
    limitations: string[] = [],
    r = c.d.report;
  let prepared: Prepared | undefined;
  emit("intent.selected");
  const remaining = () => limits.duration - (performance.now() - start);
  const expired = () => remaining() <= 0 || performance.now() - start > 30000;
  let calls = 0;
  for (const name of path.tools) {
    check();
    if (calls >= Math.min(6, limits.tools) || expired()) {
      limitations.push("Analysis incomplete. Ask a narrower question.");
      break;
    }
    calls++;
    emit("tool.started", name);
    if (c.demo && opt.trace) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      check();
    }
    const t = performance.now();
    try {
      const result = execute(name, c, a, remaining());
      evidence.push(result);
      emit("tool.completed", name, performance.now() - t);
    } catch {
      limitations.push("Check required inputs or retry · " + name);
      emit("tool.failed", name);
    }
  }
  if (path.operation && (expired() || calls >= Math.min(6, limits.tools)))
    limitations.push("Proposal budget exhausted. Ask separately.");
  if (path.operation && !expired() && calls < Math.min(6, limits.tools)) {
    try {
      calls++;
      prepared = prepare(c, a, q.conversation, path.operation);
      if (expired()) {
        prepared = undefined;
        limitations.push("Preparation exceeded the budget. Retry.");
      } else emit("action.proposed", path.operation);
    } catch {
      limitations.push(
        path.operation === "record_payment"
          ? "Select an open obligation and a valid payment amount."
          : "Confirm plan details, snapshot, affordability and draft status first.",
      );
    }
  }
  if (
    !r.reportDate ||
    Date.parse(c.d.asOf) - Date.parse(r.reportDate) > 90 * 86400000
  )
    limitations.push("Refresh the dated source before making commitments.");
  if (c.ledger && path.intents.some((x) => /repayment|simulation|plan/.test(x)))
    limitations.push(
      "Monthly capacity is separate from today's cash. Check Guardian before acting.",
    );
  if (q.language !== "English")
    limitations.push(
      "Localized introduction. Detailed financial explanations use English.",
    );
  const usage: ResponseData["usage"] = {
    provider: "none",
    calls: 0,
    tools: calls,
    duration: 0,
  };
  let mode: ResponseData["mode"] = "deterministic",
    lead = "";
  check();
  if (q.assist && evidence.length && !prepared && !expired()) {
    const payload = firewall(
      path.tools.map((n) => registry.get(n)!.context),
      q.language,
    );
    if (JSON.stringify(payload).length + 400 <= limits.input) {
      const res = await routeProvider(
        payload,
        signal,
        ["gemini", "mock"],
        opt.providers ?? [],
        Math.min(remaining(), limits.timeout),
        Math.min(3, limits.models),
        limits.output,
      );
      usage.calls = res.calls;
      if (res.focus) {
        usage.provider = res.provider;
        usage.model = res.model;
        usage.input = res.input;
        usage.output = res.output;
        mode = "ai-assisted";
        lead = focus[res.focus];
      } else {
        usage.error = res.error;
        mode = "fallback";
        emit("fallback.used");
      }
    } else {
      mode = "fallback";
      usage.error = "budget";
    }
  }
  check();
  if (!evidence.length && !prepared && !path.notice && !limitations.length)
    limitations.push("No matching evidence. Confirm the source and ask again.");
  const panels = verify(structuredClone(evidence), evidence);
  usage.duration = performance.now() - start;
  const result = response.parse({
    id: crypto.randomUUID(),
    conversation: q.conversation,
    language: q.language,
    summary: [path.notice || intros[q.language], lead].join(" ").trim(),
    mode,
    intents: path.intents,
    panels,
    proposal: prepared?.view,
    source: r.id,
    reportDate: r.reportDate,
    version: c.version,
    limitations,
    follow: [
      "Calculate repayment capacity",
      "Show upcoming payments",
      "Review progress",
    ],
    usage,
  });
  emit("response.validated");
  return { result, prepared, question: scrub(q.question) };
}
