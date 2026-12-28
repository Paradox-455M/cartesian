// Draws the question diagrams to src/diagrams/svg/. Run `npm run diagrams` after changing one.
// `--all` redraws the existing ones too, for a new Mermaid version or new theme colours.
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { createServer } from "vite";

const OUT = "src/diagrams/svg";
const all = process.argv.includes("--all");

const server = await createServer({
  logLevel: "warn",
  optimizeDeps: { include: ["mermaid"] },
});
let browser;
try {
  await server.listen();
  const { diagramSources } = await server.ssrLoadModule("/src/diagrams/sources.ts");
  const { diagramKey } = await server.ssrLoadModule("/src/diagrams/key.ts");

  await mkdir(OUT, { recursive: true });
  const have = new Set(await readdir(OUT));
  const wanted = new Map(diagramSources.map((d) => [`${diagramKey(d.source, d.dark)}.svg`, d]));
  for (const file of have) if (!wanted.has(file)) await rm(`${OUT}/${file}`);
  const todo = [...wanted].filter(([file]) => all || !have.has(file));

  browser = await chromium.launch();
  const page = await browser.newPage();
  for (const dark of [false, true]) {
    await page.emulateMedia({ colorScheme: dark ? "dark" : "light" });
    await page.goto(server.resolvedUrls.local[0]);
    await page.waitForFunction(() =>
      getComputedStyle(document.documentElement).getPropertyValue("--sans"),
    );
    for (const [file, d] of todo.filter(([, d]) => d.dark === dark)) {
      const svg = await page.evaluate(
        async ({ source, id, dark }) => {
          const { draw } = await import("/src/diagrams/draw.ts");
          return draw(source, id, dark);
        },
        { source: d.source, id: `d${file.slice(0, -4)}`, dark },
      );
      await writeFile(`${OUT}/${file}`, `${svg}\n`);
    }
  }
  console.log(`${todo.length} drawn, ${wanted.size} in ${OUT}`);
} finally {
  await browser?.close();
  await server.close();
}
