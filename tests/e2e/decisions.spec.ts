import { test, expect } from "@playwright/test";
test("recovery walkthrough stays local and allows switching strategies, stress and loan views", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 820 });
  const calls: string[] = [];
  page.on("request", (req) => {
    if (req.url().includes("/api/")) calls.push(req.method());
  });
  await page.goto("/demo");
  const click = async (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  if ((page.viewportSize()?.width ?? 1280) < 940)
    await page.getByLabel("Toggle sidebar").click();
  await page
    .getByRole("navigation", { name: "Dashboard navigation" })
    .getByRole("button", { name: "Repayment plans", exact: true })
    .click();
  await click("Calculate plan");
  await page
    .getByText(/Current overdue amount/)
    .first()
    .click();
  await expect(page.getByText(/Resolving current dues/)).toBeVisible();
  await click("Repayments");
  await expect(page.getByText("hybrid · valid")).toBeVisible();
  await click("Compare strategies");
  await expect(page.getByText(/Estimated interest ₹/)).toHaveCount(4);
  await click("Stress test");
  await page.getByLabel("Shock").selectOption("2");
  await expect(page.getByText(/Income cut 20/)).toBeVisible();
  await click("Loan readiness");
  await expect(page.getByText(/Estimated EMI ₹/)).toBeVisible();
  await page.getByLabel("Planning example").selectOption("2");
  await click("Calculate plan");
  await click("Repayments");
  await expect(page.getByText(/hybrid · infeasible/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
  expect(calls).toEqual([]);
});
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
