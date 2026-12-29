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

test("access forms fit phone and laptop screens without scrolling", async ({
  page,
}) => {
  for (const route of ["/login", "/signup"]) {
    await page.goto(route);
    await page.locator(".accessGoogle").waitFor();
    await page.evaluate(() => document.fonts.ready);
    for (const [width, height] of [
      [320, 568],
      [360, 640],
      [390, 844],
      [667, 375],
      [844, 390],
      [1024, 768],
      [1280, 720],
      [1440, 900],
    ]) {
      await page.setViewportSize({ width, height });
      const fits = await page.evaluate(
        () =>
          document.documentElement.scrollHeight <= innerHeight &&
          document.documentElement.scrollWidth <= innerWidth,
      );
      expect(fits, route + " at " + width + "x" + height).toBe(true);
      await expect(page.locator(".accessGoogle")).toBeInViewport({ ratio: 1 });
      await expect(
        page.locator(".accessPanel a[href='/privacy']"),
      ).toBeInViewport();
    }
  }
});
