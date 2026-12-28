import { test, expect } from "@playwright/test";
test("access forms, carousel and validation", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/login?expired=1");
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "expired",
  );
  await page.getByLabel("Next feature").click();
  await expect(
    page.getByRole("heading", { name: "Plan your monthly budget" }),
  ).toBeVisible();
  await page.getByLabel("Show feature 1").click();
  await page.getByRole("button", { name: "Support" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Create now" }).click();
  await expect(page.locator("#confirmPassword")).toBeVisible();
  await page.fill("#email", "sample@example.org");
  await page.fill("#password", "example123");
  await page.getByLabel("Show password").click();
  await expect(page.locator("#password")).toHaveAttribute("type", "text");
  await page.fill("#confirmPassword", "different");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "Passwords do not match",
  );
  await page.getByRole("link", { name: "Sign in" }).click();
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page).toHaveURL(/\/reset$/);
});
