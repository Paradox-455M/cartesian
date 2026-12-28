import { expect, test as base } from "@playwright/test";
import { lldChapters } from "../src/lld/chapters";
import { questions } from "../src/lld/questions";
import { OPEN } from "../src/tracks/counts";
import { solvedSlugs } from "../src/content/solutions/slugs";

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

test("a design question shows its saved diagram", async ({ page }) => {
  const saved = page.waitForResponse(/\/assets\/[^/]+\.svg$/);
  await page.goto("/#/hld/question/url-shortener");
  await page.getByRole("button", { name: /Reveal solution/ }).click();
  await expect(page.locator(".diagram-canvas svg")).toBeVisible();
  expect((await saved).ok()).toBe(true);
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

test("predict mode asks which line runs next", async ({ page }) => {
  await page.goto("/#/chapter/1");
  await page.getByRole("button", { name: "Predict the next line" }).click();
  const question = page.getByText("Which line runs next?");
  for (let i = 0; i < 40 && !(await question.isVisible()); i++)
    await page.getByRole("button", { name: "Step forward" }).click();
  await expect(question).toBeVisible();

  // Stepping forward is held back until there is a guess.
  const counter = page.locator(".counter");
  const at = await counter.textContent();
  await page.getByRole("button", { name: "Step forward" }).click();
  await expect(counter).toHaveText(at!);

  await page.getByRole("button", { name: "Line 1", exact: true }).click();
  await expect(page.locator(".predict")).toContainText("of 1 right");
  await expect(counter).not.toHaveText(at!);
});

test("a solved question comes back for review", async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("algo-playback:progress:v1"))
      localStorage.setItem(
        "algo-playback:progress:v1",
        JSON.stringify({ solved: { "lld:parking-lot": "2020-01-01" } }),
      );
  });
  await page.goto("/#/lld/practice");
  await expect(page.getByRole("heading", { name: "Due for review (1)" })).toBeVisible();
  await page.getByRole("button", { name: "Remembered" }).click();
  await expect(page.getByText("Nothing due today.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Nothing due today.")).toBeVisible();
});

test("every LLD session plays to the end", async ({ page }) => {
  for (const chapter of lldChapters.slice(0, OPEN.lld)) {
    await page.goto(`/#/lld/chapter/${chapter.n}`);
    for (let tab = 0; tab < chapter.algorithmIds.length; tab++) {
      await page.getByRole("tab").nth(tab).click();
      await page.getByRole("button", { name: "Jump to end" }).click();
      await expect(page.locator(".code-line.is-current")).toHaveCount(1);
    }
  }
});

test("every LLD class diagram draws", async ({ page }) => {
  test.setTimeout(120_000);
  for (const q of questions) {
    await page.goto(`/#/lld/question/${q.slug}`);
    await page.getByRole("button", { name: /Reveal solution/ }).click();
    await expect(page.locator(".diagram-canvas svg"), q.slug).toBeVisible({ timeout: 20_000 });
  }
});

test("finding a bug earns XP", async ({ page }) => {
  await page.goto("/#/play/bug/binary-search-3");
  await page.getByRole("button", { name: "Line 1", exact: true }).click();
  await expect(page.getByText("Line 1 is fine.")).toBeVisible();
  await page.getByRole("button", { name: "Line 3", exact: true }).click();
  await expect(page.getByText("Found it.")).toBeVisible();

  await page.getByRole("link", { name: "← Play" }).click();
  await expect(page.getByText(/^(5|25) \/ 30 XP$/)).toBeVisible();
  await expect(page.getByText("★ Bug spotter")).toBeVisible();
});

test("the play page fits a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ["/#/play", "/#/play/bug/spiral-13"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390,
    );
  }
});

