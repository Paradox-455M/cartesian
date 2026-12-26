import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import vercel from "./vercel.json";

/** Script files the app itself uses: everything reachable from the entry without the diagram library. */
const appFiles = new Set<string>();

function findAppFiles(): Plugin {
  return {
    name: "find-app-files",
    generateBundle(_, bundle) {
      const visit = (file: string) => {
        const chunk = bundle[file];
        if (appFiles.has(file) || chunk?.type !== "chunk") return;
        appFiles.add(file);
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
    },
  };
}

export default defineConfig({
  // The preview server sends the live site's headers, so the browser tests run under its CSP.
  preview: {
    headers: Object.fromEntries(vercel.headers[0].headers.map((h) => [h.key, h.value])),
  },
  plugins: [
    react(),
    findAppFiles(),
    VitePWA({
      // No reload prompt: a new worker takes over once the old pages are closed.
      registerType: "prompt",
      // An external file, because the CSP allows no inline scripts.
      injectRegister: "script-defer",
      manifest: {
        name: "Algo Playback",
        short_name: "Playback",
        description: "Learn algorithms and software design by stepping through them.",
        start_url: "/",
        display: "standalone",
        background_color: "#1d1f24",
        theme_color: "#1d1f24",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{html,js,css,woff2,png}"],
        globIgnores: ["og.png"],
        // Save the app's own files now; diagram files are saved when first used.
        manifestTransforms: [
          (entries) => ({
            manifest: entries.filter(
              (e) => !e.url.startsWith("assets/") || !e.url.endsWith(".js") || appFiles.has(e.url),
            ),
            warnings: [],
          }),
        ],
        clientsClaim: true,
        // Pages come from the network when there is one, so a deploy shows up at once.
        navigateFallback: null,
        directoryIndex: null,
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.mode === "navigate",
            handler: "NetworkFirst",
            options: {
              cacheName: "pages",
              networkTimeoutSeconds: 4,
              precacheFallback: { fallbackURL: "index.html" },
            },
          },
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith("/assets/"),
            handler: "CacheFirst",
            options: { cacheName: "assets", expiration: { maxEntries: 300 } },
          },
        ],
      },
    }),
  ],
});
