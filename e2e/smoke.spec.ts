import { expect, test as base } from "@playwright/test";

/** Every test also fails on a console error or an uncaught exception. */
const test = base.extend<{ consoleErrors: void }>({
  consoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));
      await use();
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

for (const [track, path] of [
  ["DSA", "/#/"],
  ["HLD", "/#/hld"],
  ["LLD", "/#/lld"],
]) {
  test(`${track}: roadmap, chapter playback and practice`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.goto(`${path.replace(/\/$/, "")}/chapter/1`);
    const counter = page.locator(".counter");
    await expect(counter).toHaveText(/^1 \//);
    await page.getByRole("button", { name: "Step forward" }).click();
    await expect(counter).toHaveText(/^2 \//);
    await expect(page.locator(".code-line.is-current")).toHaveCount(1);

    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Practice" })
      .click();
    await expect(page.getByRole("button", { name: "Reset progress" })).toBeVisible();
  });
}

test("a design question draws its diagram", async ({ page }) => {
  await page.goto("/#/hld/question/url-shortener");
  await page.getByRole("button", { name: /Reveal solution/ }).click();
  await expect(page.locator(".diagram-canvas svg")).toBeVisible({ timeout: 20_000 });
});

test("an LLD question draws its class diagram", async ({ page }) => {
  await page.goto("/#/lld/question/parking-lot");
  await page.getByRole("button", { name: /Reveal solution/ }).click();
  await expect(page.locator(".diagram-canvas svg")).toBeVisible({ timeout: 20_000 });
});

for (const path of ["/#/hld/question/url-shortener", "/#/lld/question/parking-lot"]) {
  test(`${path} fits a phone screen`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path);
    await page.getByRole("button", { name: "Reveal all" }).click();
    await expect(page.locator(".diagram-canvas svg")).toBeVisible({ timeout: 20_000 });
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width).toBeLessThanOrEqual(390);
  });
}
