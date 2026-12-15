// The emblem image library. Every image dropped into web/emblems/ is discovered
// at build time, hashed by Vite, and offered in the picker. Sub-folders become
// categories; loose files sit under "General".

import { escapeHtml } from "./format.ts";
import { icon } from "./icons.ts";

const urls = import.meta.glob("./emblems/**/*.{png,jpg,jpeg,svg,webp,PNG,JPG,JPEG,SVG}", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

// NO THUMBNAILS. The picker grid draws the full-size original, same as every
// other place an emblem lands.
//
// There was a parallel web/emblem-thumbs/ tree of downscaled WebP copies here,
// built by scripts/make-emblem-thumbs.py, and on paper it was the right call:
// the originals are full-size artwork (1024px is typical, 2000px happens), the
// grid draws them in a ~95px tile, and the thumbnails took the library modal
// from 9.7MB of image data to 1.3MB.
//
// It was rejected on how it looked. A downscaled-then-upscaled WebP of a hard-
// edged vector-style mark is mush on a 2x display: the picker is where you
// choose between 240 marks, so it is the one place the art has to be legible,
// and it was the one place showing the worst copy of it. Weight is a cost worth
// paying for that; a soft, artefacty grid is not. The tiles stay lazy-loaded
// below the fold, which is what actually keeps the modal quick to open.
//
// scripts/make-emblem-thumbs.py and web/emblem-thumbs/ are deleted with this.

// Nothing measures a mark's lightness any more. The light list existed to give
// near-white cut-outs a black tile so they did not vanish on white paper - that
// tile is gone with every other emblem ground (see emblemView in render.ts), and
// the round frame's hairline ring is what tells you where a white mark is now.
// scripts/find-light-emblems.py and emblem-thumbs/light.json are dead with it.

export interface LibraryIcon {
  /** Stable id: the path relative to web/emblems, e.g. "vg/WF/foo.png". */
  id: string;
  /** Hashed, build-safe URL to the asset. */
  url: string;
  category: string;
  label: string;
  /** Extra search terms describing what the mark depicts. */
  keywords: string[];
}

function titleCase(s: string): string {
  return s.replace(/[_\-.]+/g, " ").replace(/\s+/g, " ").trim();
}

// Source filenames carry a lot of noise ("HINF_-_Emblem_icon_-_Phoenix.png",
// "Icon_Zap.png", "UI_Role_Anchor.png"). Strip the boilerplate so the label is
// the thing itself - which is what search matches on and what reads in the grid.
function cleanLabel(fileNoExt: string): string {
  let s = fileNoExt;
  // "HINF_-_Emblem_icon_-_Phoenix" and "HINF_Griffin_Emblem" are both Halo files.
  s = s.replace(/^HINF[\s_-]*-?[\s_-]*Emblem[\s_-]*icon[\s_-]*-?[\s_-]*/i, "");
  s = s.replace(/^HINF[\s_-]+/i, "");
  s = s.replace(/^UI[\s_-]+Role[\s_-]+/i, "");
  s = s.replace(/^(Icon|Emblem|Sigil|Logo)[\s_-]+/i, "");
  s = s.replace(/[\s_-]+(Recreated|Logo|Icon|Emblem)$/i, "");
  // Split camelCase into words ("FactionSigilBusiness" -> "Faction Sigil
  // Business"). Only on a lower/digit -> upper boundary, so ALLCAPS acronyms
  // (NAVLOGCOM, BHM, AAPIH) survive intact.
  s = s.replace(/([a-z0-9])([A-Z])/g, "$1 $2");
  // An acronym running straight into a word ("PACLogo", "UNSCNavy") splits on
  // the last capital, which the rule above cannot see because both are upper.
  s = s.replace(/([A-Z]{2,})([A-Z][a-z])/g, "$1 $2");
  const out = titleCase(s);
  return out || titleCase(fileNoExt);
}

// Search keywords. The filenames are the names the ARTIST gave these marks
// ("Kaleidoblades", "Signum Bronze", "pfp (16)", "Cytclone"), which is almost
// never what someone types into the box. They search for what the mark DEPICTS -
// skull, eagle, wings, money - so the label alone makes most searches fail.
//
// Two layers. Every icon inherits its folder's keywords, and any icon whose
// filename matches a pattern below picks up that pattern's keywords too.
const FOLDER_KEYWORDS: Record<string, string[]> = {
  Patterns: ["pattern", "floral", "flower", "geometric", "kaleidoscope", "ornament", "decorative"],
  authoritarian: ["authority", "regime", "empire", "fascist", "state", "control", "order"],
  corpo: ["corporate", "company", "business", "brand", "megacorp", "industry"],
  "eclipse-phase": ["eclipse phase", "transhuman", "hypercorp", "faction", "corporate", "megacorp", "posthuman"],
  warframe: ["warframe", "faction", "sigil", "space ninja", "corpus", "grineer", "orokin", "sentient", "tenno", "zariman", "infested", "kuva", "entrati", "syndicate"],
  faith: ["religion", "religious", "church", "cross", "holy", "sacred", "cult", "temple"],
  glitch: ["glitch", "hack", "cyber", "netrun", "digital", "corrupt", "static", "data"],
  hexagons: ["hexagon", "hex", "geometric", "tech", "grid", "network"],
  history: ["history", "historical", "old", "vintage", "classic", "heritage"],
  lucre: ["money", "wealth", "rich", "credits", "cash", "profit", "finance", "business", "corporate", "greed"],
  military: ["military", "army", "navy", "war", "combat", "rank", "insignia", "service", "soldier", "unsc"],
  nonhuman: ["alien", "xeno", "nonhuman", "non-human", "creature", "covenant", "banished", "strange"],
  skull: ["skull", "death", "bone", "pirate", "danger", "dead", "skeleton", "poison"],
  steel: ["steel", "metal", "iron", "industrial", "rebel", "resistance", "armour", "armor"],
  General: [],
};

// Matched against the raw filename, so artist naming and franchise prefixes both
// work as hooks. Keep these about what the mark LOOKS like.
const KEYWORD_RULES: Array<[RegExp, string[]]> = [
  // Cut one per file from Warframe's GasDecalIconSheetA (December 2026): the
  // Corpus Gas City wall stencils. The sheet's Corpus-script captions were
  // left off; the marks are the glyphs alone.
  [/gas.?city/i, ["corpus", "gas city", "stencil", "letter", "industrial"]],
  [/skull|ghoulie|jolly.?roger|nightmare|reaper|bone/i, ["skull", "death", "bone", "pirate"]],
  [/jolly.?roger|pirate|pmc|raider|corsair/i, ["pirate", "outlaw", "raider", "mercenary"]],
  [/phoenix|firebird/i, ["phoenix", "bird", "fire", "wings", "rebirth"]],
  [/griffin|dragon|unicorn|draco|fangs|beast|wolf|serpent/i, ["beast", "creature", "animal", "monster", "myth"]],
  [/eagle|falcon|hawk|raven|wing|winged|arrowfall|sabre/i, ["bird", "wings", "flight", "eagle", "raptor"]],
  [/star|stellar|solar|sol|astral|celestial|nova|empyrean/i, ["star", "space", "cosmic", "celestial", "sun"]],
  [/planet|world|earth|orbital|planetary|azimuth|cartograph/i, ["planet", "world", "orbit", "space", "globe"]],
  [/crown|crowned|king|royal|imperial|monarch/i, ["crown", "king", "royal", "monarch", "empire"]],
  [/cross|chapel|templar|illuminati|liturg|prelate/i, ["cross", "religion", "faith", "holy", "order"]],
  [/atom|atomic|radioactive|nuclear|hazard|toxic/i, ["atomic", "nuclear", "radiation", "hazard", "danger"]],
  [/hex|hexan|honeycomb|traxus/i, ["hexagon", "hex", "geometric", "tech"]],
  [/zap|bolt|volt|electric|lightning|thunder|storm/i, ["lightning", "bolt", "electric", "energy", "power"]],
  [/eye|oracle|watch|seer|vision|scan|search/i, ["eye", "watch", "vision", "surveillance", "see"]],
  [/anchor|navy|naval|fleet|navlogcom|unsc|marine/i, ["navy", "naval", "fleet", "anchor", "ship"]],
  [/shield|aegis|guard|protect|defen[cs]e|phalanx|bulwark/i, ["shield", "defence", "defense", "guard", "protection"]],
  [/sword|blade|kaleidoblade|spear|lance|axe|knife/i, ["sword", "blade", "weapon", "melee"]],
  [/gear|cog|machine|mech|industr|forge|factory|systems/i, ["gear", "machine", "industrial", "tech", "engineering"]],
  [/arrow|arrowdwn|vector|trivector|delta|point/i, ["arrow", "direction", "vector", "point"]],
  [/flower|floral|rose|clover|petal|bloom|awakening/i, ["flower", "floral", "plant", "nature", "bloom"]],
  [/butterfly|moth|insect|bee|bees|spider/i, ["insect", "bug", "butterfly", "nature"]],
  [/diamond|gem|crystal|prisma|jewel|opulent/i, ["diamond", "gem", "crystal", "jewel", "precious"]],
  [/gold|silver|bronze|platinum|onyx|signum|medal|rank/i, ["medal", "rank", "award", "metal", "insignia"]],
  [/business|lucre|money|credit|market|megamart|fund|bank/i, ["money", "business", "corporate", "wealth", "finance"]],
  [/infinity|loop|recursive|spiral|oscillation|manifold/i, ["infinity", "loop", "spiral", "abstract"]],
  [/citadel|fortress|castle|tower|keystone|foundation/i, ["fortress", "castle", "building", "structure", "stronghold"]],
  [/flame|fire|burn|ember|blaze|ashrisen/i, ["fire", "flame", "burn", "heat"]],
  [/ice|frost|snow|glacier|cryo/i, ["ice", "frost", "cold", "snow"]],
  [/covenant|banished|grineer|chosen|siqtar|zeta|otherworld/i, ["alien", "xeno", "nonhuman", "creature"]],
  [/union|alliance|coalition|assembl|guild|council/i, ["union", "alliance", "group", "collective", "organisation"]],
  [/chess|chesspiece|game|play|trailer/i, ["chess", "game", "strategy", "piece"]],
  [/recycle|arrows|renew|earth.?day|green/i, ["recycle", "renewal", "environment", "green", "cycle"]],
  [/net(run|work)|decipher|signal|query|data|algorithm|match/i, ["network", "data", "signal", "code", "computing"]],
  // Terms an audit found returning nothing at all.
  [/warship|frigate|cruiser|destroyer|dreadnought|battle|combat|assault/i, ["warship", "battle", "combat", "military", "fleet"]],
  [/rocket|missile|torpedo|launch|thrust|engine|propuls/i, ["rocket", "missile", "engine", "launch", "thrust"]],
  [/imperial|empire|imperium|throne|regal|sovereign|dominion/i, ["imperial", "empire", "throne", "authority", "rule"]],
  [/wolf|hound|fang|claw|predator|hunt/i, ["wolf", "predator", "hunter", "animal", "beast"]],
  [/mining|miner|drill|excav|quarry|extract|foundry|smelt/i, ["mining", "drill", "industry", "extraction", "labour"]],
  [/trade|merchant|cargo|freight|haul|market|commerce|logistic/i, ["trade", "cargo", "merchant", "shipping", "commerce"]],
];

/** Every keyword that should find this icon. */
function keywordsFor(file: string, category: string, label: string): string[] {
  const set = new Set<string>(FOLDER_KEYWORDS[category] ?? []);
  for (const [pattern, words] of KEYWORD_RULES) {
    if (pattern.test(file) || pattern.test(label)) for (const w of words) set.add(w);
  }
  return [...set];
}

export const ICON_LIBRARY: LibraryIcon[] = Object.entries(urls)
  .map(([path, url]) => {
    const rel = path.replace(/^\.\/emblems\//, "");
    const parts = rel.split("/");
    const category = parts.length > 1 ? (parts[0] ?? "General") : "General";
    const file = parts[parts.length - 1] ?? rel;
    const label = cleanLabel(file.replace(/\.[^.]+$/, ""));
    return { id: rel, url, category, label, keywords: keywordsFor(file, category, label) };
  })
  .sort((a, b) => a.category.localeCompare(b.category) || a.label.localeCompare(b.label));

// One lowercase haystack per icon, built once at module load rather than on
// every keystroke. Search re-runs on each character typed, and the grid is
// rebuilt wholesale each time, so this has to stay off the hot path.
const HAYSTACK = new Map<string, string>(
  ICON_LIBRARY.map((i) => [
    i.id,
    [i.label, categoryLabel(i.category), i.category, ...i.keywords].join(" ").toLowerCase(),
  ]),
);

const BY_ID = new Map(ICON_LIBRARY.map((i) => [i.id, i]));

/** Resolve a stored library id to its current hashed URL, or undefined. */
export function libraryUrl(id: string | undefined): string | undefined {
  return id ? BY_ID.get(id)?.url : undefined;
}

/** A human label for a category folder (the folders are the emblem sub-folders). */
export function categoryLabel(cat: string): string {
  const overrides: Record<string, string> = {
    abs: "A Billion Suns",
    vg: "Video Games",
    General: "General",
    corpo: "Corporate",
    "eclipse-phase": "Eclipse Phase",
    warframe: "Warframe",
    lucre: "Wealth",
    nonhuman: "Non-Human",
    glitch: "Glitch",
    steel: "Steel",
    faith: "Faith",
    hexagons: "Hexagons",
    Patterns: "Patterns",
    authoritarian: "Authoritarian",
  };
  if (overrides[cat]) return overrides[cat]!;
  // Title-case a plain folder name: "alien" -> "Alien", "authoritarian" -> "Authoritarian".
  return cat.charAt(0).toUpperCase() + cat.slice(1);
}

/** A random library icon id (Math.random is fine in app code). */
export function randomIconId(): string | undefined {
  if (ICON_LIBRARY.length === 0) return undefined;
  return ICON_LIBRARY[Math.floor(Math.random() * ICON_LIBRARY.length)]!.id;
}

/** One flat, sorted grid of every icon (no category headers), for embedding.
 * Each tile carries its origin folder as data-cat so styling can treat sets
 * differently (e.g. keep the colour on the "vg" insignia). */
/** Tiles rendered per page. Roughly three screens' worth at the modal's width. */
export const LIB_PAGE = 72;

/**
 * Does this mark match the query? Every word must match somewhere, so "red
 * skull" narrows rather than widens. A trailing "s" is also tried bare, because
 * "skulls" returning nothing while "skull" returns eleven reads as broken.
 */
function matchesQuery(i: LibraryIcon, terms: string[]): boolean {
  if (terms.length === 0) return true;
  const hay = HAYSTACK.get(i.id) ?? "";
  return terms.every((t) => hay.includes(t) || (t.length > 3 && t.endsWith("s") && hay.includes(t.slice(0, -1))));
}

/** Split a raw query into search terms. */
export function queryTerms(query?: string): string[] {
  const q = (query ?? "").trim().toLowerCase();
  return q ? q.split(/\s+/) : [];
}

/**
 * `n` random library ids, none of them in `exclude`. The picker opens on three
 * of these and "3 More" adds three at a time (see iconPickGrid). Drawn once, in
 * the action that opens the dialog or asks for more, and kept in the modal
 * state, so a repaint never reshuffles what is on screen.
 */
export function randomIconIds(n: number, exclude: readonly string[] = []): string[] {
  const skip = new Set(exclude);
  const pool = ICON_LIBRARY.filter((i) => !skip.has(i.id)).map((i) => i.id);
  const out: string[] = [];
  while (out.length < n && pool.length) {
    out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]!);
  }
  return out;
}

