import { expect, test } from "@playwright/test";
for (const width of [360, 390, 768, 1024, 1440])
  test("exercise at " + width, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.name));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 100));
    });
    await page.setViewportSize({ width, height: 860 });
    await page.goto("/demo");
    if ((page.viewportSize()?.width ?? 1280) < 940)
      await page.getByLabel("Toggle sidebar").click();
    await page
      .getByRole("navigation", { name: "Dashboard navigation" })
      .getByRole("button", { name: "Points exercise", exact: true })
      .click();
    const click = async (name: string) =>
      page.getByText(name, { exact: true }).first().click();
    const fits = async () =>
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    await expect(page.locator(".recharts-surface").first()).toBeVisible();
    await expect(page.locator(".recharts-line-curve").first()).toHaveAttribute(
      "d",
      /^M.+C/,
    );
    await fits();
    await click("Create custom scenario");
    const form = page.locator("form").first();
    await form.getByLabel("Action name").fill("Test payment");
    await form.getByLabel("Description").fill("Synthetic payment");
    await form.getByLabel("Duration in months").fill("0");
    await form.getByLabel("Hypothetical total points").fill("-20");
    await click("Add custom action");
    await expect(form).toBeVisible();
    await form.getByLabel("Duration in months").fill("2");
    await click("Add custom action");
    await click("Edit scenario");
    const edit = page.locator("form:visible").first();
    await edit.getByLabel("Hypothetical total points").fill("-15");
    await click("Apply changes");
    await expect(page.getByTestId("end-score")).toHaveText("665");
    await click("Save");
    await click("Create custom scenario");
    await form.getByLabel("Action name").fill("Second example");
    await form.getByLabel("Description").fill("Example");
    await form.getByLabel("Hypothetical total points").fill("10");
    await click("Add custom action");
    await expect(page.getByText("675", { exact: true })).toBeVisible();
    await click("6 mo");
    await expect(page.locator(".recharts-reference-dot").first()).toBeVisible();
    await click("Saved simulations (1)");
    await click("Compare");
    await expect(page.getByText("Relative month comparison")).toBeVisible();
    await click("Load");
    await expect(page.getByTestId("end-score")).toHaveText("665");
    await click("Saved simulations (1)");
    await fits();
    await click("Analysis");
    await expect(page.getByText("Compare actions")).toBeVisible();
    await fits();
    await click("Risks");
    await expect(page.getByText("Mitigation")).toBeVisible();
    await fits();
    await click("Action Plan");
    await page.getByLabel("Practice target").fill("650");
    await expect(page.getByText("Already met at the start.")).toBeVisible();
    await click("Credit coach");
    await click("How does utilisation work?");
    await click("Send");
    await expect(page.getByText(/Live AI is unavailable/)).toBeVisible();
    await fits();
    await click("Close");
    await click("New");
    await click("Scenarios");
    await expect(page.getByTestId("end-score")).toHaveText("680");
    await expect(page.getByText(/No scenarios yet/)).toBeVisible();
    expect(errors).toEqual([]);
  });

test("toggle, change schedule, update and delete a saved exercise", async ({
  page,
}) => {
  await page.goto("/demo");
  if ((page.viewportSize()?.width ?? 1280) < 940)
    await page.getByLabel("Toggle sidebar").click();
  await page
    .getByRole("navigation", { name: "Dashboard navigation" })
    .getByRole("button", { name: "Points exercise", exact: true })
    .click();
  await page.getByText("Browse all actions").click();
  const tile = page
    .getByRole("button", { name: /Pay off credit card balance/ })
    .first();
  await tile.click();
  await expect(tile).toHaveAttribute("aria-pressed", "true");
  await tile.click();
  await expect(tile).toHaveAttribute("aria-pressed", "false");
  await tile.click();
  await page.getByText("Browse all actions").click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByText("Edit scenario").click();
  const month = page.locator("form:visible").getByLabel("Scheduled month");
  const [year, m] = (await month.inputValue()).split("-").map(Number);
  const target = new Date(Date.UTC(year, m, 1)).toISOString().slice(0, 7);
  await month.fill(target);
  await page
    .locator("form:visible")
    .getByLabel("Execution")
    .selectOption("monthly");
  await page.getByText("Apply changes").click();
  await page.getByRole("button", { name: "Update" }).click();
  await page.getByText("New", { exact: true }).click();
  await page.getByText("Saved simulations (1)").click();
  await page.getByText("Load", { exact: true }).click();
  await page.getByText("Edit scenario").click();
  await expect(month).toHaveValue(target);
  await expect(
    page.locator("form:visible").getByLabel("Execution"),
  ).toHaveValue("monthly");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByText("Delete", { exact: true }).click();
  await expect(page.getByText("Saved simulations (0)")).toBeVisible();
});
