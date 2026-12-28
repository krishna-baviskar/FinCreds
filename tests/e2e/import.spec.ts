import { expect, test } from "@playwright/test";
test("synthetic PDF review, corrections, confirmation and analysis stay local", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 840 });
  const traffic: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/")) traffic.push(r.url());
  });
  await page.goto("/demo");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  if ((page.viewportSize()?.width ?? 1280) < 940)
    await page.getByLabel("Toggle sidebar").click();
  await page
    .getByRole("navigation", { name: "Dashboard navigation" })
    .getByRole("button", { name: "Credit reports", exact: true })
    .click();
  await expect(page.locator('input[type="file"]')).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Extract sample fields" }),
  ).toBeDisabled();
  await page.getByLabel(/I consent to processing/).check();
  await click("Extract sample fields");
  await expect(
    page.getByRole("button", { name: "Confirm practice import" }),
  ).toBeDisabled();
  await page.getByLabel("R reported score", { exact: true }).fill("725");
  await page
    .getByText(/account · A ·|account · A Example/)
    .first()
    .click();
  await page
    .getByLabel("A outstanding balance (₹)", { exact: true })
    .fill("45000.50");
  await page.getByLabel(/All my credit/).check();
  await page.getByLabel(/I reviewed the fields/).check();
  await click("Confirm practice import");
  await expect(page.getByText(/Reported score 725/)).toBeVisible();
  await expect(
    page.getByText(/Simulated six-month debt · valid/),
  ).toBeVisible();
  expect(traffic).toEqual([]);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
});
test("cancel and unsupported layouts offer safe recovery", async ({ page }) => {
  await page.goto("/demo");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  if ((page.viewportSize()?.width ?? 1280) < 940)
    await page.getByLabel("Toggle sidebar").click();
  await page
    .getByRole("navigation", { name: "Dashboard navigation" })
    .getByRole("button", { name: "Credit reports", exact: true })
    .click();
  await page.getByLabel(/I consent to processing/).check();
  await click("Extract sample fields");
  await click("Cancel review");
  await expect(page.getByLabel(/I consent to processing/)).not.toBeChecked();
  await page.getByLabel("Training document").selectOption("9");
  await page.getByLabel(/I consent to processing/).check();
  await click("Extract sample fields");
  await expect(page.getByText(/Unsupported layout or image/)).toBeVisible();
});
test("public uploads and history are denied", async ({ request, baseURL }) => {
  for (const type of ["application/pdf", "application/json"]) {
    const res = await request.post("/api/credit/reports", {
      headers: { origin: baseURL!, "content-type": type },
      data: "{}",
    });
    expect(res.status()).toBe(401);
    expect(res.headers()["cache-control"]).toContain("no-store");
  }
});
