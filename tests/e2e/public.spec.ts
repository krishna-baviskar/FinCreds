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
test("financial screens are absent and downloads require authentication", async ({
  page,
  request,
}) => {
  for (const path of ["/dashboard", "/demo"]) {
    expect((await request.get(path)).status()).toBe(404);
  }
  await page.goto("/download");
  await expect(page).toHaveURL(/\/login$/);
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

test("advice and scheduled tips require authorization", async ({
  request,
  baseURL,
}) => {
  const inbox = await request.post("/api/advice", {
    headers: { Origin: baseURL! },
    data: { action: "list" },
  });
  expect(inbox.status()).toBe(401);
  expect((await request.get("/api/advice/weekly")).status()).toBe(401);
});
