import { test, expect } from "@playwright/test";
for (const width of [360, 810, 1440])
  test("Home 1 through original tour " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 840 });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await expect(page.locator(".welcome")).toHaveAttribute(
      "data-ready",
      "true",
    );
    await expect(page.locator("h1")).toHaveAccessibleName(
      "Finance AI Platform",
    );
    await expect(page.locator(".homeOne header")).toHaveCount(1);
    await expect(page.locator("header")).toHaveCount(1);
    const board = page.locator(".fxPreview");
    await board.getByRole("button", { name: /25,000/ }).click();
    await expect(board.locator(".fxDonut")).toHaveText("60%");
    await page.getByRole("button", { name: "After ₹10,000" }).click();
    await expect(page.locator(".fxRows")).toContainText("75%");
    await page.getByRole("button", { name: "Next example" }).click();
    await expect(page.locator(".fxStories article")).toContainText("₹75,000");
    await page.locator("#questions button").first().click();
    await expect(page.locator("#questions button").first()).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await page.locator(".fxTour").click();
    await expect(page.locator(".tourHeading")).toBeInViewport();
    await expect(page.locator(".intro")).not.toHaveAttribute("inert", "");
    expect(
      await page.evaluate(
        () =>
          [...document.querySelectorAll('.homeOne a[href^="#"]')].filter(
            (n) => !document.getElementById(n.getAttribute("href")!.slice(1)),
          ).length,
      ),
    ).toBe(0);
    await page.getByRole("button", { name: "View sample dashboard" }).click();
    const dialog = page.getByRole("dialog", { name: "Sample dashboard" });
    await dialog.locator(".xDashboard").click();
    await expect(dialog.locator(".fxBoard")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("contentinfo")).toHaveCount(1);
    const remaining = await page
      .locator(".xClosing")
      .evaluate(
        (node) =>
          document.documentElement.scrollHeight -
          (node.getBoundingClientRect().bottom + window.scrollY),
      );
    expect(Math.abs(remaining)).toBeLessThan(2);
    expect(errors).toEqual([]);
  });
