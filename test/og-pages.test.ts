import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { OG_PAGES, ogImageUrl, ogPageHtml, SITE_URL } from "../web/og-pages.ts";
import { pagePathFor } from "../web/page-path.ts";

// The per-page link-preview files (web/og-pages.ts). Nothing in the app reads
// these pictures, so a missing or wrongly sized one would only show up as a
// blank card in somebody's chat.

test("every page has a 1200x630 picture in web/public/og", () => {
  for (const p of OG_PAGES) {
    const file = new URL(`../web/public/og/${p.image}.png`, import.meta.url);
    const png = readFileSync(file);
    // IHDR: width and height are the two big-endian words at byte 16.
    assert.equal(png.readUInt32BE(16), 1200, `${p.image}.png width`);
    assert.equal(png.readUInt32BE(20), 630, `${p.image}.png height`);
  }
});

test("page paths are unique and need no escaping", () => {
  const paths = OG_PAGES.map((p) => p.path);
  assert.equal(new Set(paths).size, paths.length);
  for (const path of paths) assert.match(path, /^[a-z]+(\/[a-z]+)*$/);
});

test("a page file forwards to the app root at its own route", () => {
  for (const p of OG_PAGES) {
    const html = ogPageHtml(p);
    const up = "../".repeat(p.path.split("/").length);
    assert.ok(html.includes(`new URL("${up}", location.href)`), p.path);
    assert.ok(html.includes(`"#/${p.path}"`), p.path);
    assert.ok(html.includes(`<meta property="og:url" content="${SITE_URL}${p.path}/" />`), p.path);
    assert.ok(html.includes(`<meta property="og:image" content="${ogImageUrl(p)}" />`), p.path);
    assert.ok(!html.includes("·"), `${p.path} has a middot`);
  }
});

test("the address bar path for a hash", () => {
  assert.equal(pagePathFor("#/solo"), "solo");
  assert.equal(pagePathFor("#/rules/tactical/move"), "rules/tactical/move");
  // An outfit has no file of its own; it is trimmed to the page it sits on.
  assert.equal(pagePathFor("#/solo/abc123"), "solo");
  // Routes that only exist in one browser stay at the root.
  assert.equal(pagePathFor("#/list/abc123"), "");
  assert.equal(pagePathFor("#/play/abc123"), "");
  assert.equal(pagePathFor("#/"), "");
  assert.equal(pagePathFor(""), "");
  // A fleet share payload is not a route.
  assert.equal(pagePathFor("#z=abc"), "");
});
