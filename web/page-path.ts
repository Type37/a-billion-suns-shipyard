/// <reference types="vite/client" />
/*
 * Keeps the address bar on the page's own path, so a link copied out of it
 * unfurls to that page's preview card instead of the app's one card.
 *
 * The app itself only ever loads at its root: every per-page file the build
 * writes (see web/og-pages.ts) forwards the visitor there with the route in the
 * hash. Once it is running, this moves the address from
 *   .../a-billion-suns-shipyard/#/rules/jump
 * to
 *   .../a-billion-suns-shipyard/rules/jump/#/rules/jump
 * with history.replaceState. That is one document the whole time, so nothing
 * reloads, and the hash router never notices: it only reads the hash. A reload
 * or a pasted link hits the per-page file, which sends the hash straight back to
 * the root, so a reload stays on the page you were on.
 *
 * The cost is that the document's URL is no longer the app's root, so a
 * relative URL resolves against the page's path instead. Vite's own asset URLs
 * are unaffected (they resolve from import.meta.url), but a hand-written
 * "./ABS-2E-Quick-Reference.pdf" would not be. Those go through appUrl().
 *
 * Production builds only. The dev server has no per-page files, so a reload on
 * a moved address there would load the app from the wrong folder.
 */
import { OG_PAGES } from "./og-pages.ts";

/** The app's root URL, read before anything here has moved the address.
 *  The tests load fleet-sync.ts (which imports this) under Node, where there is
 *  no location; any URL does there, nothing reads it. */
export const APP_ROOT = new URL(".", typeof location === "undefined" ? "http://localhost/" : location.href).href;

/** A file shipped at the app's root (web/public/), whatever the address is. */
export function appUrl(rel: string): string {
  return new URL(rel.replace(/^\.\//, ""), APP_ROOT).href;
}

const PATHS = new Set(OG_PAGES.map((p) => p.path));

/**
 * The page path for a hash, or "" for the root. #/solo/<outfit id> has no file
 * of its own (an outfit lives in one browser), so the route is trimmed one
 * segment at a time until it reaches one that does: solo/.
 */
export function pagePathFor(hash: string): string {
  if (!hash.startsWith("#/")) return "";
  const parts = hash.slice(2).split(/[?#]/)[0]!.split("/").filter(Boolean);
  for (let n = parts.length; n > 0; n--) {
    const path = parts.slice(0, n).join("/");
    if (PATHS.has(path)) return path;
  }
  return "";
}

export function syncPagePath(): void {
  if (!import.meta.env.PROD) return;
  const path = pagePathFor(location.hash);
  const want = `${APP_ROOT}${path ? `${path}/` : ""}${location.hash}`;
  // history.state is passed through: an open dialog pushes { absModal: true }
  // (main.ts) and Back relies on finding it there.
  if (want !== location.href) history.replaceState(history.state, "", want);
}