test("a mock interview hides the answer until finished, then saves a score", async ({ page }) => {
  await page.goto("/#/play");
  await page.getByRole("button", { name: "Start an object design interview" }).click();
  await expect(page).toHaveURL(/#\/lld\/question\/[a-z0-9-]+\/mock$/);
  await expect(page.getByRole("timer")).toHaveText(/^4[45]:\d\d$/);
  await expect(page.getByRole("button", { name: /Reveal/ })).toHaveCount(0);

  await page.getByRole("button", { name: "Finish and see the answer" }).click();
  await expect(page.locator(".diagram-canvas svg")).toBeVisible();
  const save = page.getByRole("button", { name: "Save score" });
  await expect(save).toBeDisabled();
  for (const group of await page.locator(".score-form fieldset").all())
    await group.getByLabel("2").check();
  await save.click();
  await expect(page.getByText("Saved: 8/8.")).toBeVisible();

  await page.getByRole("link", { name: "← Play" }).click();
  await expect(page.getByRole("cell", { name: "8/8" })).toBeVisible();
});

test("works with the network off after one visit", async ({ page, context }) => {
  await page.goto("/#/lld/question/parking-lot");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await page.reload();
  await page.getByRole("button", { name: /Reveal solution/ }).click();
  await expect(page.locator(".diagram-canvas svg")).toBeVisible();

  await context.setOffline(true);
  await page.reload();
  await page.getByRole("button", { name: /Reveal solution/ }).click();
  await expect(page.locator(".diagram-canvas svg")).toBeVisible();
  // Pages never opened while online.
  for (const path of ["/#/chapter/7", "/#/hld/chapter/9", "/#/play"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
});

test("the database track plays a query and shows a worked problem", async ({ page }) => {
  await page.goto("/#/db/chapter/1");
  await expect(page.getByRole("heading", { name: "Interview questions" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "lamp" }).first()).toBeVisible();

  await page.goto("/#/db/question/overdue-invoices");
  await expect(page.getByRole("cell", { name: "Acme" }).first()).toBeVisible();
  await page.getByRole("button", { name: /Reveal solution/ }).click();
  await expect(page.getByText("WHERE paid_date IS NULL")).toBeVisible();
});

test("the database pages fit a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ["/#/db", "/#/db/chapter/2", "/#/db/question/signup-conversion"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390,
    );
  }
});

test("a schema problem draws its tables", async ({ page }) => {
  await page.goto("/#/db/question/shop-orders-schema");
  await page.getByRole("button", { name: /Reveal solution/ }).click();
  await expect(page.locator(".diagram-canvas svg")).toBeVisible();
  await page.getByRole("button", { name: "SQL Reveal" }).click();
  await expect(page.getByText("CREATE TABLE order_lines")).toBeVisible();
});

test("the B-tree grows and an index problem shows its query plans", async ({ page }) => {
  await page.goto("/#/db/chapter/8");
  await page.getByRole("tab", { name: /B-tree/ }).click();
  await page.locator("h1").first().click();
  await page.keyboard.press("End");
  await expect(page.locator(".tree rect").first()).toBeVisible();

  await page.goto("/#/db/question/index-for-inbox");
  await page.getByRole("button", { name: "Query plans Reveal" }).click();
  await expect(page.getByText("SQLite has to read every row.")).toBeVisible();
});

test("runs a typed query and says whether it is right", async ({ page }) => {
  await page.goto("/#/db/question/overdue-invoices");
  const box = page.getByRole("textbox", { name: "Your SQL" });
  const run = page.getByRole("button", { name: "Run query" });

  await box.fill("SELEC 1");
  await run.click();
  await expect(page.locator(".sql-error")).toContainText("syntax error");

  await box.fill("SELECT 1");
  await run.click();
  await expect(page.locator(".sql-verdict")).toContainText("Not the expected result");

  await box.fill(
    "WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n) SELECT COUNT(*) FROM n",
  );
  await run.click();
  await expect(page.locator(".sql-error")).toContainText("Stopped after 3 seconds");

  await page.getByRole("button", { name: /Reveal solution/ }).click();
  await box.fill(await page.locator("pre.diagram-source").innerText());
  await box.press("ControlOrMeta+Enter");
  await expect(page.locator(".sql-verdict")).toContainText("Correct");
});

