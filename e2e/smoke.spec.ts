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
]) {
  test(`${track}: roadmap, chapter playback and practice`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.goto(track === "DSA" ? "/#/chapter/1" : "/#/hld/chapter/1");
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
