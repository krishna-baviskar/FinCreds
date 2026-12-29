import { afterEach, expect, it, vi } from "vitest";
import { coach } from "../../lib/ai/mobile-coach";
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
