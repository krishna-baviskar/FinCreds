import { test, expect } from "@playwright/test";
test("simulation endpoint requires a verified session", async ({
  request,
  baseURL,
}) => {
  const r = await request.post("/api/finance/simulate", {
    headers: { origin: new URL(baseURL!).origin },
    data: {},
  });
  expect(r.status()).toBe(401);
});
