import { test, expect } from "@playwright/test";
test("guided sample stays separate from a later observation", async ({
  page,
}) => {
  await page.goto("/demo");
  const c = page.locator(".cp");
  const click = async (name: string) =>
    c.getByRole("button", { name, exact: true }).click({ timeout: 5000 });
  await expect(c.locator(".cpDial b")).toHaveText("652");
  await click("Get started");
  for (let i = 0; i < 6; i++) await click("Next step");
  await click("Go home");
  await click("Preview repayment");
  await click("₹2,000");
  await expect(c).toContainText("40% → 0%");
  await click("Add to improvement plan");
  await c.getByRole("checkbox").check();
  await click("Record payment");
  await expect(c).toContainText("Awaiting independent confirmation");
  await click("View synthetic lender update");
  await click("Load later synthetic report");
  await click("Confirm comparison review");
  await page.goto("/demo#journey");
  await expect(c).toContainText("Synthetic report comparison complete");
  await page.goto("/demo#history");
  await expect(c).toContainText("No observed score change");
  await page.goto("/demo#coach");
  await c.getByLabel("Ask the financial coach").fill("Show my credit score");
  await click("Ask coach");
  await expect(c.getByRole("article").last()).toContainText("652");
  await page.goto("/demo#calendar");
  await click("Record payment");
  await c.locator("summary").filter({ hasText: "user-reported" }).click();
  await click("Reverse record");
  await page.goto("/demo#track");
  await expect(c.getByText(/Payment reversed in Guardian/)).toBeVisible();
  await expect(c.getByText("Load later synthetic report")).toHaveCount(0);
  await c.getByLabel("Active sample profile").selectOption("3");
  await page.goto("/demo#credit");
  await expect(c).toContainText("Add your credit score");
  await expect(c).not.toContainText("652");
});
test("shortfall, risk and keyboard navigation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/demo");
  const c = page.locator(".cp");
  await c.getByLabel("Active sample profile").selectOption("2");
  await expect(c).toContainText("₹24,000");
  await page.keyboard.press("Control+k");
  await page.getByLabel("Search tools and reports").fill("Notifications");
  await page.keyboard.press("Enter");
  await c.getByText("Mark all as read").click();
  await expect(c.getByText("Mark unread").first()).toBeVisible();
  await page.goto("/demo#repay");
  await c.getByLabel("Additional principal", { exact: false }).fill("100");
  await expect(c).toContainText("Exceeds available budget");
  await expect(c.getByText("Add to improvement plan")).toHaveCount(0);
  await page.goto("/demo#protect");
  await expect(c.getByText("Fix credit report errors")).toBeVisible();
  await expect(c.locator("fieldset").first()).toBeVisible();
});

test("budget edits, a plan and the calendar share one profile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/demo#money");
  const c = page.locator(".cp");
  await c.getByText("Edit example finances").click();
  await c.getByLabel("Monthly income").fill("36100");
  await c.getByText("Apply example budget").click();
  await expect(c.locator(".cpMetrics")).toContainText("1,000");
  await page.goto("/demo#improve");
  await c.getByText(/Activate 90-day/).click();
  await expect(c.getByText("Priorities and action board")).toBeVisible();
  await page.goto("/demo#calendar");
  await c.getByText("Ask about cash flow").click();
  await expect(page).toHaveURL(/#coach$/);
  await expect(page.locator("#companion-coach textarea")).toBeVisible();
});
