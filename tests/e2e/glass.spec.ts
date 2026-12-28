import { expect, test } from "@playwright/test";
for (const width of [390, 1440])
  test("Glass dashboard navigation and draft " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 860 });
    await page.goto("/demo");
    const main = page.locator("#dashboard");
    await page.getByLabel("Dark mode", { exact: true }).click();
    await expect(page.locator(".fcGlass")).toHaveAttribute(
      "data-theme",
      "dark",
    );
    await page.getByLabel("Light mode", { exact: true }).click();
    await page.getByLabel("Toggle sidebar").click();
    await page.getByLabel("Toggle sidebar").click();
    if ((page.viewportSize()?.width ?? 1280) < 940)
      await page.getByLabel("Toggle sidebar").click();
    await page
      .getByRole("navigation", { name: "Dashboard navigation" })
      .getByRole("button", { name: "Point trends", exact: true })
      .click();
    await page.getByLabel("View Starting points insight").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await page.locator("#trends").getByText("24 months").click();
    await expect(page.getByLabel("Inspect model month")).toHaveAttribute(
      "max",
      "11",
    );
    if ((page.viewportSize()?.width ?? 1280) < 940)
      await page.getByLabel("Toggle sidebar").click();
    await page
      .getByRole("navigation", { name: "Dashboard navigation" })
      .getByRole("button", { name: "Coach questions", exact: true })
      .click();
    await page.getByLabel("Chat with AI").fill("Check my repayment");
    await page.getByLabel("Review in coach").click();
    await expect(page.locator("#practice-coach textarea")).toHaveValue(
      "Check my repayment",
    );
    const search = page.getByLabel("Search tools and reports");
    await search.fill("Credit reports");
    await search.press("Enter");
    await expect(page.locator("#reports h2")).toBeInViewport();
    expect(await main.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
      true,
    );
  });
