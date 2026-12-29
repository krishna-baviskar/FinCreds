import { test, expect } from "@playwright/test";
test("all financial POST routes require sign in", async ({
  request,
  baseURL,
}) => {
  for (const route of [
    "credit/diagnosis",
    "finance/repayment/compare",
    "finance/repayment/optimize",
    "finance/stress-test",
    "finance/loan-readiness",
  ]) {
    const r = await request.post("/api/" + route, {
      headers: { Origin: baseURL || "" },
      data: {},
    });
    expect(r.status()).toBe(401);
    expect(r.headers()["cache-control"]).toContain("no-store");
  }
});
