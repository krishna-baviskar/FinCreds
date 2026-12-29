import { test, expect } from "@playwright/test";
test("coach API refuses anonymous access", async ({ request, baseURL }) => {
  const r = await request.post("/api/ai/coach", {
    headers: { origin: baseURL! },
    data: { action: "list", report: crypto.randomUUID() },
  });
  expect(r.status()).toBe(401);
  expect(r.headers()["cache-control"]).toContain("no-store");
});
