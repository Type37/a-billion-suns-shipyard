import { defineConfig, type Plugin } from "vite";
import { OG_PAGES, ogPageHtml } from "./web/og-pages.ts";

/* One small HTML file per page, carrying that page's link-preview tags and
   forwarding a visitor into the app. The why is at the top of web/og-pages.ts.
   Build only: the dev server has no use for them, and the app only moves the
   address bar onto these paths in a production build (web/page-path.ts). */
function ogPages(): Plugin {
  return {
    name: "abs-og-pages",
    apply: "build",
    generateBundle() {
      for (const p of OG_PAGES) {
        this.emitFile({ type: "asset", fileName: `${p.path}/index.html`, source: ogPageHtml(p) });
      }
    },
  };
}

export default defineConfig({
  root: "web",
  // Relative asset paths so the build works from any subpath (e.g. GitHub
  // Pages serves this from /<repo-name>/, not the domain root).
  base: "./",
  plugins: [ogPages()],
  server: {
    port: 5731,
    strictPort: true,
  },
  build: {
    outDir: "../dist",
    emptyOutDir: true,
  },
});
