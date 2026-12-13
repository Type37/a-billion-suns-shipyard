/*
 * One link-preview card per page.
 *
 * Link-preview crawlers (Discord, Slack, iMessage, Facebook, X) read the HTML
 * at a URL and never run its script, and they never see the hash either - the
 * hash is not sent to a server at all. So in a hash-routed app every link,
 * #/solo or #/rules/jump alike, unfurled to the one card in web/index.html.
 *
 * The fix is a real path per page. The build (ogPages() in vite.config.ts)
 * writes a small HTML file at each path below, e.g. dist/solo/index.html,
 * holding only that page's og:* and twitter:* tags plus one line of script
 * that sends a visitor on to the app at the matching hash. The app, in turn,
 * keeps the address bar on that path while you are on the page
 * (syncPagePath() in web/page-path.ts), so a link copied out of the address bar
 * is the one that unfurls to the right card.
 *
 * The path is the hash route with "#/" taken off, so a page's address reads the
 * same either way: #/rules/jump lives at rules/jump/. A route with no entry here
 * (a fleet, Play Mode, print setup: all of them only exist in one browser) stays
 * at the app's root, whose card is the one in web/index.html.
 *
 * Pictures are screenshots of the app itself, shot by scripts/og-pages-shot.py
 * into web/public/og/<image>.png. Bump OG_VERSION when they are reshot: the
 * chat apps re-host a preview image on their own proxy and key that cache on
 * the URL, so a new picture at an old URL keeps showing the old one for days.
 *
 * This file is imported by vite.config.ts and by the shot script under Node, so
 * it must not touch the DOM or import anything from the app.
 */

export const SITE_URL = "https://type37.github.io/a-billion-suns-shipyard/";
export const SITE_NAME = "A Billion Suns 2e Shipyard";
export const OG_VERSION = 1;

export interface OgPage {
  /** Path under the site root, no slashes at either end. Also the hash route. */
  path: string;
  /** og:title. Title Case. The site name travels separately as og:site_name. */
  title: string;
  description: string;
  /** web/public/og/<image>.png. Two paths showing the same screen share one. */
  image: string;
  /** og:image:alt: what the picture actually shows. */
  alt: string;
}

const RULES_DESC = "The phase rules of A Billion Suns, transcribed word for word from the rulebook, one page at a time.";

