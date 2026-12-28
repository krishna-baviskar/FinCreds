import { test, expect } from "@playwright/test";
test("guided demo shows sources and takes users to the right tool", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto("/demo");
  await page.getByText("Budget check and advanced shortcuts").click();
  const guide = page.locator(".guide");
  await page.getByLabel("Active sample profile").selectOption("2");
  await expect(guide).toContainText("Monthly shortfall");
  await guide.getByText("See the breakdown").click();
  await expect(
    page.locator("#profiles").getByText("Monthly finances", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Thin file", exact: true }).click();
  await page.getByText("View this profile on the dashboard").click();
  await expect(guide).toContainText("Unavailable");
  await expect(guide).toContainText("Thin file");
  await guide.getByText("Try a payment").click();
  await expect(page.locator("#open-financial-workspace")).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  await page.goBack();
  await guide.getByText("Compare plans").click();
  await expect(
    page.getByRole("heading", { name: "Repayment planning" }),
  ).toBeVisible();
  await page.getByText("Back to overview").click();
  await guide.getByText("Ask a question").click();
  await expect(page.locator("#practice-coach textarea")).toBeVisible();
});

test("one task at a time, with reversible budget checks", async ({ page }) => {
  await page.goto("/demo");
  await page.getByText("Budget check and advanced shortcuts").click();
  const active = page.locator(".flowWork > :visible");
  await expect(active).toHaveCount(0);
  await expect(page.locator("#trends")).toBeHidden();
  await page.getByLabel("Active sample profile").selectOption("2");
  const cash = page.locator(".cashResult");
  await expect(cash).toContainText("24,000.00");
  await expect(page.locator(".guide:not([inert])")).toBeVisible();
  await page.locator("#extraPayment").press("ArrowRight");
  await expect(cash).toContainText("24,500.00");
  await page.locator(".guide").getByText("Explore a report").click();
  await expect(active).toHaveCount(1);
  await expect(page).toHaveURL(/#reports$/);
  await expect(page.locator(".guide")).toBeHidden();
  await page.goBack();
  await expect(cash).toContainText("24,500.00");
  await page.goForward();
  await expect(page.locator("#reports h2")).toBeVisible();
  await page.goto("/demo#financial-workspace");
  await expect(page.locator("#open-financial-workspace")).toHaveAttribute(
    "aria-expanded",
    "true",
  );
});

test("goal changes the task and survives a reload", async ({ page }) => {
  await page.goto("/demo");
  await page.getByText("Budget check and advanced shortcuts").click();
  const guide = page.locator(".guide");
  await guide.getByText("Manage monthly expenses").click();
  await guide.getByText("Check my budget").click();
  await expect(page.locator("#extraPayment")).toBeFocused();
  await page.reload();
  await page.getByText("Budget check and advanced shortcuts").click();
  await expect(guide.getByText("Check my budget")).toBeVisible();
  await guide.getByText("Change goal").click();
  await guide.getByText("Become debt-free").click();
  await guide
    .getByRole("button", { name: "Compare payoff dates", exact: true })
    .click();
  await expect(page).toHaveURL(/#repayment$/);
});
