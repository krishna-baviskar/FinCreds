import { test, expect } from "@playwright/test";
test("local journey from confirmed fields through revised recovery plan", async ({
  page,
}) => {
  const traffic: string[] = [];
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("request", (r) => {
    if (r.url().includes("/api/")) traffic.push(r.url());
  });
  await page.goto("/demo");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click({ timeout: 5000 });
  if ((page.viewportSize()?.width ?? 1280) < 940)
    await page.getByLabel("Toggle sidebar").click();
  await page
    .getByRole("navigation", { name: "Dashboard navigation" })
    .getByRole("button", { name: "Credit reports", exact: true })
    .click();
  await page.getByLabel(/I consent to processing/).check();
  await click("Extract sample fields");
  await page.getByLabel(/All my credit/).check();
  await page.getByLabel(/I reviewed the fields/).check();
  await click("Confirm practice import");
  await click("Generate plan");
  await expect(page.getByText(/Version 1 · draft · valid/)).toBeVisible();
  await page.getByLabel(/I approve this plan/).check();
  await click("Activate plan");
  await expect(page.getByText(/Version 1 · active/)).toBeVisible();
  const board = page
    .locator("section")
    .filter({
      has: page.getByText("Priorities and action board", { exact: true }),
    })
    .last();
  for (const s of await board.locator("summary").all()) await s.click();
  const reviews = board
    .getByRole("button", { name: "Mark reviewed", exact: true })
    .and(board.locator(":enabled"));
  for (let i = 0; i < 10 && (await reviews.count()); i++)
    await reviews.first().click();
  const record = board
    .getByRole("button", { name: "Record amount" })
    .and(board.locator(":enabled"))
    .first();
  await expect(record).toBeVisible();
  await record
    .locator("..")
    .getByLabel(/Amount recorded/)
    .fill("100");
  await record.click();
  await expect(
    board.locator("summary").filter({ hasText: "in-progress" }).first(),
  ).toBeVisible();
  await page.getByLabel(/Self-reported balance/).fill("44900");
  await click("Update balance");
  await click("Model lower income");
  await click("Weekly review");
  await click("Monthly review");
  await expect(page.getByText(/plan-infeasible ·/).first()).toBeVisible();
  await click("Generate revised draft");
  await expect(page.getByText(/Version 2 · draft/)).toBeVisible();
  await expect(
    page.getByText("Compare versions", { exact: true }),
  ).toBeVisible();
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(width);
  }
  expect(traffic).toEqual([]);
  expect(errors.filter((e) => e.includes("same key"))).toEqual([]);
});
