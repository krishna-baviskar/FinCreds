import { test, expect } from "@playwright/test";
for (const [width, height] of [
  [360, 800],
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
])
  test("interactive landing " + width, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Take control/ }),
    ).toBeVisible();
    const click = (name: string) =>
      page
        .getByRole("button", { name, exact: true })
        .first()
        .click({ timeout: 6000 });
    if (width < 800) {
      await click("Navigation");
      await page.keyboard.press("Escape");
      await expect(
        page.getByRole("button", { name: "Navigation" }),
      ).toHaveAttribute("aria-expanded", "false");
    }
    await click("Scroll to explore");
    await expect
      .poll(() => page.locator(".sky").evaluate((e) => e.clientWidth))
      .toBeLessThan(width * 0.35);
    await click("Monthly budget");
    await expect(page.locator(".credit")).toContainText("Budget");
    await click("Next feature");
    await expect(page.locator(".credit")).toContainText("Upcoming payments");
    await click("Previous feature");
    await expect(page.locator("#payment")).toHaveValue("");
    await page.locator("#balance").fill("5000");
    await page.locator("#limit").fill("10000");
    await page.locator("#payment").fill("1000");
    await expect(page.locator("output")).toHaveText("40%");
    await click("Does Finny pay my bills?");
    await expect(page.locator(".device")).toContainText(
      "Pay through your bank",
    );
    await page.locator("summary").first().click();
    await expect(page.locator("details[open]")).toHaveCount(1);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    expect(errors).toEqual([]);
  });
test("reduced motion keeps both hero and feature choices", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/login/welcome");
  await expect(page.locator(".scene")).toHaveCSS("position", "relative");
  await page.locator(".destination").click();
  await expect(page.locator(".credit")).toContainText("Track your spending");
  expect(errors).toEqual([]);
  await page.locator(".heroCopy a").click();
  await expect(page).toHaveURL(/signup/);
});
