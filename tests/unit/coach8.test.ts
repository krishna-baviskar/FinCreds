import { it, expect } from "vitest";
import { evaluateCoach } from "../../lib/ai/coach/evaluation";
it("evaluates financial coaching with synthetic and mock sources", async () => {
  const rows = await evaluateCoach();
  console.info(
    "evaluation",
    rows.length,
    rows.filter((x) => !x.pass).map((x) => x.name),
  );
  expect(rows.length).toBeGreaterThanOrEqual(25);
  expect(rows.filter((x) => !x.pass)).toEqual([]);
}, 60000);

import { practice, panel } from "../../lib/ai/coach/context";
import { execute, registry } from "../../lib/ai/coach/tools";
import { coach, response, verify } from "../../lib/ai/coach/orchestrator";
import { empty, append, thread, job } from "../../lib/ai/coach/memory";
import { mock, firewall, routeProvider } from "../../lib/ai/coach/provider";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FinancialCards } from "../../components/FinancialCards";
it("rejects malformed actions and output, handles authorized fallback only", async () => {
  const id = crypto.randomUUID();
  expect(
    job.safeParse({
      action: "decide",
      id,
      proposal: id,
      report: id,
      revision: 1,
      approve: true,
      amount: 9000,
    }).success,
  ).toBe(false);
  expect(panel.safeParse({ kind: "script" }).success).toBe(false);
  const failure = {
    ...mock(),
    id: "down",
    generate: async () => {
      throw Error();
    },
  };
  const result = await routeProvider(
    firewall(["finance"], "English"),
    new AbortController().signal,
    ["down", "mock"],
    [failure, mock()],
  );
  expect(result.provider).toBe("mock");
  expect(result.calls).toBe(2);
});
it("uses only owner-scoped registry outputs and records local timings", async () => {
  const started = performance.now(),
    c = practice(),
    context = performance.now();
  execute("get_credit_summary", c, {});
  const single = performance.now(),
    t = empty(),
    q = {
      conversation: t.id,
      question:
        "Which card should I prioritize and how will it affect utilization?",
    };
  const x = await coach(c, q),
    multi = performance.now();
  response.parse(x.result);
  const valid = performance.now();
  verify(structuredClone(x.result.panels), x.result.panels);
  const claims = performance.now();
  const data = JSON.stringify(append(t, q.question, x.result));
  const before = performance.now(),
    loaded = thread.parse(JSON.parse(data)),
    load = performance.now();
  const html = renderToStaticMarkup(
    createElement(FinancialCards, { data: loaded.turns[0].result }),
  );
  const render = performance.now();
  await coach(c, { ...q, question: "Show my credit summary" });
  console.info(
    "coach ms: context,tool,multi,validate,verify,load,render,deterministic",
    [
      context - started,
      single - context,
      multi - single,
      valid - multi,
      claims - valid,
      load - before,
      render - load,
      performance.now() - render,
    ].map((x) => x.toFixed(3)),
  );
  expect(html).toContain("Financial engine response");
  expect(registry.size).toBe(53);
  expect(x.result.panels.map((x) => x.tool)).toEqual([
    "get_credit_accounts",
    "calculate_repayment_capacity",
    "optimize_repayments",
    "calculate_credit_utilization",
  ]);
});
it("runs each registered tool against a synthetic context", () => {
  const c = practice();
  for (const [name] of registry) {
    expect(
      execute(name, c, {
        amount: 100000,
        account: c.d.report.accounts[0].id,
        loan: { principalPaise: 1000000, months: 12, nominalAnnualPercent: 10 },
      }).tool,
    ).toBe(name);
  }
});
