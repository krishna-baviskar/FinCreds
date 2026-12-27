import { vi, it, expect } from "vitest";
import { planRoute } from "../../lib/security/plan-route";
vi.mock("server-only", () => ({}));
const s = vi.hoisted(() => ({ uid: "", ok: true }));
vi.mock("../../lib/security/auth", () => ({
  verified: async () =>
    s.uid
      ? {
          uid: s.uid,
          db: {
            from: () => ({
              select() {
                return this;
              },
              eq() {
                return this;
              },
              maybeSingle: async () => ({ data: null }),
            }),
          },
        }
      : null,
}));
vi.mock("../../lib/security/rate-limit", () => ({ allowed: async () => s.ok }));
vi.mock("../../lib/env", () => ({
  appUrl: { success: true, data: "https://example.org" },
}));
it("refuses cross origin, anonymous, unowned, oversized and throttled requests", async () => {
  const post = async (payload: unknown, origin = "https://example.org") =>
    (
      await planRoute(
        new Request("https://example.org/api/credit/plans", {
          headers: { origin, "content-type": "application/json" },
          method: "POST",
          body: JSON.stringify(payload),
        }),
      )
    ).status;
  const read = { action: "get", id: crypto.randomUUID() };
  expect(await post(read, "https://other.org")).toBe(403);
  expect(await post(read)).toBe(401);
  s.uid = crypto.randomUUID();
  expect(await post({ ...read, userId: s.uid })).toBe(400);
  expect(await post(read)).toBe(403);
  expect(await post("a".repeat(100000))).toBe(413);
  s.ok = false;
  expect(await post(read)).toBe(429);
});
