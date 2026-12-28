import { test, expect } from "@playwright/test";
for (const width of [375, 1280])
  test("public pages " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const failures: string[] = [];
    page.on("pageerror", (e) => failures.push(e.name));
    for (const path of ["/signup", "/login"]) {
      await page.goto(path);
      await expect(
        page.getByRole("heading", { name: "FinCreds", exact: true }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Continue with Google" }),
      ).toBeVisible();
      await expect(page.getByText(/Facebook/)).toHaveCount(0);
      await expect(page.locator("#email")).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
    await page.fill("#email", "demo@example.org");
    await page.fill("#password", "fictional-example");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText(/Sign-in is unavailable/)).toBeVisible();
    expect(failures).toEqual([]);
  });
test("protected dashboard redirects and demo works without keys", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveURL(/login/);
  await page.goto("/demo");
  if ((page.viewportSize()?.width ?? 1280) < 940)
    await page.getByLabel("Toggle sidebar").click();
  await page
    .getByRole("navigation", { name: "Dashboard navigation" })
    .getByRole("button", { name: "Points exercise", exact: true })
    .click();
  await expect(page.getByText(/Synthetic demo/)).toBeVisible();
  for (const select of await page.getByRole("combobox").all()) {
    await select.click();
    await page.getByRole("option").first().click();
  }
  await page.getByRole("button", { name: "Add Scenario" }).click();
  await expect(page.getByText("715", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Remove scenario" }).click();
  await expect(page.getByText(/No scenarios yet/)).toBeVisible();
});

test("AI routes require a session and return no-store JSON", async ({
  request,
  baseURL,
}) => {
  for (const path of [
    "chat",
    "analyze-scenario",
    "generate-analysis",
    "generate-risk-analysis",
    "generate-action-plan",
  ]) {
    const response = await request.post("/api/" + path, {
      headers: { Origin: baseURL || "" },
      data: {},
    });
    expect(response.status()).toBe(401);
    expect(response.headers()["cache-control"]).toContain("no-store");
    expect(await response.json()).toEqual({
      error: { message: "Sign in again" },
    });
  }
});