/** How many marks the library holds, so "3 More" can go once all are out. */
export const LIBRARY_SIZE = ICON_LIBRARY.length;

// No caption under the tile. You pick a sigil by looking at it, and 253 raw
// asset filenames printed under 253 thumbnails is what was actually making the
// grid hard to read. The name is still carried on `title` and `aria-label`, so
// it is there on hover, there for a screen reader, and still what the search
// matches against - it just isn't set in type under every tile. Intrinsic
// width/height plus lazy/async decoding keep the grid from reflowing as images
// arrive.
function libTile(i: LibraryIcon, actLib: string, currentLib: string | undefined, eager: boolean): string {
  return `<button class="lib-icon ${currentLib === i.id ? "selected" : ""}" data-cat="${escapeHtml(i.category)}" data-action="${actLib}" data-lib="${escapeHtml(i.id)}" title="${escapeHtml(i.label)}" aria-pressed="${currentLib === i.id}" aria-label="${escapeHtml(i.label)}"><img loading="${eager ? "eager" : "lazy"}" decoding="async" width="64" height="64" src="${i.url}" alt="" /></button>`;
}

/**
 * Progressive disclosure, the picker's opening state (Jet, December 2026:
 * "it should show you 3 icons at random, with two buttons: one for '3 more'
 * and one for 'show all'"). With 290 marks, the full grid opened as a wall to
 * scroll through; three is a choice you can actually make at a glance. Search
 * still reaches the whole library, and Show All drops into the full grid.
 */
