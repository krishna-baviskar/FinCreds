import { vi, it, expect } from "vitest";
import { route } from "../../lib/ai/handler";
const mock = vi.hoisted(() => vi.fn());
vi.mock("openai", () => ({
  default: class {
    chat = { completions: { create: mock } };
  },
}));
vi.mock("../../lib/security/auth", () => ({
  verified: async () => ({ uid: "test" }),
}));
vi.mock("../../lib/security/rate-limit", () => ({ allowed: async () => true }));
vi.mock("../../lib/env", () => ({
  appUrl: { success: true, data: "https://example.org" },
  aiKey: () => ({ success: true, data: "mock" }),
}));
const simulation = {
  baseScore: 680,
  start: "2027-01",
  scenarios: [
    {
      id: crypto.randomUUID(),
      action: "Private label",
      description: "Private note",
      impact: 35,
      type: "payment",
      month: "2027-02",
      frequency: "once",
      timeframe: 2,
    },
  ],
};
function send(question: string) {
  return route("chat")(
    new Request("https://example.org/api/chat", {
      method: "POST",
      headers: {
        origin: "https://example.org",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        simulation,
        question,
        history: [
          { question: "Explain credit", answer: "Review payment history" },
        ],
      }),
    }),
  );
}
it("keeps context, strips local fields, handles provider failure and rejects invented metrics", async () => {
  expect((await send("My account is 12345")).status).toBe(400);
  expect(mock).not.toHaveBeenCalled();
  mock.mockResolvedValueOnce({
    choices: [{ message: { content: "Review the schedule." } }],
  });
  expect((await send("What should I do next?")).status).toBe(200);
  const body = JSON.stringify(mock.mock.calls[0][0]);
  expect(body).toContain("Review payment history");
  expect(body).not.toContain("Private");
  expect(body).not.toContain("680");
  mock.mockRejectedValueOnce(new Error("provider failed"));
  expect((await send("Explain the trend")).status).toBe(502);
  mock.mockResolvedValueOnce({
    choices: [{ message: { content: "Your score will increase by 100" } }],
  });
  expect((await send("Explain the trend")).status).toBe(502);
});
