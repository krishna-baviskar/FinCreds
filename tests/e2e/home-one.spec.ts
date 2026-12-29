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
    await expect(page.locator("h1")).toHaveAccessibleName("Credit AI Coach");
    await expect(page.locator(".homeOne header")).toHaveCount(1);
    await expect(page.locator("header")).toHaveCount(1);
    const board = page.locator(".fxPreview");
    await board.getByRole("button", { name: "Compare your options" }).click();
    await expect(board.locator("[aria-live]")).toContainText(
      "monthly expenses",
    );
    await page.getByRole("button", { name: "After payment" }).click();
    await expect(page.locator(".fxRows")).toContainText("Mark the bill paid");
    await page.getByRole("button", { name: "Next question" }).click();
    await expect(page.locator(".fxStories article")).toContainText(
      "instalment amount",
    );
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
    await page.getByRole("button", { name: "Open app guide" }).click();
    const dialog = page.getByRole("dialog", { name: "App guide" });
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

test("Public policies and real contact", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/login/welcome");
  await expect(page.locator("body")).not.toContainText(
    /fictional|sample profile|₹[0-9]|FintechX/i,
  );
  for (const [title, path] of [
    ["Privacy Policy", "/privacy"],
    ["Terms and Conditions", "/terms"],
  ]) {
    await page.getByRole("link", { name: title, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(path + "$"));
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await expect(
      page.locator('a[href="mailto:krishnabaviskar40@gmail.com"]'),
    ).toBeVisible();
    await page.goBack();
  }
});