test("a database design interview is scored and linked from its history", async ({ page }) => {
  await page.goto("/#/play");
  await page.getByRole("button", { name: "Start a database design interview" }).click();
  await expect(page).toHaveURL(/#\/db\/question\/[a-z0-9-]+\/mock$/);
  const url = page.url().replace("/mock", "");
  await expect(page.getByRole("button", { name: /Reveal/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Finish and see the answer" }).click();
  for (const group of await page.locator(".score-form fieldset").all())
    await group.getByLabel("1").check();
  await page.getByRole("button", { name: "Save score" }).click();
  await page.goto("/#/play");
  // The history has to survive being read back from storage.
  await page.reload();
  await page.getByRole("cell").getByRole("link").click();
  await expect(page).toHaveURL(url);
  await expect(page.getByRole("link", { name: "Report it on GitHub" })).toHaveAttribute(
    "href",
    /issues\/new\?title=Mistake/,
  );
});

test.describe("on a slow connection", () => {
  // The service worker would answer for the network and skip the delay.
  test.use({ serviceWorkers: "block" });

  test("the query stays editable while SQLite downloads", async ({ page }) => {
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route("**/*.wasm", async (route) => {
      await held;
      await route.continue();
    });
    await page.clock.install();
    await page.goto("/#/db/question/overdue-invoices");
    const box = page.getByRole("textbox", { name: "Your SQL" });

    await box.fill("SELEC 1");
    await page.getByRole("button", { name: "Run query" }).click();
    await page.clock.fastForward(30_000);
    await expect(page.getByText("still downloading")).toBeVisible();
    await box.fill("SELECT 1");
    release();

    // The result for the old text is dropped, and the new text runs.
    const run = page.getByRole("button", { name: "Run query" });
    await expect(run).toBeEnabled();
    await expect(page.getByText("still downloading")).toBeHidden();
    await expect(page.locator(".sql-error")).toBeHidden();
    await run.click();
    await expect(page.locator(".sql-verdict")).toContainText("Not the expected result");
  });
});

test("a DSA problem reveals its solution and is marked solved", async ({ page }) => {
  await page.goto("/#/chapter/1");
  await expect(page.getByRole("heading", { name: "How it works" })).toBeVisible();
  await page.getByRole("link", { name: "Solution: Contains Duplicate" }).click();
  await expect(page.getByRole("heading", { name: "Contains Duplicate" })).toBeVisible();
  await page.getByRole("button", { name: "Reveal all" }).click();
  await expect(page.getByText("def has_duplicate(nums):").first()).toBeVisible();
  await page.getByRole("button", { name: "Mark solved" }).click();

  // The tick on the practice list is the same one.
  await page.goto("/#/practice");
  await expect(
    page.getByRole("checkbox", { name: "Mark Contains Duplicate as solved" }),
  ).toBeChecked();
});

test("every worked DSA problem fits a phone screen", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  for (const slug of solvedSlugs) {
    await page.goto(`/#/question/${slug}`);
    await page.getByRole("button", { name: "Reveal all" }).click();
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width, slug).toBeLessThanOrEqual(390);
  }
});

test("a phone gets a compact header, a chapter list and one-row playback controls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#/");
  const list = page.getByRole("list", { name: "Chapters" });
  await expect(list.getByRole("link")).toHaveCount(22);
  await expect(page.getByRole("img", { name: "Topic roadmap" })).toBeHidden();
  expect((await page.locator("header.top").boundingBox())!.height).toBeLessThanOrEqual(100);

  await list.getByRole("link", { name: /^04 Search/ }).click();
  const play = await page.locator(".transport .play").first().boundingBox();
  const speed = await page.locator(".scrubber select").first().boundingBox();
  expect(Math.abs(play!.y - speed!.y)).toBeLessThan(5);
  expect(play!.height).toBeGreaterThanOrEqual(40);
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(390);
});
