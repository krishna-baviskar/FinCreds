import { test, expect } from "@playwright/test";
test("guardian rejects signed-out access", async ({ request, baseURL }) => {
  const r = await request.post("/api/finance/guardian", {
    headers: { origin: baseURL! },
    data: { action: "load", report: crypto.randomUUID() },
  });
  expect(r.status()).toBe(401);
  expect(r.headers()["cache-control"]).toContain("no-store");
});
