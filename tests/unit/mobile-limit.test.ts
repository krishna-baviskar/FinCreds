import { expect, it, vi } from "vitest";
import { mobileLimit } from "../../lib/security/mobile-limit";
vi.mock("../../lib/env", () => ({ quota: 2 }));
function hit(
  uid: string,
  code: string | null = "PGRST202",
  data: number | null = null,
) {
  return mobileLimit({
    uid,
    db: { rpc: async () => ({ data, error: code ? { code } : null }) },
  } as unknown as Parameters<typeof mobileLimit>[0]);
}
it("keeps missing RPC quotas per user and resets each minute", async () => {
  const clock = vi.spyOn(Date, "now").mockReturnValue(62000);
  try {
    expect(await hit("a")).toBeNull();
    expect(await hit("a")).toBeNull();
    const r = await hit("a");
    expect(r?.status).toBe(429);
    expect(r?.headers.get("Retry-After")).toBe("58");
    expect(await hit("b")).toBeNull();
    clock.mockReturnValue(120000);
    expect(await hit("a")).toBeNull();
  } finally {
    clock.mockRestore();
  }
});
it("honours the shared counter and fails closed for unrelated errors", async () => {
  expect((await hit("c", null, 3))?.status).toBe(429);
  expect(await hit("c", null, 1)).toBeNull();
  expect((await hit("c", "42501"))?.status).toBe(502);
});
