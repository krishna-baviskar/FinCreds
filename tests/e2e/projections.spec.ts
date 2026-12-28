import { test, expect } from "@playwright/test";
test("financial workspace compares, edits and restores synthetic versions locally", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 840 });
  const calls: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/")) calls.push(r.url());
  });
  await page.goto("/demo");
  const ui = page.locator("#financial-workspace");
  const click = (name: string) =>
    ui.getByRole("button", { name, exact: true }).click();
  if ((page.viewportSize()?.width ?? 1280) < 940)
    await page.getByLabel("Toggle sidebar").click();
  await page
    .getByRole("navigation", { name: "Dashboard navigation" })
    .getByRole("button", { name: "Payment simulator", exact: true })
    .click();
  await click("Save version in this session");
  await expect(ui.getByText("Simulated outcomes")).toBeVisible();
  await click("Duplicate proposal");
  await ui.getByLabel("Proposal name").fill("Custom budget");
  await click("Edit action");
  await ui.getByLabel("amount (₹)").fill("7200");
  await click("Update action");
  await click("Run simulation");
  await expect(ui.getByText("Custom budget · valid")).toBeVisible();
  await ui.getByRole("button", { name: /Restore 1/ }).click();
  await expect(ui.getByLabel("Proposal name")).toHaveValue(
    "Pay ₹5,000 monthly",
  );
  await ui.getByLabel("Scenario template").selectOption("4");
  await click("Apply template");
  await click("Run simulation");
  await expect(ui.getByText("Reduce EMI · valid")).toBeVisible();
  await ui.getByLabel("Chart", { exact: true }).selectOption("principal");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
  expect(calls).toEqual([]);
});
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
