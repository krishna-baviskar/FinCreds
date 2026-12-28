import { test, expect } from "@playwright/test";
test("synthetic finances stay separate from the simulator and AI", async ({
  page,
}) => {
  const calls: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/")) calls.push(r.method());
  });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/demo");
  if ((page.viewportSize()?.width ?? 1280) < 940)
    await page.getByLabel("Toggle sidebar").click();
  await page
    .getByRole("navigation", { name: "Dashboard navigation" })
    .getByRole("button", { name: "Monthly finances", exact: true })
    .click();
  await page.getByRole("button", { name: "Mixed portfolio" }).click();
  await expect(page.getByText("37.5%", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Financial stress" }).click();
  await expect(page.getByText(/Monthly shortfall of/)).toContainText(
    "24,000.00",
  );
  await page.getByRole("button", { name: "Thin file" }).click();
  await expect(page.getByText(/Missing limit/)).toBeVisible();
  await page.getByText(/Separate EMI example/).click();
  const schedule = page.getByRole("region", { name: "Installment schedule" });
  await expect(schedule.locator("tbody tr")).toHaveCount(36);
  await expect(
    schedule.locator("tbody tr").last().locator("td").last(),
  ).toHaveText("₹0.00");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
  await expect(page.getByTestId("end-score")).toHaveText("680");
  expect(calls).toEqual([]);
});
