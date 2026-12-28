import { test, expect } from "@playwright/test";
test("Guardian and dispute journeys stay synthetic", async ({ page }) => {
  test.setTimeout(120000);
  const traffic: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/")) traffic.push(r.url());
  });
  await page.goto("/demo");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click({ timeout: 8000 });
  const text = (s: string) =>
    page.getByText(s, { exact: true }).click({ timeout: 6000 });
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
  await click("Open Payment Guardian and disputes");
  await expect(page.getByText(/Projected shortfall ₹2,000/)).toBeVisible();
  await click("Forecast");
  await page.getByLabel(/Available cash today/).fill("11000");
  await click("Update available cash");
  await expect(page.getByText(/Lowest projected cash ₹1,000/)).toBeVisible();
  for (const n of ["1500", "2500"]) {
    await click("Record payment");
    await page.getByLabel(/Payment recorded ₹/).fill(n);
    await page.getByLabel(/I confirm this record/).check();
    await click("Save payment record");
    await click("Calendar");
    await expect(
      page.locator("summary").filter({
        hasText: n === "1500" ? "partially-paid" : "minimum-satisfied",
      }),
    ).toBeVisible();
  }
  await page.getByRole("button", { name: /^Inbox \(/ }).click();
  await expect(page.getByText(/Email and web push disabled/)).toBeVisible();
  await click("Disputes");
  await text("Prepare a dispute");
  await page.getByLabel("Claimed correct information").fill("closed");
  await page
    .getByLabel("Explain the concern")
    .fill("Closure confirmation received");
  await page.getByLabel(/I reviewed the source/).check();
  await click("Create dispute draft");
  await text("Organize evidence");
  for (const k of ["type", "description", "reference"])
    await page
      .getByLabel("Evidence " + k, { exact: true })
      .fill("Practice closure");
  for (const x of await page
    .locator("form")
    .filter({ hasText: "Metadata only" })
    .getByRole("checkbox")
    .all())
    await x.check();
  await click("Confirm evidence checklist");
  await click("Prepare communication");
  await expect(page.getByLabel("Editable draft")).toHaveValue(/closed/);
  await page.getByLabel(/I reviewed all facts/).check();
  await click("Save reviewed draft");
  for (const t of [
    "evidence-ready",
    "ready-to-submit",
    "submitted-by-user",
    "response-received",
  ]) {
    await page.getByLabel("Next case status").selectOption(t);
    if (t === "submitted-by-user") {
      await page.getByLabel("Submission channel").fill("practice");
      await page.getByLabel("Masked case reference").fill("demo");
    }
    if (t === "response-received")
      await page.getByLabel("Response or decision note").fill("Received");
    await click("Record case status");
  }
  await click("Import updated practice report");
  await expect(page.getByText(/Changed · active/)).toBeVisible();
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 870 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(width);
  }
  expect(traffic).toEqual([]);
});
test("guardian rejects signed-out access", async ({ request, baseURL }) => {
  const r = await request.post("/api/finance/guardian", {
    headers: { origin: baseURL! },
    data: { action: "load", report: crypto.randomUUID() },
  });
  expect(r.status()).toBe(401);
  expect(r.headers()["cache-control"]).toContain("no-store");
});
