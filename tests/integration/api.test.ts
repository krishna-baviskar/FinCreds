vi.mock("../../lib/push", () => ({ publish: vi.fn() }));
import { it, expect, vi } from "vitest";
import { route } from "../../lib/ai/handler";
const state = vi.hoisted(() => ({ user: false, expired: false }));
vi.mock("../../lib/env", () => ({
  appUrl: { success: true, data: "https://example.org" },
  aiKey: () => ({ success: false }),
  quota: 5,
}));
vi.mock("../../lib/supabase/server", () => ({
  server: async () => ({
    auth: {
      getUser: async () => ({
        data: { user: state.user ? { id: "A" } : null },
        error: state.expired,
      }),
    },
  }),
}));
vi.mock("../../lib/security/authorization", () => ({
  owned: async () => ({ data: null }),
}));
const post = (payload: unknown, origin = "https://example.org") =>
  route("generate-analysis")(
    new Request("https://example.org/api/generate-analysis", {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body: JSON.stringify(payload),
    }),
  );
it("rejects anonymous, expired, spoofed, cross-site and foreign requests before AI", async () => {
  expect((await post({})).status).toBe(401);
  state.user = true;
  state.expired = true;
  expect((await post({})).status).toBe(401);
  state.expired = false;
  const data = {
    simulation: { start: "2027-01", baseScore: 650, scenarios: [] },
  };
  expect((await post(data, "https://other.test")).status).toBe(403);
  expect((await post({ ...data, userId: "B" })).status).toBe(400);
  expect((await post({})).status).toBe(400);
  expect((await post("a".repeat(33000))).status).toBe(413);
  expect(
    (await post({ ...data, simulationId: crypto.randomUUID() })).status,
  ).toBe(403);
  expect((await post(data)).status).toBe(503);
});
