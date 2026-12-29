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
  await click("Let's get started");
  for (let i = 0; i < 5; i++) await click("Continue");
  await click("Set my goal");
  await click("See my personal plan");
  await click("Start my journey");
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
test("setup keeps the selected goal and payment ceiling", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/demo#setup");
  const c = page.locator(".cp");
  const onboarding = page.getByTestId("finny-onboarding");
  await expect(onboarding).toBeVisible();
  await expect(page.locator(".cpDock")).toBeHidden();
  await c.getByRole("button", { name: "Let's get started" }).click();
  await c.getByLabel("Preferred name (optional)").fill("Krishna");
  await c.getByRole("button", { name: "Continue" }).click();
  await expect(c.getByRole("heading", { level: 1 })).toContainText("Krishna");
  await c.getByRole("button", { name: "Reduce my debt", exact: true }).click();
  await c.getByRole("button", { name: "Continue" }).click();
  await c.getByRole("button", { name: "Continue" }).click();
  await expect(c.getByLabel("Credit card preview")).toContainText("40%");
  await c.getByRole("button", { name: "Continue" }).click();
  await c.getByLabel(/Comfortable extra payment limit/).fill("500");
  await c.getByRole("button", { name: "Continue" }).click();
  await c.getByRole("button", { name: "Set my goal" }).click();
  await c.getByRole("button", { name: "See my personal plan" }).click();
  await expect(c.getByRole("heading", { level: 1 })).toContainText(
    "Krishna, your plan is ready",
  );
  await c.getByRole("button", { name: "Start my journey" }).click();
  await expect(c).toContainText("Reduce my debt");
  await c.getByText("Preview repayment").click();
  await c.getByLabel(/Additional principal/).fill("501");
  await expect(c).toContainText("Exceeds available budget");
  await expect(c.getByText("Add to improvement plan")).toHaveCount(0);
});

test("onboarding supports text-only, calm mode and reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/demo#setup");
  const onboarding = page.getByTestId("finny-onboarding");
  await expect(onboarding.locator(".finnySvg")).toBeVisible();
  await onboarding.getByRole("button", { name: "Text only" }).click();
  await expect(onboarding.locator(".finnyTextBadge")).toHaveText("Finny");
  await onboarding.getByRole("button", { name: "Show Finny" }).click();
  await expect(onboarding.locator(".finnySvg")).toBeVisible();
  await onboarding.getByRole("button", { name: "Calm mode" }).click();
  await expect(
    onboarding.getByRole("button", { name: "Animations off" }),
  ).toHaveAttribute("aria-pressed", "true");
  await onboarding.getByRole("button", { name: "Exit onboarding" }).click();
  await expect(page.locator(".cpDial b")).toHaveText("652");
});
