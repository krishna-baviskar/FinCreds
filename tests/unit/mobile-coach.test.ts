import { freeModel } from "../../lib/ai/routing";
import { beforeEach, afterEach, expect, it, vi } from "vitest";
import { coach } from "../../lib/ai/mobile-coach";
beforeEach(() => {
  vi.stubEnv("OPENROUTER_API_KEY", "");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
it("rejects unconfigured AI without simulating an answer", async () => {
  vi.stubEnv("GEMINI_API_KEY", "");
  expect(await coach({ message: "test" })).toEqual({ status: 503 });
});
it("handles provider failure without recording a change", async () => {
  vi.stubEnv("GEMINI_API_KEY", "synthetic");
  vi.stubGlobal("fetch", async () => new Response(null, { status: 429 }));
  expect(await coach({ message: "test" })).toEqual({ status: 429 });
});
it("returns proposed changes separately from the explanation", async () => {
  vi.stubEnv("GEMINI_API_KEY", "synthetic");
  const result = {
    answer: "Check the due date.",
    changes: [{ kind: "loan", due: 1200 }],
  };
  vi.stubGlobal("fetch", async () =>
    Response.json({
      candidates: [{ content: { parts: [{ text: JSON.stringify(result) }] } }],
    }),
  );
  expect(await coach({ message: "test" })).toEqual({ ...result, status: 200 });
});
it("uses the primary alone and keeps keys separate", async () => {
  vi.stubEnv("OPENROUTER_API_KEY", "primary");
  vi.stubEnv("GEMINI_API_KEY", "backup");
  const call = vi.fn(async () =>
    Response.json({
      choices: [
        {
          message: {
            content: JSON.stringify({ answer: "Finny here", changes: [] }),
          },
          finish_reason: "stop",
        },
      ],
    }),
  );
  vi.stubGlobal("fetch", call);
  expect((await coach({ message: "Test" })).answer).toBe("Finny here");
  expect(call).toHaveBeenCalledTimes(1);
  expect(call).toHaveBeenCalledWith(
    "https://openrouter.ai/api/v1/chat/completions",
    expect.objectContaining({
      headers: expect.objectContaining({ Authorization: "Bearer primary" }),
    }),
  );
  expect(JSON.stringify(call.mock.calls)).not.toContain("backup");
});
it.each(["limit", "broken JSON", "timeout", "empty answer"])(
  "uses backup on %s",
  async (reason) => {
    vi.stubEnv("OPENROUTER_API_KEY", "primary");
    vi.stubEnv("GEMINI_API_KEY", "backup");
    const call = vi
      .fn()
      .mockImplementationOnce(async () => {
        if (reason === "timeout")
          throw new DOMException("Timeout", "TimeoutError");
        if (reason === "limit") return new Response(null, { status: 429 });
        return Response.json({
          choices: [
            { message: { content: reason === "broken JSON" ? "no" : "{}" } },
          ],
        });
      })
      .mockResolvedValueOnce(
        Response.json({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      answer: "Gemini can help",
                      changes: [{ kind: "income", value: 1200 }],
                    }),
                  },
                ],
              },
            },
          ],
        }),
      );
    vi.stubGlobal("fetch", call);
    expect(await coach({ message: "test" })).toEqual({
      status: 200,
      answer: "Finny can help",
      changes: [{ kind: "income", value: 1200 }],
    });
    expect(call).toHaveBeenCalledTimes(2);
    expect(call.mock.calls[1][1].headers["x-goog-api-key"]).toBe("backup");
    expect(call.mock.calls[1][1].headers.Authorization).toBeUndefined();
  },
);

it("only routes to free OpenRouter models even with stale paid settings", () => {
  expect(freeModel()).toBe("openrouter/free");
  expect(freeModel("qwen/qwen3-235b-a22b-2507")).toBe("openrouter/free");
  expect(freeModel("vendor/model:free")).toBe("vendor/model:free");
  expect(freeModel("vendor/model:free,paid")).toBe("openrouter/free");
});
