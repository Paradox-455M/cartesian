/// <reference types="node" />
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import vercel from "./vercel.json" with { type: "json" };

/** Files from public/ that the app needs offline. */
const PUBLIC = [
  "apple-touch-icon.png",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable.png",
  "manifest.webmanifest",
];

/**
 * Writes sw.js from src/offline/sw.js, listing what to save on install: the page, styles, fonts
 * and every script reachable from the entry except the diagram library, which is saved when
 * first used.
 */
function serviceWorker(): Plugin {
  return {
    name: "service-worker",
    apply: "build",
    enforce: "post",
    generateBundle(_, bundle) {
      const scripts = new Set<string>();
      const visit = (file: string) => {
        const chunk = bundle[file];
        if (scripts.has(file) || chunk?.type !== "chunk") return;
        scripts.add(file);
        chunk.imports.forEach(visit);
        for (const next of chunk.dynamicImports) {
          const target = bundle[next];
          if (target?.type === "chunk" && target.facadeModuleId?.includes("node_modules/mermaid"))
            continue;
          visit(next);
        }
      };
      for (const file of Object.values(bundle))
        if (file.type === "chunk" && file.isEntry) visit(file.fileName);

      const built = Object.keys(bundle).filter((f) => /\.(html|css|woff2)$/.test(f));
      const files = [...built, ...scripts, ...PUBLIC].sort().map((f) => `/${f}`);
      const template = readFileSync("src/offline/sw.js", "utf8");

      // Anything that changes what is saved has to change the worker.
      const hash = createHash("sha256").update(template).update(files.join());
      const page = bundle["index.html"];
      if (page?.type === "asset") hash.update(page.source);
      for (const file of PUBLIC) hash.update(readFileSync(`public/${file}`));

      this.emitFile({
        type: "asset",
        fileName: "sw.js",
        source: template
          .replace("__VERSION__", hash.digest("hex").slice(0, 12))
          .replace("__FILES__", JSON.stringify(files)),
      });
    },
  };
}

export default defineConfig({
  // The preview server sends the live site's headers, so the browser tests run under its CSP.
  preview: {
    headers: Object.fromEntries(vercel.headers[0].headers.map((h) => [h.key, h.value])),
  },
  plugins: [react(), serviceWorker()],
});