export function iconPickGrid(actLib: string, currentLib: string | undefined, picks: readonly string[]): string {
  const items = picks
    .map((id) => BY_ID.get(id))
    .filter((i): i is LibraryIcon => !!i)
    .map((i) => libTile(i, actLib, currentLib, true))
    .join("");
  const more =
    picks.length < LIBRARY_SIZE
      ? `<cds-button kind="tertiary" size="lg" data-action="emblem-lib-three">3 More</cds-button>`
      : "";
  return `<div class="lib-grid lib-grid-blob">${items}</div>
    <div class="lib-reveal">${more}<cds-button kind="tertiary" size="lg" data-action="emblem-lib-all">Show All</cds-button></div>`;
}

export function iconLibraryGrid(
  actLib: string,
  currentLib?: string,
  query?: string,
  shown: number = LIB_PAGE,
): string {
  const terms = queryTerms(query);
  const matches = ICON_LIBRARY.filter((i) => matchesQuery(i, terms));
  // Only the first `shown` are built. The rest arrive as the sentinel below
  // scrolls into view (see main.ts), which keeps the modal instant to open and
  // keeps the images near enough to the viewport that lazy loading fetches them.
  const remaining = Math.max(0, matches.length - shown);
  // The first rows load eagerly. `loading="lazy"` only fetches what is near the
  // viewport, and the grid can legitimately open below the fold (a short window,
  // or the colour rows pushing it down), in which case nothing loads at all and
  // the picker shows an empty checkerboard until you scroll. Twenty-four
  // full-size marks is the price of the picker always opening onto actual
  // sigils; everything past them waits for the scroll.
  const EAGER = 24;
  const items = matches
    .slice(0, shown)
    .map((i, n) => libTile(i, actLib, currentLib, n < EAGER))
    .join("");
  // With no folder filter there is only one way to miss, so there is only one
  // thing left to say. The old copy named the folder it had searched and offered
  // to search the rest, which was the right answer to a question nobody can ask
  // now.
  if (!items) return `<p class="muted">No sigils match that search.</p>`;
  // A real button, not a bare sentinel. The scroll observer in main.ts loads the
  // next page automatically when this comes into view, but an observer inside a
  // short modal scroller is not something to bet the feature on - and a button
  // says plainly that there is more, which a silent gap does not.
  const more = remaining
    ? `<button class="lib-more" data-lib-more data-action="emblem-lib-more">${icon("plus", 14)}<span class="lib-more-count">Show ${remaining} more</span></button>`
    : "";
  return `<div class="lib-grid lib-grid-blob">${items}</div>${more}`;
}



/** Look up a library icon by its stored id. */
export function libraryIcon(id: string | undefined): LibraryIcon | undefined {
  return id ? BY_ID.get(id) : undefined;
}