export const OG_PAGES: OgPage[] = [
  {
    path: "fleets",
    title: "Fleets",
    description: "Eight starter fleets across the three eras of A Billion Suns, each costed to exactly 300, ready to open, change and print.",
    image: "fleets",
    alt: "The Fleets screen: starter fleets for the Vyke, the Ordinate, Heavy Industries, Megamart, the Unity and Golem Mega-Systems, each at 300 credits",
  },
  {
    path: "ships",
    title: "Ship Compendium",
    description: "Every ship class in A Billion Suns in one table, with mass, thrust, silhouette, shields, weapons and cost, filtered by era, faction and mass.",
    image: "ships",
    alt: "The Ship Compendium: era, faction and mass filters over a table of Galactic Credit ships with their stats, weapons and cost",
  },
  {
    path: "spaceships",
    title: "Where to Get Spaceships",
    description: "Official models, STL files, printed miniatures, bases, mats and terrain for A Billion Suns, from the publisher and independent creators.",
    image: "spaceships",
    alt: "Where to Get Spaceships: the Official and STLs sections, with photos of painted fleets",
  },
  {
    path: "solo",
    title: "Junkspace Solo",
    description: "Track a Junkspace solo campaign: build an outfit of up to 5 ships, fly the games and pay back what you owe before time runs out.",
    image: "solo",
    alt: "A Junkspace outfit named Salvage Run: its ships and budget on the left, the stock ship classes on the right",
  },
  {
    path: "foundry",
    title: "Custom Rules",
    description: "Forge your own faction for A Billion Suns, with its own ships, weapons, personnel and rules, then share it as a file.",
    image: "foundry",
    alt: "The Custom Rules screen listing three custom factions, the Posthuman Republic, the Covenant and the UNSC",
  },
  {
    path: "learn",
    title: "Learn to Play",
    description: "Learn A Billion Suns from the three eras up, with Mike Hutchinson's own learn-to-play video.",
    image: "learn",
    alt: "Learn to Play: the guide's tabs above Mike Hutchinson's learn-to-play video",
  },
  {
    path: "learn/eras",
    title: "Learn to Play",
    description: "Learn A Billion Suns from the three eras up, with Mike Hutchinson's own learn-to-play video.",
    image: "learn",
    alt: "Learn to Play: the guide's tabs above Mike Hutchinson's learn-to-play video",
  },
  {
    path: "learn/prepare",
    title: "Getting Prepared",
    description: "What you need to play A Billion Suns, from dice and tokens to spaceship miniatures of any scale.",
    image: "learn-prepare",
    alt: "The Getting Prepared page of Learn to Play",
  },
  {
    path: "rules",
    title: "The Command Phase",
    description: RULES_DESC,
    image: "rules-command",
    alt: "The Command Phase page of the rules",
  },
  {
    path: "rules/command",
    title: "The Command Phase",
    description: RULES_DESC,
    image: "rules-command",
    alt: "The Command Phase page of the rules",
  },
  {
    path: "rules/jump",
    title: "The Jump Phase",
    description: RULES_DESC,
    image: "rules-jump",
    alt: "The Jump Phase page of the rules",
  },
  {
    path: "rules/tactical",
    title: "The Tactical Phase",
    description: RULES_DESC,
    image: "rules-tactical",
    alt: "The Tactical Phase page of the rules, on Drag to Select a battlegroup",
  },
  {
    path: "rules/tactical/select",
    title: "Drag to Select a Battlegroup",
    description: RULES_DESC,
    image: "rules-tactical",
    alt: "The Tactical Phase page of the rules, on Drag to Select a battlegroup",
  },
  {
    path: "rules/tactical/move",
    title: "The Movement Step",
    description: RULES_DESC,
    image: "rules-tactical-move",
    alt: "The Movement Step page of the Tactical Phase rules",
  },
  {
    path: "rules/tactical/passive",
    title: "The Passive Attacks Step",
    description: RULES_DESC,
    image: "rules-tactical-passive",
    alt: "The Passive Attacks Step page of the Tactical Phase rules",
  },
  {
    path: "rules/tactical/action",
    title: "The Action Step",
    description: RULES_DESC,
    image: "rules-tactical-action",
    alt: "The Action Step page of the Tactical Phase rules",
  },
  {
    path: "rules/end",
    title: "The End Phase",
    description: RULES_DESC,
    image: "rules-end",
    alt: "The End Phase page of the rules",
  },
];

/** Absolute URL of a page's preview picture, cache-busted. */
export function ogImageUrl(p: OgPage): string {
  return `${SITE_URL}og/${p.image}.png?v=${OG_VERSION}`;
}

const esc = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * The HTML written at <path>/index.html.
 *
 * Script, not <meta http-equiv="refresh">: some crawlers follow a meta refresh
 * and would read the app's own head instead of this one, which is the whole
 * problem this file exists to solve. location.replace so Back skips this hop.
 *
 * A hash on the way in wins over the page's own route. A reload of
 * rules/jump/#/rules/jump lands here, and so does any hash the app put on this
 * path, so passing it through is what keeps a reload on the page you were on.
 */
export function ogPageHtml(p: OgPage): string {
  const url = `${SITE_URL}${p.path}/`;
  const img = ogImageUrl(p);
  const up = "../".repeat(p.path.split("/").length);
  const title = `${p.title} - ${SITE_NAME}`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(p.description)}" />
<link rel="canonical" href="${url}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="${esc(SITE_NAME)}" />
<meta property="og:title" content="${esc(p.title)}" />
<meta property="og:description" content="${esc(p.description)}" />
<meta property="og:url" content="${url}" />
<meta property="og:image" content="${img}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:type" content="image/png" />
<meta property="og:image:alt" content="${esc(p.alt)}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(p.title)}" />
<meta name="twitter:description" content="${esc(p.description)}" />
<meta name="twitter:image" content="${img}" />
<script>location.replace(new URL("${up}", location.href).href + (location.hash || "#/${p.path}"));</script>
</head>
<body>
<noscript><a href="${up}#/${p.path}">${esc(title)}</a></noscript>
</body>
</html>
`;
}
