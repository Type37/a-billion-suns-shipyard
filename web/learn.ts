// Learn to Play, and the rules walkthrough.
//
// Two separate places sharing this file and its layout:
//
//   #/learn   Pick an era, Getting prepared.   What the game is, what you need.
//   #/rules   Command, Jump, Tactical, End.    One page per phase of a round.
//
// They were one six-tab route and that was wrong. The first two pages are read
// once, by somebody deciding whether to play; the last four are opened mid-game
// to settle an argument. Different jobs, different audiences at different
// moments, and a link somebody shares should say which of the two it is.
//
// Where the tab bar sits is decided by viewport, not by taste. On a phone the
// reliable one-thumb zone is the bottom third of the screen, and it shrinks as
// screens grow, so the tabs are fixed to the bottom. On a desktop there is no
// thumb, pointer travel is uniform, and a long reading page conventionally
// carries its chapter nav above the text, so they sit in the header. Same
// markup either way, moved by media query.
//
// EVERYTHING ON THESE PAGES IS SOMEBODY ELSE'S WORDS.
//
// Two sources, and no third:
//
//   1. The rulebook ("ABS 2E Layouts 7.pdf"), transcribed verbatim, with its
//      page number in the comment above each call. This includes the "why this
//      is cool" passages - those are the book's own designer notes, sidebars
//      and fiction, NOT our summary of why a rule is clever. There is no page
//      citation printed on screen; the reader knows what they are reading.
//
//   2. The era pitches on the first page, and the note under them saying what
//      this guide is and is not, which are the author's own finished copy for
//      this app, supplied as-is - capitals and all.
//
// Do not add explanatory prose. Every line of "this is the interesting bit"
// and "the short version is" got written into this file once and cut again,
// and rightly: it padded the page with a paraphrase sitting next to the real
// rule it was paraphrasing, and it restated things the diagram directly above
// it was already showing. If a rule needs an introduction, the book wrote one.

// massGlyphs, not ruleText: every string of prose on this page is an HTML
// literal in this file, with its own <b> tags and typographic entities, and
// ruleText would escape both. See massGlyphs' own note on when each applies.
import { escapeHtml, massGlyphs } from "./format.ts";
import { icon } from "./icons.ts";
import { learnDiagram } from "./diagrams.ts";
import type { AppState } from "./state.ts";

export interface LearnTab {
  id: string;
  /** Full section heading, used on the page and in the desktop tab strip. */
  label: string;
  /** Two words at most: the bottom bar on a 375px phone has six of these. */
  short: string;
  ico: string;
}

/**
 * Where the book is sold. Named because it is now cited twice - once in the
 * scope note at the top of the first page, once on the CTA at the end of the
 * last - and a dead link in one of the two places would be worse than a dead
 * link in both.
 *
 * Osprey's own product page for the second edition (December 2026, Jet: "that
 * should be the link to buy the book"). It was Planet Smasher's game page,
 * which is about the game and only links onward to shops. The home screen's
 * "Get the rulebook" panel imports this so the two cannot drift apart.
 */
export const BUY_URL = "https://www.ospreypublishing.com/uk/billion-suns-second-edition-9781472871756/";

/**
 * Mike Hutchinson's own learn-to-play video, embedded at the top of the first
 * page. youtube-nocookie so watching the page sets no YouTube cookies until
 * somebody presses play.
 */
const LEARN_VIDEO = `
  <section class="ltp-video" aria-labelledby="ltp-video-h">
    <h2 class="ltp-video-title" id="ltp-video-h">Watch a learn-to-play by game creator MIKE HUTCHINSON!</h2>
    <div class="ltp-video-frame">
      <iframe src="https://www.youtube-nocookie.com/embed/TLf5zdUK9w0" title="A Billion Suns learn to play by Mike Hutchinson"
        loading="lazy" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
    </div>
  </section>`;

/** Ids are URL surface: see LEARN_TAB_IDS / RULES_TAB_IDS in state.ts. */
export const LEARN_TABS: LearnTab[] = [
  { id: "eras", label: "Pick an era", short: "Eras", ico: "logo" },
  { id: "prepare", label: "Getting prepared", short: "Prepare", ico: "wrench" },
];

export const RULES_TABS: LearnTab[] = [
  { id: "command", label: "Command Phase", short: "Command", ico: "cmd-delta" },
  { id: "jump", label: "Jump Phase", short: "Jump", ico: "shuffle" },
  { id: "tactical", label: "Tactical Phase", short: "Tactical", ico: "arc-primary" },
  { id: "end", label: "End Phase", short: "End", ico: "flag" },
];

/**
 * A "why this is cool" passage.
 *
 * It is the BOOK talking, every time - a designer's note, a sidebar, or one of
 * the fiction vignettes that head the rules chapters. It used to be us, in a
 * bordered box with a "WHY THIS IS COOL" label over it, explaining to the
 * reader why the rule they had just read was clever. That is the single worst
 * thing a page like this can do, and it was doing it nineteen times.
 *
 * So: no box, no label, no heading. Italic serif prose, run into the page like
 * any other paragraph, which is the same treatment faction taglines get
 * elsewhere in the app - serif italic already reads as "somebody is talking to
 * you" and sans reads as "this is the rule".
 */
const cool = (body: string): string => `<div class="ltp-cool">${body}</div>`;

/**
 * A block of rulebook text, marked as quoted.
 *
 * It used to print "A Billion Suns 2E, p.12" under every block. Thirty-odd of
 * those down one page read as a bibliography rather than a rulebook, and the
 * reader already knows what they are reading. The page number still matters to
 * whoever maintains this file, so it stays as the `// p.12, verbatim.` comment
 * above each call - which is where it was always written anyway.
 */
const quote = (body: string): string => `
  <blockquote class="ltp-quote">${body}</blockquote>`;

const h = (level: 2 | 3 | 4, text: string, cls = ""): string =>
  `<h${level} class="ltp-h${level} ${cls}">${text}</h${level}>`;

const p = (text: string): string => `<p class="ltp-p">${massGlyphs(text)}</p>`;

const ul = (items: string[], cls = ""): string =>
  `<ul class="ltp-list ${cls}">${items.map((i) => `<li>${massGlyphs(i)}</li>`).join("")}</ul>`;

const ol = (items: string[]): string =>
  `<ol class="ltp-list ltp-list-num">${items.map((i) => `<li>${massGlyphs(i)}</li>`).join("")}</ol>`;

/**
 * THE ONE PLACE ON THESE PAGES THAT IS NOT THE BOOK TALKING, and it exists
 * because of a hole the verbatim rule left. "Unit" and "ship" are the two most
 * used nouns in the game and the rulebook never stops to define either - it
 * defines them by use, over sixty pages, which works for somebody reading sixty
 * pages and not for somebody reading eight. On these pages the two words are
 * used ninety times, and a reader who has not worked out that a unit is up to
 * three ships cannot parse a single sentence of the Tactical Phase.
 *
 * Everything here is drawn from rules that ARE quoted on these pages (unit
 * coherence, one action per unit, the Mass 3 limit from fleet building, the
 * battlegroup's lifetime) - it is a summary of the book, not an addition to it.
 *
 * These three used to be a bordered <dl> at the top of Drag to Select, and that
 * was the wrong shape for them twice over: it was a wall of definitions before
 * the rule they serve, on ONE of the six pages, so a reader who arrived at the
 * Movement Step from a shared link never saw it. A definition you can ask for
 * where you are already reading beats a definition you had to have read
 * earlier, so they became hover/focus notes on the word itself - see glossify()
 * below for where they land.
 */
const GLOSSARY: [string, string][] = [
  // "Ships are what you move, and what takes damage" was the first wording, and
  // it was loose in the half that matters. An attack is aimed at a UNIT - you
  // roll to hit against the unit's Silhouette and its controller rolls the
  // saves - and then the undeflected hits are assigned to individual ships
  // inside it, one at a time, against each ship's own HP (p.46). So a unit is
  // what gets shot at and a ship is what is damaged and destroyed, which is
  // exactly the distinction somebody reading a glossary needs.
  [
    "ship",
    "One miniature, with its own Mass, Thrust, HP, weapons and arcs of fire. Ships are what you move, one at a time. An attack targets the whole unit, but every hit that gets through is assigned to one ship, comes off that ship&rsquo;s HP, and destroys that ship at 0.",
  ],
  [
    "unit",
    "One to three ships, grouped when the fleet is built (or when they are requisitioned mid-game) and kept together from then on. A unit moves in one step, all of its ships take the same action, and at the end of its movement they must all be within 6&rdquo; of each other. A Mass 3 ship is always a unit of one.",
  ],
  [
    "battlegroup",
    "The units you drag together for a single activation, to a Combined Mass of 10. Battlegroups are temporary formations and only exist during that activation.",
  ],
  // NOT a summary like the three above: p.32's own "Jump points" box, verbatim.
  // It was a headed section under the Jump Phase's A/B/C picker, which put it
  // under whichever card was open, so it read as part of Jump In. Jet,
  // 2026-12-11: "have the jump points instead be a mouseover/tooltip thingy",
  // with this text as the tooltip. Being in the glossary also means the first
  // mention of a jump point on every other page carries it.
  [
    "jump point",
    `<span class="ltp-gloss-p">A Jump Point is represented on the tabletop by a token approximately 1&rdquo; in diameter. You could use a gaming gem, a coin or a token. All measurements to and from jump points are from its centrepoint, so the exact size isn&rsquo;t important.</span><span class="ltp-gloss-p">The number of Jump Points you start the game with is determined by the era of play, and sometimes by the mission.</span>`,
  ],
];

/**
 * Tags whose text must never be touched by glossify().
 *
 * `svg` is the one that matters: a diagram's <text> nodes say "Jump In a unit",
 * and an HTML <span> inside SVG text is not a span, it is an unknown element
 * that renders as nothing - the label would silently lose the word. The rest
 * are places where a popover is either useless or actively wrong: headings and
 * the tab rail (the word is a label, not prose), summaries and buttons (they
 * already do something when you press them), and dt/caption for the same reason
 * as headings.
 */
const NO_GLOSS = new Set(["svg", "h1", "h2", "h3", "h4", "summary", "button", "a", "caption", "dt", "nav"]);

/**
 * No role and no aria-label on the word.
 *
 * Both were tried and both are worse than nothing. `role="button"` promises
 * that pressing it does something, and it does not - it shows a note. And an
 * aria-label on the outer span REPLACES everything inside it, so a screen
 * reader stops reading the sentence at that point and says the label instead:
 * the one word a reader most needs in place is the one that would go missing.
 * Left as plain text with tabindex, the sentence reads through, the definition
 * reads after it, and a keyboard or a tap can still open it.
 */
const glossMarkup = (word: string, def: string): string =>
  `<span class="ltp-gloss" tabindex="0"
    >${word}<span class="ltp-gloss-pop" role="tooltip"
      ><span class="ltp-gloss-k">${escapeHtml(word.toLowerCase())}</span
      ><span class="ltp-gloss-d">${massGlyphs(def)}</span></span
  ></span>`;

/**
 * The stand-in a matched word leaves behind until the whole pass is done.
 *
 * U+0001, because it cannot occur in any authored string in this file and is
 * neither a letter nor a digit, so no later term can match inside it. A bare
 * index would be worse than useless: the final pass would then rewrite every
 * "6" and "10" on the page into a definition.
 */
const SENTINEL = "\u0001";

/**
 * Place a glossary mark BY HAND, on this exact word.
 *
 * glossify() below marks the first mention of each term on a page and no
 * others, which is the right default and is occasionally the wrong answer. The
 * Passive Attacks page is the case: "unit" first appears in the p.38 opening,
 * four screens above "Each ship may declare one enemy unit as a Primary Target
 * and any number of enemy units as Auxiliary Targets" - which is the sentence
 * where the difference between a ship and a unit is load-bearing, and where
 * somebody mid-game is going to stop and want it.
 *
 * A hand-placed mark spends the page's budget for that term: glossify() scans
 * for these before its own pass and drops any term it finds already marked, so
 * the same word is never underlined twice on one page.
 */
const gloss = (term: string): string => {
  const def = GLOSSARY.find(([t]) => t === term)?.[1];
  return def ? glossMarkup(term, def) : term;
};

/**
 * Mark the FIRST mention of each glossary term on a page, and only the first.
 *
 * Once per page, not once per occurrence: "unit" appears fourteen times on the
 * Movement Step alone, and fourteen dotted underlines down one column reads as
 * a page of links rather than as prose with a couple of terms in it. First
 * mention is also where a reader who does not know the word is standing.
 *
 * It runs over the finished HTML rather than over the source strings because
 * the source is forty-odd separate literals and the first mention is a property
 * of the assembled page, not of any one of them. The pass is a plain tokeniser
 * - tags out, text in - with three guards: NO_GLOSS above, the SENTINEL, and
 * the picker-panel scope below.
 *
 * THE PANELS GET THEIR OWN. The Jump Phase's A/B/C cards are three siblings of
 * which two are `display: none`, and on the first build of this the only
 * mention of "ships" on that page fell inside card B: the mark was made, was
 * correct, and was invisible to anybody who did not press B. A hidden card must
 * not be able to spend the page's one mark, and a card you have opened should
 * carry its own - so each panel is its own scope with its own three terms, and
 * the page outside them keeps its own.
 */
function glossify(html: string): string {
  const slots: string[] = [];
  const page = new Map(GLOSSARY);
  // Anything gloss() placed by hand spends that term for the whole page, so
  // the automatic pass does not underline the same word a second time above it.
  for (const [term] of GLOSSARY) {
    if (new RegExp(`>${term}<span class="ltp-gloss-pop"`, "i").test(html)) page.delete(term);
  }
  let scope = page;
  let noGloss = 0;
  // Depth inside a hand-placed mark. Its popover carries a definition that is
  // itself full of glossary words - the unit definition says 'ships' five
  // times - and matching one of those would nest a mark inside a mark.
  let inGloss = 0;
  // Tracked so the end of a panel can be recognised: a panel's closing </div>
  // is the one that brings div nesting back to the depth it opened at.
  let divs = 0;
  let panelDepth: number | null = null;

  const out = html.replace(/<[^>]*>|[^<]+/g, (tok) => {
    if (tok.startsWith("<")) {
      const m = /^<(\/?)([a-zA-Z][\w-]*)/.exec(tok);
      if (!m) return tok;
      const closing = !!m[1];
      const tag = m[2]!.toLowerCase();
      if (NO_GLOSS.has(tag)) {
        if (closing) noGloss = Math.max(0, noGloss - 1);
        else if (!tok.endsWith("/>")) noGloss++;
      }
      if (tag === "span") {
        if (closing) { if (inGloss > 0) inGloss--; }
        else if (inGloss > 0 || tok.includes("ltp-gloss")) inGloss++;
      }
      if (tag === "div") {
        if (closing) {
          if (panelDepth !== null && divs === panelDepth) {
            panelDepth = null;
            scope = page;
          }
          divs--;
        } else {
          divs++;
          if (panelDepth === null && tok.includes("ltp-pick-panel")) {
            panelDepth = divs;
            scope = new Map(GLOSSARY);
          }
        }
      }
      return tok;
    }
    if (noGloss > 0 || inGloss > 0 || !scope.size) return tok;
    let text = tok;
    for (const [term, def] of [...scope]) {
      // Plural too ("ships", "units"), so the first mention counts whichever
      // number it happens to be in. Word boundaries both ends: "unit" must not
      // match inside "opportunity".
      const hit = new RegExp(`\\b(${term}s?)\\b`, "i").exec(text);
      if (!hit) continue;
      slots.push(glossMarkup(hit[1]!, def));
      text = `${text.slice(0, hit.index)}${SENTINEL}${slots.length - 1}${SENTINEL}${text.slice(hit.index + hit[1]!.length)}`;
      scope.delete(term);
    }
    return text;
  });
  return out.replace(/\u0001(\d+)\u0001/g, (_, n: string) => slots[Number(n)]!);
}

/**
 * A lettered procedure: A, B, C down the side, each step named, with optional
 * riders indented under it.
 *
 * For sequences where the ORDER is the rule. The Movement Step was five
 * paragraphs of equal weight, so "first pivot, then move ahead" - which is the
 * whole procedure - read as just another note among the notes, and Inertial
 * Strain (a consequence of how far you pivoted) sat at the same level as the
 * pivot itself.
 */
const steps = (items: [string, string, string[]?][]): string => `
  <ol class="ltp-steps">
    ${items
      .map(
        ([name, text, subs]) => `
      <li class="ltp-step">
        <span class="ltp-step-k" aria-hidden="true"></span>
        <div class="ltp-step-body">
          <p class="ltp-step-name">${massGlyphs(name)}</p>
          <p class="ltp-step-text">${massGlyphs(text)}</p>
          ${subs?.length ? `<ul class="ltp-step-subs">${subs.map((x) => `<li>${massGlyphs(x)}</li>`).join("")}</ul>` : ""}
        </div>
      </li>`,
      )
      .join("")}
  </ol>`;

/**
 * One Command, in the same card the Command Phase page uses, dropped inline
 * wherever that Command is the thing being talked about.
 *
 * Power to Engines is explained on the Movement page and Requisition in the
 * Jump Phase; both used to be a sentence of ours paraphrasing the card. Showing
 * the card means the reader meets the same object in the same styling in both
 * places, and the wording stays the book's.
 */
const cmdCard = (name: string, text: string): string => `
  <div class="ltp-cmds ltp-cmds-inline">
    <div class="ltp-cmd">
      <p class="ltp-cmd-name">${icon("cmd-delta", 15, "ltp-cmd-ico")} ${escapeHtml(name)} <span class="ltp-cmd-cost">1 CMD</span></p>
      <p class="ltp-cmd-text">${massGlyphs(text)}</p>
    </div>
  </div>`;

/**
 * One action, in the same card a Command gets.
 *
 * The book prints the five basic actions twice: once as a boxed rule in the
 * Action Step's list ("Open Fire (action): Attack with all this ship's weapon
 * systems.") and once as its own headed section a page later with the detail.
 * The Action Step page used to carry only the first of those - five bullets and
 * nothing else - so Scan's four paragraphs about what each ship in the unit may
 * scan, and Scramble Squadrons' three timing rulings, were simply absent from
 * this app. Each action now gets its section, headed by the boxed rule so the
 * thing you look up mid-game is the first thing on it.
 */
// The card's name IS the section heading. Each action used to have an h3 over
// its card saying the same word ("Open Fire" over "Open Fire [action]"), and
// Jet cut it, 2026-12-11: "cut down on this duplication". An h3 here keeps the
// page's outline for screen readers and the heading-to-heading jump.
const actionCard = (name: string, text: string): string => `
  <div class="ltp-cmds ltp-cmds-inline ltp-cmds-action">
    <div class="ltp-cmd ltp-cmd-action">
      <h3 class="ltp-cmd-name">${escapeHtml(name)} <span class="ltp-cmd-cost">action</span></h3>
      <p class="ltp-cmd-text">${massGlyphs(text)}</p>
    </div>
  </div>`;

/**
 * A rider on the rule above it, set smaller: the book's own boxed notes and
 * asides, and the passages that are examples rather than the rule.
 *
 * Squadron carrying capacity is the case that forced it. "Twice its Combined
 * Mass" is the rule and the rest of that paragraph is a worked example in
 * brackets, followed by two sentences of bookkeeping about which ship in a unit
 * notionally holds them - all of it set at the same weight as the rule it
 * qualifies, which is three screens of equal-looking prose for one number.
 */
const aside = (body: string): string => `<div class="ltp-aside">${body}</div>`;

// ---------------------------------------------------------------------------
// 1. Pick an era
// ---------------------------------------------------------------------------

interface EraCard {
  /** Matches the era keys the title animators switch on in main.ts. */
  key: "hyper" | "unity" | "arma";
  name: string;
  tagline: string;
  players: string;
  complexity: string;
  body: string[];
  /** Optional "why this is cool" copy, where the author gave us one. */
  cool?: string;
}

// This copy is the author's, supplied verbatim, and is NOT from the rulebook -
// it is the pitch for each era written for this page. Same rule applies: it is
// finished text, so it gets typed in and left alone.
const ERA_CARDS: EraCard[] = [
  {
    key: "hyper",
    name: "Hypergrowth",
    tagline: "The future belongs to the ruthless.",
    players: "2&ndash;4 players",
    complexity: "High complexity",
    body: [
      "Hypergrowth is the most complex game mode. You command a ruthless corporation bent on profits at any cost. You have an entire shipyard&rsquo;s worth of vessels at your beck and call, but the shareholders are always watching. This is the original mode from ABS 1e. Complexity is high, and the focus is on completing missions. It&rsquo;s a puzzle solved with missiles, for 2 to 4 players.",
    ],
    cool: "Hypergrowth offers a light-hearted take on cut-throat cyberpunk corporate cynicism. It is a time of hyper-capitalism, in space, with cool spaceships.",
  },
  {
    key: "unity",
    name: "Age of Unity",
    tagline: "Turmoil has engulfed the galaxy. The taxation of trade routes to outlying star systems is in dispute.",
    players: "2 players",
    complexity: "Medium complexity",
    body: [
      "This is an age of heroic resistance against fascism and dogma. This mode has traditional listbuilding and missions about operatic sci-fi tales of heroism and daring; of rebellion, of war in the stars. By default, it always uses two tables, is only for two players, and victory is attained via an equal mix of objectives and winning battles.",
    ],
  },
  {
    key: "arma",
    name: "Armageddon",
    tagline: "The galaxy is in flames.",
    players: "2&ndash;4 players",
    complexity: "Low complexity",
    body: [
      "This is an era of desperate, total war. Battlefleets engage in titanic engagements deep in space as our own protectors become our inhuman captors.",
      "This is the simplest way to play A Billion Suns 2e. It has overtly militaristic factions, listbuilding, and straightforward objectives; it works great at 2-4 players. Victory comes through winning battle, first and foremost.",
    ],
  },
];

/**
 * One era, as an accordion.
 *
 * The title carries data-anim-title and data-era, which is the same contract the
 * faction picker's title uses: main.ts reads them and runs that era's entrance
 * animation - Hypergrowth decodes character by character, Age of Unity wipes,
 * Armageddon slams. Reusing the contract rather than the markup means an era
 * gains its animation here for free, and the resting state in CSS is correct
 * before any script runs.
 *
 * Open state is native <details>. This one genuinely does expand in flow, which
 * is what an accordion in an article is; the no-layout-shift rule is about
 * menus and popovers opening over content you were reading, not about a section
 * you deliberately unfolded.
 */
function eraAccordion(e: EraCard, first: boolean): string {
  return `
  <details class="ltp-era ltp-era--${e.key}" data-era-acc="${e.key}" ${first ? "open" : ""}>
    <summary class="ltp-era-head">
      <span class="ltp-era-head-text">
        <span class="ltp-era-name">${escapeHtml(e.name)}</span>
        <span class="ltp-era-meta">${e.players}</span>
        <span class="ltp-era-meta">${escapeHtml(e.complexity)}</span>
      </span>
      ${icon("chevronDown", 20, "ltp-era-chev")}
    </summary>
    <div class="ltp-era-body">
      ${/* No second era name here: the fold's own head already says it.
            Cut 2026-12-11 with Jet ("let's cut the things you suggested"). */ ""}
      <p class="ltp-era-tagline">${e.tagline}</p>
      ${e.body.map((b) => `<p class="ltp-p">${b}</p>`).join("")}
      ${e.cool ? cool(`<p>${e.cool}</p>`) : ""}
    </div>
  </details>`;
}

function sectionEras(): string {
  return `
    ${cool(
      // p.73, verbatim - the opening of the Eras of Play chapter.
      `<p>With A Billion Suns, I want you to have the ultimate spaceship gaming toolkit. To this end, I&rsquo;ve divided the game&rsquo;s content &ndash; its factions, missions and game modes &ndash; into Eras, each a period in the rise and fall of humanity&rsquo;s first interstellar epoch. Each Era is both a chapter in humanity&rsquo;s epic arc and a unique game mode. Each is a sandbox to tell different, but iconic, types of sci-fi stories.</p>`,
    )}
    <div class="ltp-eras">${ERA_CARDS.map((e, i) => eraAccordion(e, i === 0)).join("")}</div>`;
}

// ---------------------------------------------------------------------------
// 2. Getting prepared
// ---------------------------------------------------------------------------

interface MiniSource {
  name: string;
  url: string;
  /** A picture of the ships, loaded from the seller's own site, or for a
   *  creator a cropped screenshot of their store kept in web/public/creators. */
  img?: string;
  /** What it is made of or how it is sold, and its print status. */
  tags?: string[];
}

/**
 * Where to get spaceships.
 *
 * The game is explicitly manufacturer-agnostic, so this list mixes the
 * publisher's own partners, other companies' game ranges, STL files and free
 * paper. Grouped, not ranked.
 *
 * A name, a link and a picture of the ships. There used to be a line of
 * description under each entry - what the range is, what scale, how many
 * fleets - and the whole lot was cut in August 2026 for reading like marketing
 * copy; that still holds. The picture was added in December 2026 (Jet: "a list
 * of tiles/SMALL cards that each has a PICTURE of the ships you can buy"),
 * because a shopper is choosing a look, and a name does not show one.
 *
 * The pictures are hotlinked from each seller's own shop, never copied into
 * this repo: they are the seller's product photos, and a link that shows the
 * seller's own picture of what they sell is what a link preview does. The
 * price is that a shop can rename a file. `referrerpolicy="no-referrer"` gets
 * past most hotlink blocks, and a picture that fails to load is dropped by the
 * error handler in `spaceshipGroups()` and the tile keeps its name. A
 * category page with no photo of its own borrows one from a product inside it
 * (Vanguard's Helios category shows WooCommerce placeholders, so its tile uses
 * the Helian League Escort Frigates shot Jet picked; Kallistra's comes from
 * its own product image folder). Amarillo Design Bureau's Starline 2400 was
 * cut in December 2026 (Jet): every Starline photo, the Border Box #2 art
 * included, is stamped "Not for use on other websites", so it could never
 * have a picture here.
 *
 * Every URL was checked in August 2026, and again in December 2026 when the
 * Planet Smasher "Spaceship Miniatures" directory was merged in. Ranges go out
 * of print and shops close, so if one of these 404s, delete the row rather
 * than guessing a replacement URL. The August audit removed ten rows: EC3D
 * Design's MyMiniFactory collection (hard 404 then; their store page is back
 * and back on the list), and nine that resolved but were not worth linking -
 * the generic marketplace searches (MyMiniFactory, Cults3D, Printables,
 * Thangs, Gambody), Game God Terrain, 3D Breed, the Zhodani counter generator
 * and the BoardGameGeek papercraft thread. Star Wars: Armada and Firestorm
 * Armada both stay, out of print or not, because people own them and they play
 * fine.
 *
 * Left out of the December merge on purpose: links on the directory that were
 * dead (Iliada, B-3 Designs, Nightmare Landscapes, Hydra's War Rocket, Silent
 * Death, Tin Soldier's page, Illusionary Terrain, Chimeric Designs, Shapeways'
 * marketplace, the Xia modding page), Warped Mind Games and SchoonerLabs
 * (one shop not taking orders, the other no longer listing anything for the
 * game), Battleship Galaxies (Hasbro's link now lands on a store finder), the
 * old Kickstarter, the Flickr LEGO photo, and Combatzone and Assault
 * Publishing, which sell terrain and 15mm infantry rather than spaceships.
 *
 * December 2026, second pass (Jet: "especially popular sellers on MMF and
 * Cults 3D"): MyMiniFactory searched for "a billion suns", "spaceship" and
 * "starship fleet" sorted by popularity. Kept the sellers making fleet-scale
 * ships at a size this game uses: Michael Crossman's Fleet One (made for A
 * Billion Suns), OnePageRules' Warfleets, Grand Fleet Admiral's packs (the
 * STLs Laserforge prints), Blitz Gaming's Brave Sun ships and Massicotte's
 * Core Combat Fleet; Brander Roullett's tile now opens his store, which holds
 * eight-plus A Billion Suns fleets, not one of them. Passed over: the popular
 * results that are single display models or 28mm crew (2ndDynasty, Vesper
 * Project, PrintMinis, Fabricator's Lair), licensed-film fan models, and
 * Skies Ablaze, whose fleets are airships. Cults3D, Printables, DriveThruRPG
 * and BoardGameGeek all answer a script with a Cloudflare human check, which
 * is not ours to click through: Tinnut's fleets now link to the same designs
 * on Thingiverse, OnePageRules' paper minis to OnePageRules' own Warfleets
 * page, and the Cults3D tag tile shows Tinnut's second fleet, which is one of
 * the designs on that tag. Ad Astra was cut (Jet), as was everything on the
 * Planet Smasher directory that no longer loads.
 *
 * Third pass, same month: Jet supplied the MyMiniFactory and Cults3D links
 * from Blitz Gaming's Zephyrian Fleet down to tyrellohr, plus the Zierzo
 * terrain pack, and asked for A Billion Suns base packs, which became the
 * "Bases and Flight Stands" group. Cults3D opened normally in Chrome that day,
 * so its tiles use the designers' own pictures from fbi.cults3d.com. The free
 * Cults3D "Bases and Pegs" page by Brander Roullett is gone (Cults3D shows
 * "Gone"); his MyMiniFactory copy is the one listed.
 *
 * Fourth pass, same month (Jet): groups are now Official, STLs, Creators,
 * Bases and Flight Stands, Mats and Terrain, Miniatures For Sale. The
 * publisher's free downloads, "What size spaceships?", the SPACE FIGHT!
 * counters, Dashlands' cards, Laserforge's stands and Brander Roullett's named
 * bases were cut. Creators are designers with a whole store of ships; their
 * tile shows a cropped screenshot of that store (web/public/creators, WebP 95)
 * so the tile says "lots here", except Grand Fleet Admiral, which keeps its
 * hotlinked fleet cover. Tags give material and status, checked per shop that
 * week: Ravenstar's Cold Navy pages all read "Unavailable", Armada was ended by
 * Atomic Mass Games in 2024, Firestorm's old range is end-of-life, Strato's
 * Stratoyager is out of stock, Taiga's fleet is a Kickstarter for March 2027.
 * em4 gives no material on its pages, so its tile has no tag. Litko, Aotrs
 * Shipyards and a mat thread came from the A Billion Suns Facebook group.
 *
 * Fifth pass (Jet): everything out of print or out of stock is gone
 * (Ravenstar, Strato, Armada, Firestorm), as are WizKids and the class-marker
 * stands. Creator screenshots are retaken from the product grid, below the
 * store banner, filtered to ships where the store has a ships category (the
 * link carries the same filter); SoulForge's is Jet's own screenshot.
 * Titan Forge's sci-fi line is Hyperfront; its Confederation ships are the
 * spaceship releases (Titan Forge has no fleet-scale range). Free and STL
 * Files labels are coloured so a printer-owner can scan for them.
 *
 * An "Ask somebody" group (the Full Thrust list, BoardGameGeek, the Discord)
 * was cut too - a place to ask is not a place to buy spaceships, and this list
 * answers one question. The Discord moved to the site footer, where a link to
 * the community belongs on every page rather than on this one.
 */
// Taiga Creative Studios makes the official A Billion Suns miniatures, so they
// head the list in a group of their own (December 2026, Jet: "Link to that as
// the official minis").
const OFFICIAL_MINIS_URL = "https://taigacreativestudios.com/a-billion-suns-2/";
const MINI_SOURCES: { group: string; items: MiniSource[] }[] = [
  {
    group: "Official",
    items: [
      { name: "Taiga Creative Studios", url: OFFICIAL_MINIS_URL, img: "https://i0.wp.com/taigacreativestudios.com/wp-content/uploads/2026/11/stl-sostav_0-1600x1600.png?resize=480%2C480&ssl=1", tags: ["STL Files", "3D Printed", "Kickstarter March 2027"] },
      { name: "Planet Smasher: Spaceship Miniatures Directory", url: "https://planetsmashergames.com/a-billion-suns-blog/spaceship-miniatures/", img: "https://i0.wp.com/planetsmashergames.com/wp-content/uploads/2026/11/ABS2E-02-003-landscape-s.jpg?resize=688%2C439&ssl=1" },
    ],
  },
  {
    group: "STLs",
    items: [
      { name: "Hardware Studios: Consortium Spacefleet", url: "https://hardwarestudios.co/product/consortium-spacefleet/", img: "https://i0.wp.com/hardwarestudios.co/wp-content/uploads/2021/05/Fleet-shot.png?resize=480%2C360&ssl=1", tags: ["STL Files"] },
      { name: "Skull Forge Studios: Sanhalran Fleet", url: "https://skullforgestudios.gumroad.com/l/sanhalran", img: "https://public-files.gumroad.com/jgc1z5aa1cikeb1e5lb3kchyrtam", tags: ["STL Files"] },
      { name: "Martian Models", url: "https://martianmodels.com/", img: "https://martianmodels.com/wp-content/uploads/2023/05/Fleet-Megapack-Feature-Image-600x600.jpeg", tags: ["STL Files"] },
      { name: "OnePageRules: Warfleets Fleets", url: "https://www.myminifactory.com/object/3d-print-gf-warfleets-fleets-collection-212040", img: "https://assets.myminifactory.com/object-images/621cd00d979c3/images/ftl-all-fleets-render-1b.jpg", tags: ["STL Files"] },
      { name: "Massicotte Creative: Core Combat Fleet", url: "https://www.myminifactory.com/object/3d-print-core-combat-fleet-798199", img: "https://assets.myminifactory.com/object-images/69f9026b4d32a9.77807902/images/720X720-CoreFleet_Refit.jpg", tags: ["STL Files"] },
      { name: "Blitz Gaming: Zephyrian Fleet", url: "https://www.myminifactory.com/object/3d-print-zephyrian-fleet-12-starships-for-brave-sun-and-other-space-games-369983", img: "https://assets.myminifactory.com/object-images/66087570d7fec0.15514551/images/720X720-Zephyrian%20Fleet%20MyMiniFactory%20Listing%203.png", tags: ["STL Files"] },
      { name: "Red Nebular: Lunar Coalition Space Fleet", url: "https://www.myminifactory.com/object/3d-print-lunar-coalition-space-fleet-721717", img: "https://assets.myminifactory.com/object-images/6931d26abdb6e3.99983452/images/720X720-fleet_scene.jpg", tags: ["STL Files"] },
      { name: "Zierzo Miniaturas: Space Mercs Fleet", url: "https://www.myminifactory.com/object/3d-print-space-mercs-complete-fleet-837964", img: "https://assets.myminifactory.com/object-images/6a8ecde92a3e26.87127657/images/720X720-Space_Mercs_All_1.jpg", tags: ["STL Files"] },
      { name: "Kad: Kyvrosen Fleet of the First Sector", url: "https://www.myminifactory.com/object/3d-print-kyvrosen-fleet-of-the-first-sector-modular-starship-fleet-personal-license-793412", img: "https://assets.myminifactory.com/object-images/69eb76d66d1350.27877989/images/720X720-kyvrosen%20tmp%20cover1.1.png", tags: ["STL Files"] },
      { name: "Titan Forge: Hyperfront Confederation Ships", url: "https://www.myminifactory.com/object/3d-print-hyperfront-confederation-css-galactica-sunfall-tales-cyber-forge-miniatures-february-2023-274512", img: "https://dl2.myminifactory.com/object-assets/63e2b7bb835fb/images/cyber-galactic.jpg", tags: ["STL Files"] },
      { name: "Game God Terrain: A Billion Suns Fleets", url: "https://cults3d.com/en/design-collections/gamegodterrain/a-billion-suns", img: "https://fbi.cults3d.com/uploaders/27153829/illustration-file/f384ac6c-76a7-45a4-8493-991ea15911a0/720X720-bundle.jpg", tags: ["STL Files"] },
      { name: "Cults3D: Mass Effect Alliance Capital Ships", url: "https://cults3d.com/en/3d-model/game/mass-effect-systems-alliance-capital-ships-1-10000", img: "https://images.cults3d.com/FWhu_eXXeWdVDM2SPglcbQM53VM=/516x516/filters:no_upscale()/https://fbi.cults3d.com/uploaders/15139839/illustration-file/4871a066-1a7b-4db2-86b7-5dd8d4c4a774/all.jpg", tags: ["STL Files", "Free"] },
      { name: "Tinnut: Free A Billion Suns Fleets", url: "https://www.thingiverse.com/thing:4772886", img: "https://resize.thingiverse.com/?url=https://cdn.thingiverse.com/assets/9c/4a/79/93/0a/render.png&w=628&h=472&fit=contain&cbg=white&n=-1", tags: ["STL Files", "Free"] },
      { name: "Thingiverse: A Billion Suns Tag", url: "https://www.thingiverse.com/tag:a_billion_suns", img: "https://resize.thingiverse.com/?url=https://cdn.thingiverse.com/assets/aa/68/e7/ae/fe/1011201358_HDR.jpg&w=628&h=472&fit=contain&cbg=white&n=-1", tags: ["STL Files", "Free"] },
      { name: "Cults3D: A Billion Suns Tag", url: "https://cults3d.com/en/tags/a+billion+suns", img: "https://resize.thingiverse.com/?url=https://cdn.thingiverse.com/assets/ad/a4/76/6f/c1/ships2_render_small.png&w=628&h=472&fit=contain&cbg=white&n=-1", tags: ["STL Files"] },
      { name: "OnePageRules: Warfleets Paper Minis", url: "https://www.onepagerules.com/games/grimdark-future-warfleets", img: "https://cdn.prod.website-files.com/636c3b6dcdb4eb2dce722889/66f554d541b7a4405ae5dd03_gfw-bg-tablet.avif", tags: ["Paper", "Print at Home"] },
    ],
  },
  {
    group: "Creators",
    items: [
      { name: "Brander Roullett", url: "https://www.myminifactory.com/users/sablebadger", img: "creators/brander-roullett.webp", tags: ["STL Files"] },
      { name: "Michael Crossman", url: "https://www.myminifactory.com/users/creepyhero?show=store&categories=1354", img: "creators/michael-crossman.webp", tags: ["STL Files"] },
      { name: "Grand Fleet Admiral", url: "https://www.myminifactory.com/profile/Grand-Fleet-Admiral-Tabletop/store", img: "creators/grand-fleet-admiral.webp", tags: ["STL Files"] },
      { name: "Blitz Gaming", url: "https://www.myminifactory.com/users/BlitzGaming", img: "creators/blitz-gaming.webp", tags: ["STL Files"] },
      { name: "SoulForge Studio", url: "https://www.myminifactory.com/profile/SoulForgeStudio/store?categories=9890,9889", img: "creators/soulforge-studio.webp", tags: ["STL Files"] },
      { name: "Thousand Worlds", url: "https://www.myminifactory.com/users/ThousandWorlds", img: "creators/thousand-worlds.webp", tags: ["STL Files"] },
      { name: "EC3D Design", url: "https://www.myminifactory.com/profile/EC3D-Design/store?categories=272", img: "creators/ec3d-design.webp", tags: ["STL Files"] },
      { name: "Aotrs Shipyards", url: "https://www.myminifactory.com/profile/AotrsShipyards/store?categories=8596", img: "creators/aotrs-shipyards.webp", tags: ["STL Files"] },
      { name: "IVAN Creator", url: "https://www.myminifactory.com/users/IVAN%20creator?show=store&categories=592", img: "creators/ivan-creator.webp", tags: ["STL Files"] },
      { name: "Onil Creations", url: "https://cults3d.com/en/users/OnilCreations/3d-models", img: "creators/onil-creations.webp", tags: ["STL Files"] },
      { name: "Armada Legacy", url: "https://cults3d.com/en/users/Armada_Legacy/3d-models", img: "creators/armada-legacy.webp", tags: ["STL Files", "Free"] },
      { name: "tyrellohr", url: "https://cults3d.com/en/users/tyrellohr/3d-models", img: "creators/tyrellohr.webp", tags: ["STL Files"] },
      { name: "Yakudami: BattleTech BattleSpace", url: "https://cults3d.com/en/design-collections/Yakudami/battletech-battlespace", img: "creators/yakudami.webp", tags: ["STL Files"] },
    ],
  },
  {
    group: "Bases and Flight Stands",
    items: [
      { name: "Brander Roullett: Bases and Pegs", url: "https://www.myminifactory.com/object/3d-print-a-billion-suns-bases-and-pegs-161854", img: "https://assets.myminifactory.com/object-images/6054e506e683f/images/720X720-pases-and-pegs-promo.jpg", tags: ["STL Files", "Free"] },
      { name: "T1ckL35: Bases Set for A Billion Suns", url: "https://www.thingiverse.com/thing:4772940", img: "https://resize.thingiverse.com/?url=https://cdn.thingiverse.com/assets/c6/a8/e3/35/e3/IMG_8239.jpg&w=628&h=472&fit=contain&cbg=white&n=-1", tags: ["STL Files", "Free"] },
      { name: "Aotrs Shipyards: Hex Flight Stand Set", url: "https://www.myminifactory.com/object/3d-print-hex-flight-stand-set-326969", img: "https://assets.myminifactory.com/object-images/651590aeaf7cb7.76492960/images/720X720-flightstand-cover01.jpg", tags: ["STL Files", "Free"] },
      { name: "Litko: Flight Stands", url: "https://www.litko.net/collections/flight-stands", img: "https://litko.net/cdn/shop/products/AFS064-sample3_512x482.jpg", tags: ["Acrylic"] },
      { name: "Warsenal: Clear Hex Flight Bases", url: "https://warsen.al/products/clear-hexagonal-flight-bases", img: "https://warsen.al/cdn/shop/products/hex-stands.jpg?width=600", tags: ["Acrylic"] },
      { name: "Blitz Gaming: Twist Lock Rod System and Bases", url: "https://www.myminifactory.com/object/3d-print-twist-lock-rod-system-bases-266979", img: "https://assets.myminifactory.com/object-images/63b35aa774759/images/720X720-twist-lock-system-image-1-2.jpg", tags: ["STL Files"] },
      { name: "Blitz Gaming: Push Fit Rods", url: "https://www.myminifactory.com/object/3d-print-push-fit-rods-for-3mm-5mm-rod-holes-for-starship-miniatures-games-838342", img: "https://assets.myminifactory.com/object-images/6a8fd80dd3f6b9.10702799/images/720X720-Brave%20Sun%20Starship%20Miniatures%20Game%20Push%20Fit%20Rods.png", tags: ["STL Files", "Free"] },
    ],
  },
  {
    group: "Mats and Terrain",
    items: [
      { name: "Deep-Cut Studio: Deep Space Mat", url: "https://www.deepcutstudio.com/product/game-mat-deep-space/", img: "https://www.deepcutstudio.com/wp-content/uploads/2016/01/x-wing-miniatures-play-mat-deep-space-4x6.jpg" },
      { name: "Frontline Gaming: Space 3 Mat", url: "https://store.frontlinegaming.org/products/6174441275557-flg-mats-space-3", img: "https://store.frontlinegaming.org/cdn/shop/files/space-3-gaming-mat-hero-wargaming-tabletop-battle-mat-flg-mats.png?width=600" },
      { name: "Tablewar: Star Field F.A.T. Mat", url: "https://tablewar.com/products/3x3starfield", img: "https://tablewar.com/cdn/shop/products/3x3_Star_Field_FATmat_Battle_Gaming_Mat_1200x1200.jpg?width=600" },
      { name: "Playmats.eu: Deep Space Mat", url: "https://playmats.eu/products/deep-space-36-x36-91-5x91-5-cm-mat-for-wargames", img: "https://playmats.eu/cdn/shop/files/A032-deep-space-battle-mat_bird-view_e62bcf45-1bb6-45d0-a701-49b08555c8ca.jpg?width=600" },
      { name: "Urban Matz: Space Mat", url: "https://www.urbanmatz.com/p/263/space-3x3", img: "https://www.urbanmatz.com/resize/e/1200/630/files/1-new-gaming-mats-pictures-s-bielym-pozadim/space-3x3-new.png" },
      { name: "Tabletop Turf: Print Your Own", url: "https://tabletopturf.com/product-tag/a-billion-suns/", img: "https://i0.wp.com/tabletopturf.com/wp-content/uploads/2020/11/turf-tiles-space-stars36-1-e1683867168791.png?resize=450%2C288&ssl=1", tags: ["Print at Home"] },
      { name: "Zierzo Miniaturas: Space Terrain Pack", url: "https://www.myminifactory.com/object/3d-print-space-terrain-pack-826644", img: "https://assets.myminifactory.com/object-images/6a67794472f0b6.42989781/images/720X720-Scenery_All.jpg", tags: ["STL Files"] },
    ],
  },
  {
    group: "Miniatures For Sale",
    items: [
      { name: "Brigade Models", url: "https://brigademodels.co.uk/product-category/spaceships/", img: "https://i0.wp.com/brigademodels.co.uk/wp-content/uploads/2022/03/GroupShot.jpg?resize=480%2C360&ssl=1", tags: ["Metal", "Resin"] },
      { name: "Ground Zero Games: Full Thrust", url: "https://shop.groundzerogames.co.uk/full-thrust-starships.html", img: "https://shop.groundzerogames.co.uk/images/cache/FT/UNSC/ft-1113.200.jpg", tags: ["Metal"] },
      { name: "em4 Miniatures", url: "https://em4miniatures.com/collections/a-billion-suns", img: "https://em4miniatures.com/cdn/shop/products/spacecraft.jpg?v=1543927052&width=533" },
      { name: "Scourge Scenics", url: "https://www.scourgescenics.co.uk/shop/product-category/gothic-space-combat-miniatures-and-battlefleets", img: "https://www.scourgescenics.co.uk/wp-content/uploads/Greater-Good-Ships-400x400.jpg", tags: ["3D Printed"] },
      { name: "Vanguard Miniatures: Battlegroup Helios", url: "https://vanguardminiatures.co.uk/product-category/battlegroup-helios/", img: "https://vanguardminiatures.co.uk/wp-content/uploads/2024/07/000003a-600x305.jpg", tags: ["Resin"] },
      { name: "TTCombat: Dropfleet Commander", url: "https://ttcombat.com/collections/dropfleet-commander", img: "https://ttcombat.com/cdn/shop/files/uv20mf4iok3_720x.jpg?v=1757402389", tags: ["Plastic", "Resin"] },
      { name: "Kallistra: Space Dreadnought 3000", url: "https://www.kallistra.co.uk/index.php?page=22", img: "https://www.kallistra.co.uk/images/products/13/1337114764-earthempirefleet600.jpg", tags: ["Metal"] },
      { name: "Studio Bergstrom", url: "https://studiobergstrom.com/", img: "https://studiobergstrom.com/image/cache/catalog/Card%20Hessians/Cardy-fleet-1140x380.jpg", tags: ["Metal", "Resin"] },
      { name: "Laserforge: Grand Fleet Admiral", url: "https://www.laserforgeminiatures.com/collections/grand-fleet-admiral", img: "https://www.laserforgeminiatures.com/cdn/shop/collections/CoB_Fleet_01_20bb749b-cb98-4813-88e6-4984d7d0c6cd.png?v=1747993020&width=600", tags: ["3D Printed"] },
      { name: "Dream Pod 9: Jovian Wars", url: "https://store.dp9.com/index.php?route=product/category&path=127", img: "https://store.dp9.com/image/cache/catalog/dp9-jw/Jovian%20Wars%20CEGA%20Starter%20Force%202-270x300.jpg", tags: ["Resin", "Metal"] },
      { name: "Acheson Creations: Stars Reach", url: "https://achesoncreations.com/index.php/products/starsreach", img: "https://achesoncreations.com/images/stories/virtuemart/product/civfb1-fleet-packx800.jpg", tags: ["Metal"] },
      { name: "Iron Wind Metals: Wolf Star Shipyard", url: "https://ironwindmetals.com/index.php/categories/cat-iwm/cat-wolf-star-shipyard", img: "https://ironwindmetals.com/images/com_hikashop/upload/thumbnails/200x200c000000/wolfstar/Charybdis-Greyscale-Final.jpg", tags: ["Metal"] },
      { name: "Valiant Enterprises: StarDate 3000", url: "https://www.veltd.net/collections/stardate-3000-space-ships", img: "https://www.veltd.net/cdn/shop/products/1_78c7a34e-80b5-4bcd-aeea-10dfee3a7549_large.jpg?v=1478791838", tags: ["Metal"] },
      { name: "Agents of Gaming: Babylon 5 Wars", url: "https://agents-of-gaming.myshopify.com/collections/babylon-5-wars-miniatures-sets-and-package-deals", img: "https://agents-of-gaming.myshopify.com/cdn/shop/products/41dTJn95mXL_large.jpeg?v=1462040773", tags: ["Metal"] },
      { name: "Little Metal Spaceships", url: "https://littlemetalspaceships.com/", img: "https://littlemetalspaceships.com/cdn/shop/files/brightened-spaceship-photo-on-white-background_360x.png?v=1796871697", tags: ["3D Printed"] },
      { name: "Krakon Games", url: "https://krakongames.com/product-category/affiliated-games/a-billion-suns/", img: "https://krakongames.com/wp-content/uploads/2021/04/vespid-queen.jpg", tags: ["Resin"] },
      { name: "XP Forge", url: "https://www.etsy.com/shop/XPForge?section_id=27345430", img: "https://i.etsystatic.com/16715097/r/il/7efb85/2738279435/il_340x270.2738279435_7317.jpg", tags: ["3D Printed"] },
    ],
  },
];

/*
 * Every source, behind one closed accordion.
 *
 * The list runs to forty-odd entries across six groups, which is the right
 * length for the question it answers and completely the wrong length to have
 * sitting open in the middle of "what you need to play". Somebody reading the
 * page wants one line about miniatures and to move on; somebody shopping wants
 * all of it. One <details> serves both, and it is closed by default because
 * the reading case is the common one.
 *
 * Each source is a small tile: the seller's picture over the seller's name,
 * the whole tile one link. The picture is cropped to a fixed 4:3 box so a row
 * of tiles lines up whatever shape the shop's photo is; the name under it
 * wraps to as many lines as it needs and is never cut. `loading="lazy"`
 * because the accordion is closed on arrival and forty-odd pictures from as many
 * hosts should not load for a reader who never opens it.
 */
function sourceList(): string {
  return `
  <details class="ltp-src-acc">
    <summary class="ltp-src-summary">
      ${icon("link", 15)}
      <span class="ltp-src-summary-l">Where to Get Spaceships</span>
      ${/* No "27 sources" count. Nobody chooses whether to open a shopping list
            on how many rows it has, and a number in a badge implies it is the
            answer to something. */ ""}
      ${icon("chevronDown", 18, "ltp-src-chev")}
    </summary>
    <div class="ltp-src-acc-body">${spaceshipGroups("h4")}</div>
  </details>`;
}

/** "Maker: Product" names show the maker as a small line above the product,
 *  so the bold line is the thing on sale rather than a long run-on title. */
function tileName(name: string): string {
  const cut = name.indexOf(": ");
  if (cut < 0) return `<span class="ltp-tile-name">${name}</span>`;
  return `<span class="ltp-tile-maker">${name.slice(0, cut)}</span><span class="ltp-tile-name">${name.slice(cut + 2)}</span>`;
}

/**
 * The tile groups themselves, shared by the closed accordion above and the
 * standalone "Where to Get Spaceships" page (`#/spaceships`, a row on the home
 * menu after Custom Rules since December 2026 - Jet: "put this spaceships page
 * on the front as a new entry"). One list, two doors: the End Phase page keeps
 * it folded for the reader who is mid-walkthrough, the home row opens it flat
 * for the one who came to shop. `level` is the heading tag, because the groups
 * sit under an h3 in the walkthrough and directly under the page's h1 on their
 * own page.
 */
export function spaceshipGroups(level: "h2" | "h4"): string {
  return MINI_SOURCES.filter((g) => g.items.length)
    .map(
      (g) => `
        <div class="ltp-src-group">
          <${level} class="ltp-h4">${g.group}</${level}>
          <ul class="ltp-src-grid">
            ${g.items
              .map(
                // name is an authored constant above and carries its own entities
                // (curly quotes, dashes); only the URL is escaped, which is also
                // what turns a query string's & into &amp;. alt is empty because
                // the name is right under the picture and is the link's text.
                (s) => `<li><a class="ltp-tile" href="${escapeHtml(s.url)}" target="_blank" rel="noopener">
                  <span class="ltp-tile-pic">${
                    s.img
                      ? `<img src="${escapeHtml(s.img)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">`
                      : ""
                  }</span>
                  <span class="ltp-tile-body">
                    ${tileName(s.name)}${
                    s.tags?.length
                      ? `<span class="ltp-tile-tags">${s.tags
                          .map((t) => `<span class="ltp-tile-tag${t === "Free" ? " is-free" : t === "STL Files" ? " is-stl" : ""}">${t}</span>`)
                          .join("")}</span>`
                      : ""
                  }
                  </span>
                </a></li>`,
              )
              .join("")}
          </ul>
        </div>`,
    )
    .join("");
}

/**
 * A closed accordion with a plain summary line.
 *
 * The same control the spaceship-source list uses, generalised: everything on
 * this page that is a shopping trip rather than a rule sits behind one of
 * these, closed. Somebody reading "what do I need" wants a short answer;
 * somebody kitting out for a campaign wants all of it.
 */
const fold = (label: string, body: string, note?: string): string => `
  <details class="ltp-fold">
    <summary class="ltp-fold-head">
      <span class="ltp-fold-l">${label}</span>
      ${note ? `<span class="ltp-fold-n">${escapeHtml(note)}</span>` : ""}
      ${icon("chevronDown", 18, "ltp-fold-chev")}
    </summary>
    <div class="ltp-fold-body">${body}</div>
  </details>`;

/**
 * One row of the stat sheet: the app's own icon for the stat, the stat's name,
 * and the rulebook's definition of it.
 *
 * The icons are the ones the builder and the compendium already print beside
 * every number, which is the whole reason this table is shaped like this rather
 * than as six more paragraphs: somebody reading here will next see these exact
 * marks on a ship card, and the point of the section is that they recognise
 * them when they do. Cost has no icon in that set - it is a number of credits,
 * printed as a number everywhere in the app - so its cell carries the same
 * currency mark the builder uses and the row lines up with the rest.
 */
const statRow = (ico: string | null, name: string, body: string): string => `
  <div class="ltp-stat">
    <div class="ltp-stat-k">
      ${ico ? icon(ico, 30, "ltp-stat-ico") : `<span class="ltp-stat-ico ltp-stat-ico-cr">cr</span>`}
      <span class="ltp-stat-n">${escapeHtml(name)}</span>
    </div>
    <div class="ltp-stat-d">${body}</div>
  </div>`;

/**
 * What a ship is, and what every number on it means. pp.24-28, verbatim.
 *
 * This page told you to bring miniatures and then sent you to the Command
 * Phase, so the first time a reader met the word Silhouette it was inside a
 * rule that assumed they already knew it - and Silhouette is the one stat in
 * this game that is three rules at once (what hits you, what your HP is, and
 * how much you can take). Six stats, three of them doing something a reader
 * cannot guess from the name, and none of them explained anywhere on these
 * pages: that is the hole this fills.
 *
 * Position and Heading come first and get the diagram, because they are the two
 * that are geometry rather than a number and every measurement in the game
 * starts from one and runs along the other.
 *
 * Every word of it is the book's, from the Spaceships chapter (pp.24-28). The
 * "See Combat, page XX" cross-references are dropped throughout - the book ships
 * with them unresolved, and a live "page XX" is worse than no citation.
 */
function sectionSpaceships(): string {
  return `
    ${h(3, "Your ships")}
    ${quote(
      // p.24, verbatim.
      `${p("You control a Fleet of Ships, organised into Units.")}
       ${p("The units in your fleet will tend to begin the game in your Reserves area. Ships in reserve are out of play, but you should have the miniatures nearby, ready to jump into the action.")}
       ${p("Each ship has a Position and a Heading, and ships are arranged into units during play. A ship&rsquo;s stats are defined by its Ship Class.")}`,
    )}
    ${learnDiagram("ship-anatomy")}
    ${quote(
      // p.25, verbatim.
      `${p("<b>Position.</b> A ship&rsquo;s Position is the location of the centrepoint of the model&rsquo;s base (likely its flight peg), or the centrepoint of the model if it has no base.")}
       ${p("<b>Heading.</b> A ship&rsquo;s Heading is the direction in which the model is pointing. While spaceships may have any number of weird and exotic designs, it must always be clear during play in which direction the ship is facing, for the purposes of determining its heading. If it isn&rsquo;t obvious from the shape of the miniature, a little mark on the model&rsquo;s base can help to indicate its heading.")}
       ${p("<b>Ship Classes.</b> Each ship has a Ship Class, which defines the statistics for that ship. The available ship classes vary by faction.")}`,
    )}

    ${h(3, "Ship stats")}
    ${quote(
      // p.26, verbatim - the one line that introduces the set.
      p("Ships are defined by a set of stats."),
    )}
    <div class="ltp-stats">
      ${statRow(
        null,
        "Cost",
        // p.26, verbatim.
        p("The cost in (billions of) credits of one ship of this class. This is used during fleet building or when jumping in new ships, depending on the Game Mode."),
      )}
      ${statRow(
        "stat-mass",
        "Mass",
        // p.26, verbatim.
        `${p("A broad description of the size and bulk of a ship. Throughout the rules, when you see the icon ⓜ, replace it with the numerical value of the mass of the unit&rsquo;s ship class. If a rule refers to the Combined Mass of ships, sum the ⓜ of all the individual related ships to form a total.")}
         ${p("Occasionally, when encountering the ⓜ icon, it may be unclear which ship&rsquo;s mass to apply. As a general rule, use the mass of the ship that is actively doing the thing, rather than the ship having the thing done to them.")}`,
      )}
      ${statRow(
        "stat-thrust",
        "Thrust",
        // p.27, verbatim.
        p("The maximum number of inches this ship can travel in a single move."),
      )}
      ${statRow(
        "stat-silhouette",
        "Silhouette",
        // p.27, verbatim. Three paragraphs and all three stay: this stat is
        // three separate rules wearing one name, and any one of them cut leaves
        // a reader who thinks Silhouette is only the other two.
        `${p("Silhouette represents both the physical size of the ship as well as the brightness of its energy signature. The larger and &lsquo;louder&rsquo; the ship, the easier it is for enemy vessels to track, target and hit it, but the more punishment it can withstand.")}
         ${p("A ship&rsquo;s Silhouette value is the highest roll on any attack die that will be considered a hit.")}
         ${p("Each ship enters play with Hull Points (HP) equal to its Silhouette. A ship&rsquo;s HP value is the number of damage tokens required to remove the ship from play.")}`,
      )}
      ${statRow(
        "stat-shields",
        "Shields",
        // p.27, verbatim.
        `${p("Most larger ships are equipped with kinetic field generators, used to absorb and disperse the energy of incoming attacks. A ship&rsquo;s Shields value indicates the strength and sophistication of the defensive shields it possesses.")}
         ${p("A ship&rsquo;s Shields value determines the highest die roll that counts as a successful saving throw when defending against attacks.")}`,
      )}
      ${statRow(
        "arc-primary",
        "Weapons",
        // p.27, verbatim.
        p("The weapons this ship is carrying and in what quantity. Ships may have Primary and/or Auxiliary weapon systems. Weapon systems have a Range (Minimum and Maximum), a number and type of Attack Dice, and a damage value."),
      )}
    </div>

    ${h(3, "Units")}
    ${quote(
      // p.28, verbatim.
      `${p("All the ships in a fleet are composed into Units. A unit can only contain ships of one class. Units can contain up to 3 ships, except for Mass 3 units, which always contain just a single ship.")}
       ${/* p.28 prints a UNIT SIZE TABLE under this paragraph - two rows, Mass
             0-2 to a maximum of 3 and Mass 3 to a maximum of 1. It is dropped.
             The sentence directly above it already says "up to 3 ships, except
             for Mass 3 units, which always contain just a single ship", so the
             table restated one clause of one sentence in a bordered box, and a
             table with two rows and no third column reads as though there is
             something to look up when there is not. */ ""}
       ${p("<b>Unit Coherence.</b> After a unit jumps in, and at the end of its movement step, all the ships in the unit must be within 6&rdquo; of all other ships in that unit.")}`,
    )}

    ${h(4, "Squadrons")}
    ${quote(
      // p.28, verbatim. The Scramble Squadrons action is quoted on the Action
      // Step page, where the actions are, and not repeated here.
      p("Ships of Mass 0 represent small groups of tiny attack craft or starfighters rather than a single starship. Mass 0 ships are also referred to as Squadrons, and can be carried into battle in the bellies of larger ships."),
    )}
    ${aside(
      // p.28, verbatim, and set as a rider rather than as rule text. One number
      // ("twice its Combined Mass") with a bracketed worked example after it and
      // two sentences of bookkeeping about which ship notionally holds them -
      // all of it previously set at the same weight as the rule it qualifies.
      `${p("A unit can carry a number of Squadrons up to twice its Combined Mass. (E.g. a unit of one Mass 2 ship can carry up to 4 Squadrons, a single Mass 3 ship can carry up to 6 Squadrons, and a unit of three Mass 2 ships can carry up to 12.) Those carried Squadrons can be arranged into any number of units.")}
       ${p("For reasons of abstraction and simplicity, Squadrons are carried by &rsquo;the unit&lsquo;, not by an individual ship, and are always considered to be carried by the last surviving ship in the unit. You don&rsquo;t have to destroy the carried Squadrons until the last ship in the carrying unit is destroyed.")}`,
    )}

    ${/* No "Naming your fleet". It is p.24's aside about writing a name on the
          paper Fleet Roster, on a page about what the stats mean - and this app
          IS the fleet roster, with its own rename field, so the one piece of
          advice in it is advice about a thing the reader is not using. */ ""}`;
}

function sectionPrepare(): string {
  return `
    ${h(3, "What you will need to play")}
    ${quote(
      // p.12, verbatim. The rulebook's lead-in ("To play A Billion Suns, you
      // will need the following:") is dropped: the heading above it is our
      // wording of the same sentence, and printing both said it twice. See the
      // verbatim rule at the top of this file - it governs the rules, not a
      // run-in line that only existed to introduce a list in a book with no
      // heading over it.
      `${ul([
         "One or more flat surfaces to play on.",
         "Miniatures or counters to represent your spaceships.",
         "At least a dozen D6 dice.",
         "Two or three each of D8, D10, D12 and D20 dice.",
         "A selection of tokens, gaming gems or spare dice.",
         "A measuring tape in inches.",
       ])}`,
    )}

    ${h(3, "Miniatures")}
    ${quote(
      // p.12, verbatim.
      `${p("A Billion Suns is designed to be played with spaceship miniatures of any scale, from any manufacturer, mounted on any shape or size of base. During play, ship bases are ignored for the purposes of measuring.")}`,
    )}
    ${/* The official range, out in the open under the book's own line about
          miniatures. It is also first in the "Where to get spaceships" list at
          the bottom of the page, but that list is a closed accordion, and the
          official minis should not need opening anything to find. */ ""}
    <div class="ltp-cta">
      <a class="ltp-btn ltp-btn-alt" href="${OFFICIAL_MINIS_URL}" target="_blank" rel="noopener">${icon("link", 17)} Official miniatures by Taiga Creative Studios</a>
    </div>

    ${sectionSpaceships()}

    ${h(3, "The play area")}
    ${quote(
      // p.29, verbatim.
      `${p("You will need one or more flat surfaces to play A Billion Suns across. This game is designed to be played across multiple tables at once, or with your gaming table divided into sections. These separate tables, or sections, are referred to as Sectors.")}
       ${p("You always start with a single sector. Some missions may instruct you to add additional sectors.")}`,
    )}

    ${h(4, "Multiple tables?")}
    ${quote(
      // p.29, verbatim.
      `${p("When setting up a game, your mission may instruct you to &ldquo;Add 1 Sector&rdquo; or &ldquo;Set up 2 Sectors&rdquo;. Simply agree on another flat playable surface to count as the new sector or divide your current play area in two with tape or string to create the additional sector.")}
       ${p("You don&rsquo;t have to divide your table up evenly, and sectors don&rsquo;t even have to be regular shapes. You could even use a nearby side table or counter-top as a sector. Sectors can be as small as 16&rdquo; by 16&rdquo; and still be playable. A Billion Suns is designed to be flexible to the size and shape of each play area &ndash; there is no &lsquo;standard&rsquo; size for any of the sectors. The game works perfectly on any size or shape of table.")}`,
    )}
    ${fold(
      // The summary is the reader's own second thought, in the same italic
      // serif the book's voice is set in - because what is behind it IS the
      // book's voice, answering exactly that.
      `<em class="ltp-fold-ask">No really&hellip; multiple tables?</em>`,
      cool(
        // p.29, verbatim - the sidebar beside the Sectors rules.
        `<p>It will seem weird at first, but playing with multiple opponents across multiple tables creates a joyously chaotic deep-space gaming experience. It is one of the unique elements of A Billion Suns and shouldn&rsquo;t be house-ruled out if you want to experience the game at its best, doubly-so if you are playing with 3 or 4 players.</p>
         <p>It&rsquo;s not as difficult to set up multiple sectors as it might sound. You could play across the kitchen table, a kitchen counter and a flat-seated chair. You could take a normal wargaming table and use masking tape or string to split it up into halves or quarters. If you normally use a number of smaller boards to make up a larger gaming table, just pull the board sections apart an inch or so.</p>`,
      ),
    )}

    ${/* The spaceship-source list is not here any more. It is the last thing
          on the End Phase page, next to the other two shopping folds: buying
          miniatures is a thing you do after a game, not before your first one,
          and "here is a shop" is a bad answer to "what do I need to play"
          when the answer above it is a dozen dice and some counters. */ ""}
`;
}

/**
 * The shopping you only do once you are past your first game: the full token
 * spread and the mission terrain.
 *
 * It sat on Getting Prepared, immediately under "what you will need to play",
 * where it contradicted the thing above it - the six-line list on p.12 is the
 * whole answer to "can I play tonight", and following it with a demand for 5
 * Space Kraken makes it read as though you cannot. It is a better last page
 * than a second first one: by the End Phase the reader has been through a whole
 * round and is deciding what to buy next, which is exactly what this answers.
 */
function biggerGames(): string {
  return `
    ${h(3, "When you&rsquo;re ready for bigger games")}
    ${fold(
      "Tokens",
      quote(
        // p.12, verbatim.
        `<p>You will need a selection of scavenged tokens, gaming gems or spare dice to represent the following:</p>
         ${ul(["CMD tokens.", "Damage tokens.", "Jump points (you can also use small jump gate or navigation buoy miniatures for these).", "Activated tokens", "Easy Target tokens", "Assorted other tokens for the missions."])}
         ${p("Missions sometimes need a variety of different token types. Don&rsquo;t stress about having a matching token design for every variety of token. You can just use different coloured gems, dice or tokens scavenged from other games. As long as everyone knows which tokens represent what during a particular game, you&rsquo;ll be fine.")}`,
      ),
    )}
    ${fold(
      "Other minis &amp; terrain",
      quote(
        // p.13, verbatim.
        `${p("As well as your fleets, the missions in this book require you to have a specific set of miniatures and terrain pieces in your collection. You can use miniatures for these, scratch-build them, or make flat tokens for them.")}
         ${ul([
           "1 Planetoid. A circular object between 4&rdquo;&ndash;8&rdquo; in diameter. (You may very occasionally need a second planetoid, although you can just re-roll the mission if you only have one planetoid.)",
           "3 Facilities, which can be space stations, asteroid bases, weapons platforms or floating space ports.",
           "5 Comsats, or other small nav-buoys, satellites or technological space junk.",
           "5 Container Ships, which I recommend are numbered with some form of markings.",
           "5 Asteroids, each a couple of inches across.",
           "5 Space Kraken, or similar interstellar beasts.",
         ])}
         ${p("You might also choose to make terrain or tokens for the following, but they are not required")}
         ${ul(["3 Gas Clouds", "3 Debris Fields"])}`,
      ),
    )}
    ${sourceList()}`;
}

// ---------------------------------------------------------------------------
// 3. Initiative & Command
// ---------------------------------------------------------------------------

/**
 * The six Core Commands, verbatim from p.50, IN THE BOOK'S ORDER and numbered
 * to match. The order is not alphabetical and not by usefulness - it is the
 * order they are printed in, so somebody holding the book can find the same one
 * in the same place.
 */
const CORE_COMMANDS: [string, string][] = [
  ["All Hands", "After a friendly unit takes its first action in the Action Step, spend 1 CMD token to take a second (different) action with it."],
  ["Executive Oversight", "Re-roll one attack die, initiative die or saving throw."],
  ["Power to Engines", "At the start of a friendly unit&rsquo;s movement step, spend 1 CMD token to move twice during this movement step (pivoting and moving ahead both times)."],
  [
    "Power to Weapons",
    "Before rolling to attack with a friendly unit, spend 1 CMD token to subtract 1 from the result of each attack dice (to a minimum of 1), for the current Salvo. This increases the chance of critical hits but doesn&rsquo;t prevent duds.",
  ],
  [
    "Power to Shields",
    "Before rolling Saving Throws with a friendly unit with a Shields value of 1 or more, spend 1 CMD token to add 1 to this unit&rsquo;s Shields value, for the current Salvo only.",
  ],
  [
    "Red Alert",
    "When a friendly ship without an Activated token would be destroyed, spend 1 CMD token: it isn&rsquo;t destroyed, and regains 1HP instead. At the end of your next activation, if this ship is still in play, it is reduced to 0HP, and you cannot use Red Alert to save it. If a ship jumps out after using Red Alert, it isn&rsquo;t reduced to 0HP and is saved from destruction, but cannot return to play.",
  ],
];

function sectionCommand(): string {
  return `
    ${h(3, "Gain CMD tokens")}
    ${quote(
      // p.30, verbatim, less the Training Fleet aside - that is a note about one
      // scenario's fleet and this page is not about that fleet.
      p("You gain a number of CMD tokens determined by your faction. Unspent CMD tokens are discarded at the end of the round."),
    )}
    ${learnDiagram("cmd-gain")}

    ${h(3, "CMD tokens")}
    ${quote(
      // p.49, verbatim.
      `${p("To use a Command, spend the listed number of CMD tokens. Each Command says when it can be used, and how many CMD tokens are needed to use it. When a CMD token is spent, discard it.")}
       ${p("Unspent CMD tokens are discarded in the End Phase.")}`,
    )}

    ${h(3, "The Core Commands")}
    <div class="ltp-cmds">
      ${CORE_COMMANDS.map(
        ([name, text], i) => `
        <div class="ltp-cmd">
          <p class="ltp-cmd-name"><span class="ltp-cmd-n">${i + 1}</span> ${escapeHtml(name)} <span class="ltp-cmd-cost">1 CMD</span></p>
          <p class="ltp-cmd-text">${massGlyphs(text)}</p>
        </div>`,
      ).join("")}
    </div>

    ${h(3, "Initiative")}
    <p class="ltp-p">At the start of each game round, all players roll for Initiative. (In ABS, you always want to roll low.)</p>
    ${learnDiagram("initiative")}
    ${quote(
      // p.30, verbatim, less the parenthetical cross-reference to Silhouette 3 -
      // that is a mnemonic for a rule the reader has not met yet.
      `${p("All players make an Initiative Check. Roll a number of D6 equal to your faction&rsquo;s Initiative value. Each roll of a 2 or 3 counts as one success; each roll of a 1 counts as two successes.")}
       ${p("The player that rolls the most successes wins the Initiative Check and chooses which player has the Initiative for this round. If two or more players are tied, the tied players sum their dice values: the player with the lowest sum wins the Initiative Check. If still tied, the tied player clockwise from the last player to have Initiative wins the Initiative Check.")}
       ${p("The player(s) that didn&rsquo;t win the Initiative Check receive 1 additional CMD token each.")}`,
    )}`;
}

// ---------------------------------------------------------------------------
// 4. The Jump Phase
// ---------------------------------------------------------------------------

/**
 * The three things you can do on your turn in the Jump Phase, as a picker.
 *
 * They were a bulleted list of three lines and then two headed sections further
 * down that repeated two of them at length, which buried the actual shape of a
 * turn: it is a choice of exactly one of three, and a list does not say
 * "choose". Pressing A, B or C swaps the panel underneath, each with its own
 * animation, so the rules for a choice live inside the choice.
 *
 * Three cards in a row still read as three things you might do in sequence, so
 * a fork hangs off the sentence above them: one stem out of "you do one of the
 * following", an arm across, and a drop into each card. It is the shape you
 * would draw on paper to mean "exactly one of these", and the drop into the
 * card you are reading turns red with that card's top edge, so the diagram
 * tracks the choice instead of just decorating it.
 *
 * Radios and CSS, no JavaScript and nothing in the store. Which option you are
 * looking at is not application state - nothing else on the page depends on it,
 * it should not survive a reload, and routing it through the store would mean a
 * full re-render (and a fresh diagram, restarting mid-animation) on every press.
 * A checked radio also gets keyboard arrow-key switching for free, which a set
 * of buttons would have to implement.
 */
function turnPicker(): string {
  const opts: { k: string; letter: string; name: string; body: string }[] = [
    {
      k: "a",
      letter: "A",
      name: "Open a Jump Point",
      body: `${learnDiagram("jump-point")}
        ${quote(
          // p.30 and p.32, verbatim.
          // The Gravity Well paragraph that used to close this card is gone. It
          // restated the 9" limit a third time in three sentences, and the
          // sentence above it already carries the half of the rule this card is
          // about ("anywhere outside of 9" from a planetoid"); the diagram
          // carries the rest.
          `${p("<b>Open a Jump Point:</b> Take a jump point from the supply and place it into play, anywhere you like.")}
           ${p("During the Jump Phase, you can use your turn to open a new Jump Point, if you have any remaining in your supply. Take a Jump Point from your supply, and place it into play, anywhere outside of 9&rdquo; from a planetoid.")}`,
        )}`,
    },
    {
      k: "b",
      letter: "B",
      name: "Jump In",
      body: `${learnDiagram("jump-in")}
        ${quote(
          // p.30 and p.33, verbatim.
          // The coherence sentence is p.36's, quoted here because the diagram
          // beside this card draws the 6" tie between the ships and this card
          // was the only place on the page that did not say why it is there.
          // An audit found it: a diagram may illustrate a rule the text states
          // and must not be the only thing asserting one.
          `${p("<b>Jump In:</b> Deploy a unit from Reserve.")}
           ${p("During the Jump Phase, you can use your turn to Jump In a single unit from your Reserves area.")}
           ${p("To Jump In a unit, deploy all ships from that unit within 6&rdquo; of a friendly Jump Point.")}
           ${p("<b>Unit Coherence.</b> After a unit jumps in, and at the end of its movement step, all the ships in the unit must be within 6&rdquo; of all other ships in that unit.")}`,
        )}`,
    },
    {
      k: "c",
      letter: "C",
      name: "Pass",
      body: `${learnDiagram("pass")}
        ${quote(
          // p.30, verbatim. "Once all players have passed" sat under the whole
          // picker until Jet moved it here, 2026-12-11: it is the end of the
          // Pass rule, and under the picker it showed beneath Jump In too.
          `${p("<b>Pass:</b> You take no further turns during this Jump Phase.")}
           ${p("Once all players have passed, the Jump Phase ends.")}`,
        )}`,
    },
  ];
  return `
  <div class="ltp-pick">
    ${opts
      .map(
        (o, i) =>
          `<input class="ltp-pick-radio" type="radio" name="jump-turn" id="jt-${o.k}" ${i === 0 ? "checked" : ""}>`,
      )
      .join("")}
    <div class="ltp-pick-fork" aria-hidden="true">
      <i class="ltp-pick-stem"></i>
      <i class="ltp-pick-arm"></i>
      <span class="ltp-pick-drops">
        ${opts.map((o) => `<i class="ltp-pick-drop" data-k="${o.k}"></i>`).join("")}
      </span>
    </div>
    <div class="ltp-pick-rail">
      ${opts
        .map(
          (o) => `<label class="ltp-pick-tab" for="jt-${o.k}">
            <span class="ltp-pick-k">${o.letter}</span>
            <span class="ltp-pick-n">${escapeHtml(o.name)}</span>
          </label>`,
        )
        .join("")}
    </div>
    ${opts.map((o) => `<div class="ltp-pick-panel" data-k="${o.k}">${o.body}</div>`).join("")}
  </div>`;
}

function sectionJump(): string {
  return `
    ${quote(
      // p.30, verbatim.
      `${p("The units in your Fleet start the game in Reserve and must be jumped into the combat zone via jump point during the Jump Phase.")}
       ${p("In the Jump Phase, players take turns, clockwise from the player with Initiative. On your turn, you do one of the following:")}`,
    )}
    ${turnPicker()}`;
}

// ---------------------------------------------------------------------------
// 5. The Tactical Phase
// ---------------------------------------------------------------------------

/**
 * The Tactical Phase, as four pages - ONE PER STEP OF AN ACTIVATION, and
 * nothing else on the rail.
 *
 * It is longer than the other three phases put together and on one page you
 * scrolled past three things to reach the fourth, so each step is its own page
 * at #/rules/tactical/<step>, with a second rail under the heading.
 *
 * There was a fifth stop, "Shoot", holding the Combat chapter. Combat is not a
 * step of an activation - it is what happens inside two of them - and a fifth
 * tab on a rail that otherwise reads select, move, passive, act said it was.
 * It is under Passive Attacks now, which is the first point in a round where an
 * attack is actually resolved and therefore the first place you need it.
 */
export const TACTICAL_SUBS: { id: string; label: string; short: string }[] = [
  { id: "select", label: "Drag to Select a battlegroup", short: "Select" },
  { id: "move", label: "Movement Step", short: "Move" },
  { id: "passive", label: "Passive Attacks Step", short: "Passive" },
  { id: "action", label: "Action Step", short: "Action" },
];

const TACTICAL_PAGES: Record<string, () => string> = {
  // The page reads in the order you do the thing: whose turn it is, how you
  // draw a battlegroup, and only then what activating one puts that battlegroup
  // through. The two p.31 sentences are one block again - they are one thought,
  // and the heading that briefly sat between them made the second read as the
  // start of a new topic when it is the second half of the first.
  //
  // "So what is Mass?" is gone from here. Getting Prepared now carries the
  // whole stat sheet, Mass included, from p.26 - this was the same rule quoted
  // from p.20 four screens into the Tactical Phase, which is a strange place to
  // meet a stat for the first time and a redundant one to meet it for the
  // second.
  select: () => `
    ${quote(
      // p.31, verbatim.
      `${p("In the Tactical Phase, players take turns to activate battlegroups, clockwise from the player with Initiative.")}
       ${p("On your turn, you Drag to Select a battlegroup and activate the units in that battlegroup.")}`,
    )}

    ${quote(
      // p.31, verbatim - five steps, not p.34's three. See the note above.
      `<p>When you Drag to Select a battlegroup:</p>
       ${ol([
         "Select a friendly unactivated unit to be the <i>lead unit.</i>",
         "Select any number of other friendly unactivated units at least partially within 6&rdquo; of the lead unit. The Combined Mass of selected units must be 10 or less.",
         "Activate the units in that Battlegroup.",
         "After a unit activates, give it an &lsquo;Activated&rsquo; token. Once you have finished activating all the units in that battlegroup, the battlegroup is deselected, and you pass play to the next player clockwise.",
         "Once all in-play units have activated, the Tactical Phase ends.",
       ])}`,
    )}
    ${learnDiagram("drag-select")}

    ${h(3, "Step By Step Activation")}
    ${quote(
      // p.35, verbatim.
      `<p>When you activate a battlegroup, you activate all the units in that battlegroup, completing each step with all units before starting the next step:</p>
       ${ol([
         "<b>Movement Step:</b> Move all the units in the battlegroup, one unit at a time, in any order.",
         "<b>Passive Attacks Step:</b> The battlegroup suffers passive attacks.",
         "<b>Action Step:</b> Choose one action for each unit in the battlegroup. (You can choose different actions for different units.) Each ship in the unit takes that action. Resolve all the actions from one unit before starting the next unit.",
       ])}
       ${p("After activating a unit, give it an Activated token.")}`,
    )}`,
  move: () => `
    ${quote(
      // p.36, verbatim.
      `${p("When you move a unit, move each of the ships once, one at a time and in any order.")}
       ${steps([
         [
           "Pivot",
           "To pivot a ship: rotate the ship about its centrepoint by any amount, without changing its position.",
           ["<b>Inertial Strain.</b> If a ship pivots more than 90 degrees in a single pivot, it cannot attack with its primary weapon systems during this activation."],
         ],
         [
           "Move ahead",
           "Move it straight ahead up to its Thrust value in inches. When measuring movement, remember to measure from the ship&rsquo;s Position (its flight peg).",
           // p.37, verbatim, and a rider on this step rather than four
           // paragraphs of its own further down the page. Easy Target is a
           // consequence of how far you moved - it is measured at the end of
           // this step, off the distance this step covered - so it belongs to
           // the step the way Inertial Strain belongs to the pivot.
           [
             "<b>Easy Target.</b> At the end of a ship&rsquo;s Movement Step, if it moved less than 3&rdquo; in total, and didn&rsquo;t Jump In this round, give the unit an &lsquo;Easy Target&rsquo; token. While a unit has an Easy Target token, enemy units targeting this unit may re-roll their attack dice once.",
             "At the start of a unit&rsquo;s activation, discard any Easy Target tokens on it. If a unit Jump Hops or Jumps Out, discard any Easy Target tokens on it.",
           ],
         ],
         [
           "Check coherence",
           "After a unit jumps in, and at the end of its movement step, all the ships in the unit must be within 6&rdquo; of all other ships in that unit.",
         ],
       ])}`,
    )}
    ${learnDiagram("movement")}
    ${quote(
      // p.37, verbatim. Easy Target used to head this block; it is a rider on
      // the Move ahead step now, where the distance it measures is measured.
      `${p("<b>Table Edges.</b> If a ship moves into contact with the edge of a Sector, it immediately stops moving.")}
       ${p("<b>Overlapping Bases.</b> When moving, ships ignore other ships. Ships can end their movement in a position that results in the bases of two models overlapping, as long as the miniatures are stable in their final placement. No two ships can share the same position.")}`,
    )}

    ${h(4, "Doubling your move")}
    ${cmdCard("Power to Engines", "At the start of a friendly unit&rsquo;s movement step, spend 1 CMD token to move twice during this movement step (pivoting and moving ahead both times).")}
    ${learnDiagram("double-move")}`,
  passive: () => `
    ${quote(
      // p.38, verbatim.
      `${p("After moving the units in the battlegroup, there is a Passive Attacks step. Every passive enemy unit that has one or more active units in range and arc of fire of their auxiliary weapons may attack once with their auxiliary weapons, targeting only active units.")}
       ${p("A unit can only make passive attacks once during this battlegroup&rsquo;s activation. It can make further passive attacks in later activations.")}
       ${p("If you have three or more players, the passive players make attacks in turns in a clockwise direction, beginning with the player to the left of the active player.")}`,
    )}
    ${learnDiagram("passive")}
    ${/* The caption the diagram used to carry inside itself, as a title and a
          legend set in a 10px condensed face. A sentence is body copy; it
          belongs under the figure in the page's own font, at the page's own
          size, where it can be read. */ ""}
    <p class="ltp-figcap">When you finish the movement step, all enemy ships make passive attacks once, before you get to make an action.</p>

    ${/* The whole Combat chapter, pp.41-48, lives here now - it was its own
          fifth page on the rail, "Shoot", which made combat look like a fifth
          step of an activation alongside select, move, passive and act. It is
          not a step; it is what happens inside two of them. This is the first
          point in a round where an attack is actually resolved, so it is where
          the attack sequence has to be readable from.

          The "Silhouette and Shields" block that used to head it is gone: those
          three stats are quoted in full on Getting Prepared now, and printing
          p.27 twice was the same passage on two pages of one guide. */ ""}
    ${/* Folded, verbatim (Jet, 1 October 2026: the Passive step "feels a bit too
          detailed"). The step itself is the three paragraphs and the diagram
          above; the combat chapter under it is reference for when an attack is
          actually resolved. Summarising it was the other option and was turned
          down: rules text stays word for word, it just starts closed. */ ""}
    ${fold("How an attack works", `
    ${quote(
      // p.41, verbatim - the line that opens the chapter and says when these
      // rules apply, which is the reason they can live under Passive Attacks.
      p("Whether shooting using the Open Fire action, making Passive Attacks, or resolving hazards such as dangerous space or explosions, &lsquo;Attacks&rsquo; are resolved using these Combat rules."),
    )}

    ${h(4, "Weapon systems, range and arc")}
    ${quote(
      // p.41-42, verbatim.
      `${p("Ships have weapon systems, which are either Primary or Auxiliary. Each weapon system has a minimum and maximum range, an amount and type of attack dice, and an amount of damage caused by successful hits.")}
       ${p("<b>Range.</b> Weapon systems have a minimum and maximum range. To be considered in range of the attacking ship, the target must be no closer than the minimum range of the weapon system, and no further away than the maximum range of the weapon system.")}
       ${p("<b>Attack Dice.</b> A weapon system&rsquo;s Attack Dice value indicates the number and type of dice rolled when attacking with that weapon. For example, an Attack Dice value of &lsquo;4D8&rsquo; means that you roll four eight-sided dice to attack, checking each die individually to see if it scores a hit on the target.")}
       ${p("<b>Damage.</b> A weapon system&rsquo;s Damage value is the number of damage tokens the target receives for each unsaved hit. The Damage value always relates to the Attack Die type.")}
       ${p("<b>Arc of Fire.</b> To attack something, it must lie within that weapon system&rsquo;s arc of fire. Primary Arc of Fire is a 45-degree arc to the front of a ship. Auxiliary Arc of Fire is a 180-degree arc to the front of a ship.")}
       ${p("<b>Line of Sight.</b> To attack something, the target must lie within that ship&rsquo;s line of sight. To check if a ship has line of sight to a target unit or object, draw a straight line between their two positions: if it crosses obscuring terrain, line of sight is blocked; otherwise they have line of sight to each other.")}`,
    )}
    ${damageTable()}

    ${h(4, "Select targets")}
    ${quote(
      // p.43-44, verbatim.
      `${p("When a unit attacks, each ship in the unit chooses its targets separately, then you resolve all the unit&rsquo;s attacks, one target at a time. The attack dice from a single weapon system targeting a given unit are called a Salvo.")}
       ${p(`Each ship may declare one enemy ${gloss("unit")} as a Primary Target and any number of enemy units as Auxiliary Targets.`)}
       ${p("For a unit to be selected as a target, at least one ship from the target unit must lie within range, line of sight and arc of fire of the attacking ship. You can only target neutral or enemy ships.")}
       ${p("<b>Primary Target.</b> When a ship attacks with a primary weapon system, you select a single Primary Target. You attack this primary target with all of your primary attack dice.")}
       ${p("<b>Auxiliary Targets.</b> When a ship attacks with an auxiliary weapon system, you can select any number of Auxiliary Targets. You can divide your auxiliary attack dice as you wish between these Auxiliary Targets, but must declare which dice will attack which target before rolling any attacks.")}`,
    )}

    ${h(4, "Resolve attacks")}
    ${quote(
      // p.44, verbatim.
      `${p("A unit&rsquo;s attacks are grouped into Salvos. A Salvo is all the attack dice of the same type that are attacking the same target. E.g. &ldquo;all the D6 attack dice targeting that unit of Corvettes over there.&rdquo;")}
       ${p("After declaring all your targets, you resolve your Salvos, one at a time. You must fully resolve the current Salvo before moving on to the next Salvo.")}
       <p>To resolve a Salvo, follow this sequence:</p>
       ${ol(["Roll attack dice", "Roll saving throws", "Assign hits", "Apply damage"])}
       ${p("When attacking, all ships in the attacking unit must declare all targets before rolling any attack dice. Commands such as Power to Weapons and Power to Shields apply only to the dice in a given Salvo.")}`,
    )}

    ${h(4, "Roll attack dice")}
    ${quote(
      // p.45, verbatim.
      `${ol([
        "<b>Gather attack dice:</b> The attacking player gathers the attack dice for this Salvo (all the attack dice of the same type assigned to this target).",
        "<b>Roll To Hit:</b> The attacking player rolls the gathered attack dice. Attack dice that roll equal to or under the target&rsquo;s Silhouette value are Hits. An attack dice that rolls a 1 is a Critical Hit.",
        "<b>Discard Misses:</b> Discard attack dice that are misses. (I.e. Attack dice that rolled over the target&rsquo;s Silhouette value, and duds.)",
      ])}
       ${p("<b>Critical Hits.</b> Any attack dice that results in a (natural or modified) 1 is a Critical Hit and adds a bonus hit from the same weapon system. This affects the number of saving throws that must be made, so add another dice of the same type to the pool of hits.")}
       ${p("If Power to Weapons was used, dice rolls of both 1 and 2 cause critical hits. Duds are still duds.")}
       ${p("<b>Duds.</b> You discard attack dice that rolled a dud (which is a die that rolled the maximum value possible on that die type), even if that die would otherwise have scored a hit.")}`,
    )}

    ${h(4, "Roll saving throws")}
    ${quote(
      // p.46, verbatim.
      `${p("Pick up the successful attack dice and add additional dice to the pool for any bonus hits generated by critical hits. These dice are then re-rolled by the target&rsquo;s controller as Saving Throws.")}
       ${ol([
         "Total up the number of hits.",
         "The target&rsquo;s controller makes one saving throw for each hit. Each saving throw must use the same type of dice as the weapon system that caused the hit (making it harder to deflect more powerful weapons).",
         "Any saving throw that rolls equal to or under the target&rsquo;s Shields value deflects one hit. Duds do not deflect hits.",
       ])}`,
    )}

    ${h(4, "Assign hits and apply damage")}
    ${quote(
      // p.46, verbatim.
      `${p("After rolling Saving Throws, the defender assigns the undeflected hits to ships in the target unit, one hit at a time. When a ship is assigned a hit, reduce that ship&rsquo;s HP by the damage value of that weapon, to a minimum of 0HP.")}
       <p>When assigning each hit:</p>
       ${ul([
         "If there is a damaged ship in the unit, assign the hit to that ship.",
         "Otherwise, the defender assigns the hit to a ship in the unit (even one that is out of range of the attack).",
         "You cannot assign hits to ships that have 0HP remaining.",
         "If all the ships in the unit have already been reduced to 0HP, discard the hit.",
       ])}`,
    )}

    ${h(4, "Destroyed ships and explosions")}
    ${quote(
      // p.47, verbatim.
      `${p("After assigning all hits from the current Salvo, any ship that has 0HP is Destroyed.")}
       <p>When a ship is destroyed:</p>
       ${ol([
         "Roll a D6. If you roll equal to or under the ship&rsquo;s ⓜ, it explodes; Explosion Checks are needed for each other unit (friend or foe) within 3&rdquo; to see if they suffer damage.",
         "Drop each carried asset token within 1&rdquo;.",
         "Remove the ship from play.",
       ])}
       ${p("<b>Explosion.</b> When a ship explodes, each other unit (friend or foe) within 3&rdquo; suffers a ⓜD6 attack, causing 1 damage per hit.")}`,
    )}

    ${h(4, "Mother&rsquo;s Wing")}
    ${quote(
      // p.48, verbatim.
      `${p("Large ships can offer protection to their smaller fleet-mates in the form of heavy shielding, point defence coverage, and pure physical bulk. Ships benefitting from such protection are referred to as being &lsquo;Under Mother&rsquo;s Wing&rsquo;.")}
       ${p("Every ship has a Mother&rsquo;s Wing Zone of radius 2ⓜ&rdquo; which can protect friendly units of a lower mass. If every ship in a friendly unit is within the Mother&rsquo;s Wing Zone of a friendly unit of a higher mass, the lower mass unit can use the Shields value of the higher mass unit in place of its own (and may further boost this with Power to Shields).")}
       ${p("<b>Protecting Objectives.</b> When an objective (such as a neutral ship or a facility) is attacked by a player, another player may use the Mother&rsquo;s Wing effect from one of their nearby units to protect that objective (if that objective has a lighter mass).")}`,
    )}
    `)}`,
  action: () => `
    ${quote(
      // p.38, verbatim.
      `${p("After moving and potentially suffering passive attacks, each unit in the battlegroup takes one Action.")}
       ${p("All the ships in a unit take the same action, but different units in the battlegroup can choose different actions. The basic actions are listed below, but factions, ships or scenario rules can provide additional options.")}`,
    )}
    ${learnDiagram("action")}

    ${/* Each section is the boxed rule and then WHATEVER THE BOOK ADDS TO IT,
          with nothing said twice. The book's expanded section for each action
          opens by restating the boxed rule almost word for word ("When a ship
          takes the Scan action, it either scans a single object or ship within
          3"..." against the card's "Scan a single object or ship within 3"...")
          and printing both put the same sentence on screen twice, four
          centimetres apart, in two different typefaces. Open Fire's expansion
          is ONLY that restatement, so it has no prose under its card at all. */ ""}
    ${actionCard("Open Fire", "Attack with all this ship&rsquo;s weapon systems.")}

    ${actionCard("Scan", "Scan a single object or ship within 3&rdquo; or collect any/all Free-floating asset tokens within 3&rdquo;.")}
    ${quote(
      // p.39, verbatim, less the opening restatement. The last two paragraphs
      // say what happens when a UNIT scans rather than a ship, which is the
      // case you actually have at the table and the one this app never printed.
      `${p("Scanning requires no arc of fire; it can target any object or ship within range in any direction. Scan has no built-in effect but might be required to fulfil a contract or some other special rule. When scanning, you must declare a single purpose for that scan.")}
       ${p("When you take the Scan action with a unit, each ship in that unit scans once. The ships in the unit can choose to scan different objects, or the same object for different purposes.")}
       ${p("When you use the Scan action to collect Free-floating asset tokens, all the ships in the unit do that (and cannot scan other things). You collect any or all asset tokens within 3&rdquo; of the unit.")}`,
    )}

    ${actionCard(
      "Scramble Squadrons",
      "Select one Mass 0 unit carried by the unit and deploy it wholly within 6&rdquo;. The scrambled unit takes one action and then receives an Activated token.",
    )}
    ${quote(
      // p.39, verbatim, less the opening restatement. The three timing rulings
      // are the whole reason this section exists: every one of them is a
      // question that comes up the first time somebody scrambles anything.
      `<p>To confirm some timing points:</p>
       ${ul([
         "After scrambling Squadrons, you complete the scrambled unit&rsquo;s action before getting the chance to use All Hands to take a second action with the unit that scrambled them.",
         "The scrambled unit can use All Hands to take a second action after being scrambled.",
         "As Squadrons get scrambled in the Action Step, they won&rsquo;t suffer Passive Attacks this round.",
       ])}`,
    )}

    ${actionCard(
      "Jump Hop",
      "If all the ships in this unit are within 6&rdquo; of a friendly Jump Point, remove all the ships in this unit from play and set them up within 6&rdquo; of a friendly Jump Point in another Sector.",
    )}
    ${quote(
      // p.40, verbatim, less the opening restatement. This lived on the
      // Movement Step page, which was the wrong page by the rule's own words -
      // "a unit can use the Jump Hop action during their activation" - and a
      // reader who met it under Movement could reasonably conclude that jumping
      // is something you do instead of moving rather than instead of firing.
      p("Jump Hop is exclusively for Jumping between sectors. In a game with only a single Sector (such as Combat Training), the Jump Hop action is of no use."),
    )}

    ${actionCard(
      "Jump Out",
      "If all the ships in this unit are within 6&rdquo; of a friendly Jump Point, remove all the ships in this unit from play and place them into your Reserves area.",
    )}
    ${quote(
      // p.40, verbatim, less the opening restatement.
      `${p("When a unit Jumps Out into reserve, it keeps all its tokens, both game tokens and asset tokens. At the end of the game, asset tokens carried by ships in your reserves area count towards revenue and victory conditions: they are safely returned to base.")}
       ${p("If a ship jumps out after using Red Alert, it isn&rsquo;t reduced to 0HP (and is saved from destruction) but cannot return to play.")}`,
    )}
    ${aside(
      // p.40, the boxed Jump Strain rule. It governs both jump actions above, so
      // it sits under the pair rather than inside either one.
      p("<b>Jump Strain:</b> each unit can only jump once per round. A unit that Jumped In during this round cannot Jump Hop or Jump Out later in the same round, and so on."),
    )}

    ${h(3, "A second action")}
    ${cmdCard("All Hands", "After a friendly unit takes its first action in the Action Step, spend 1 CMD token to take a second (different) action with it.")}`,
};

/** The sub-rail: the same control as the main tab strip, one level down. */
function tacticalRail(active: string): string {
  return `
  <nav class="ltp-subrail" aria-label="Tactical Phase steps">
    ${TACTICAL_SUBS.map(
      (t, i) => `
      <a class="ltp-subtab ${t.id === active ? "on" : ""}" href="#/rules/tactical/${t.id}"
         ${t.id === active ? 'aria-current="true"' : ""}>
        <span class="ltp-subtab-n">${i + 1}</span>
        <span class="ltp-subtab-l">${escapeHtml(t.short)}</span>
      </a>`,
    ).join("")}
  </nav>`;
}

// No heading between the rail and the page.
//
// It printed the current step's full name under the rail, which was a third
// telling of the same thing: the rail is directly above it with that step's tab
// lit and numbered, and the body copy names the step again in its own first
// line ("Movement Step: Move all the units in the battlegroup..."). On Drag to
// Select it had become actively wrong - a heading saying "Drag to Select a
// battlegroup" sitting on top of a section headed "An activation, step by
// step", which is about something else.
function sectionTactical(sub?: string): string {
  const at = TACTICAL_SUBS.find((t) => t.id === sub) ?? TACTICAL_SUBS[0]!;
  return `
    ${tacticalRail(at.id)}
    ${TACTICAL_PAGES[at.id]!()}`;
}

/** The attack die to damage table, p.42. Four rows, so it reads as a figure. */
function damageTable(): string {
  const rows: [string, string][] = [
    ["D6", "1"],
    ["D8", "2"],
    ["D10", "3"],
    ["D12", "5"],
  ];
  return `
    <figure class="ltp-fig">
      <table class="ltp-table">
        <caption>Attack die damage values</caption>
        <thead><tr><th scope="col">Attack die</th><th scope="col">Damage</th></tr></thead>
        <tbody>${rows.map(([d, dmg]) => `<tr><td><b>${d}</b></td><td>${dmg}</td></tr>`).join("")}</tbody>
      </table>
      <figcaption>Each shape of attack dice always causes the same amount of damage. If you remember this, it will make calculating damage easier during play.</figcaption>
    </figure>`;
}

// ---------------------------------------------------------------------------
// 6. End Phase & scoring
// ---------------------------------------------------------------------------

function sectionEnd(): string {
  return `
    ${/* No "The End Phase" h3 here: the page title above already says End
          Phase. Cut with the action headings, 2026-12-11. */ ""}
    ${quote(
      // p.31, verbatim.
      `<p>In the End Phase:</p>
       ${ol([
         "Check the scoring conditions on contracts or missions.",
         "Clear all &rsquo;Activated&lsquo; tokens.",
         "Resolve any other &rsquo;End Phase&lsquo; game effects.",
         "Discard all unused CMD tokens.",
         "Begin a new Round.",
       ])}`,
    )}
    ${h(3, "Your first game")}
    ${quote(
      // p.11 and p.60, verbatim.
      `${p("To get started with A Billion Suns, read the Core Rules section, gather some miniatures to represent the Training Fleets then play the two Basic Training missions: Combat Simulator and Management Training.")}
       ${p("I recommend you play the Combat Simulator scenario first, to learn the basics of moving and shooting, then play the Management Training scenario next, to learn how to manage jumping in and reinforcing your fleet.")}`,
    )}
    ${learnDiagram("deployment")}
    <!--
      Both Basic Training scenarios, because the paragraph directly above tells
      you to play both and recommends the order. Management Training had a
      working handler (new-training) and no button anywhere in the app to fire
      it - it has never been reachable - so the app was naming a mission it
      would not set up, and the whole Shipyard half of Play Mode was
      unreachable outside a Hypergrowth fleet you had built yourself.

      Combat Simulator keeps the filled button and goes first: that is the order
      the quote recommends, and it is the one that teaches moving and shooting.
    -->
    <div class="ltp-launch">
      <button class="ltp-btn ltp-btn-go" data-action="learn-launch">${icon("flag", 17)} Set up the Combat Simulator</button>
      <button class="ltp-btn ltp-btn-alt" data-action="new-training" data-mode="management-training">${icon("flag", 17)} Set up Management Training</button>
      <p class="ltp-launch-note">Combat Simulator builds the Training Fleet and drops you straight into Play Mode with the phase tracker running. Management Training opens on its setup brief first &mdash; it is played across two Sectors and starts the same hulls in a Shipyard, to requisition as you go &mdash; and has its own Play Mode button on the roster.</p>
    </div>

    ${biggerGames()}

    ${h(3, "Get the rulebook")}
    <div class="ltp-cta">
      <a class="ltp-btn ltp-btn-buy" href="${BUY_URL}" target="_blank" rel="noopener">${icon("book", 18)} Buy A Billion Suns 2E</a>
      <a class="ltp-btn ltp-btn-alt" href="./ABS-2E-Quick-Reference.pdf" target="_blank" rel="noopener">${icon("scroll", 17)} Quick Reference (PDF)</a>
      <a class="ltp-btn ltp-btn-alt" href="#/fleets">${icon("fleets", 17)} Build a fleet</a>
    </div>
    <p class="ltp-p ltp-p-note">A Billion Suns is by Mike Hutchinson, published by Osprey Games. This app is an unofficial companion.</p>`;
}

// ---------------------------------------------------------------------------
// The page
// ---------------------------------------------------------------------------

const SECTIONS: Record<string, (sub?: string) => string> = {
  eras: sectionEras,
  prepare: sectionPrepare,
  command: sectionCommand,
  jump: sectionJump,
  tactical: sectionTactical,
  end: sectionEnd,
};

/**
 * Every page, in reading order, each carrying the route it lives under.
 *
 * The rail shows all six even though they are split across two routes. Two
 * separate URLs was the right call - a link should say whether it is the front
 * of the game or the rules - but a rail that showed only the two or only the
 * four made the other half of the walkthrough invisible from where you were
 * standing, so you had to already know #/rules existed to get to it. One rail,
 * six stops, and pressing one changes the URL root as well as the page.
 */
interface LearnPage extends LearnTab {
  root: "#/learn" | "#/rules";
}

const ALL_PAGES: LearnPage[] = [
  ...LEARN_TABS.map((t) => ({ ...t, root: "#/learn" as const })),
  ...RULES_TABS.map((t) => ({ ...t, root: "#/rules" as const })),
];

const pageHref = (t: LearnPage): string => `${t.root}/${t.id}`;

/**
 * Every page in reading order, with the Tactical Phase expanded into its five
 * steps. The tab rail still shows six stops - this is only what Previous and
 * Next walk, so paging through does not skip four fifths of the longest phase.
 */
interface Stop {
  href: string;
  label: string;
}
const READING_ORDER: Stop[] = ALL_PAGES.flatMap((t) =>
  t.id === "tactical"
    ? TACTICAL_SUBS.map((x) => ({ href: `#/rules/tactical/${x.id}`, label: `${t.label}: ${x.label}` }))
    : [{ href: pageHref(t), label: t.label }],
);

/**
 * The tab strip. Rendered twice, identically, and placed by CSS: once inside
 * the sticky header for pointer-sized screens, once in a bar fixed to the
 * bottom of the viewport for phones. Two copies rather than one moved node,
 * because moving it would mean the header's height changes between breakpoints
 * in JS, and the sticky offset is measured from CSS.
 *
 * A thin rule between Prepare and Command marks where one route ends and the
 * other begins - enough to show the rail has two halves, without making that
 * anybody's problem to understand before they press something.
 */
function tabStrip(active: string, place: "top" | "bottom"): string {
  return `
  <nav class="ltp-tabs ltp-tabs--${place}" aria-label="Learn to Play pages">
    ${ALL_PAGES.map(
      (t, i) => `
      <a class="ltp-tab ${t.id === active ? "on" : ""} ${t.root === "#/rules" && i > 0 && ALL_PAGES[i - 1]!.root === "#/learn" ? "is-split" : ""}"
         href="${pageHref(t)}" data-ltp-tab="${t.id}" ${t.id === active ? 'aria-current="true"' : ""}>
        ${icon(t.ico, 17, "ltp-tab-ico")}
        <span class="ltp-tab-l">${escapeHtml(t.short)}</span>
        <span class="ltp-tab-n">${i + 1}</span>
      </a>`,
    ).join("")}
  </nav>`;
}

/**
 * What the game is, above everything else on the very first page.
 *
 * Two sentences of the book's own back-cover copy, then the author's own
 * one-line summary of the two facts that decide whether somebody keeps reading:
 * it alternates activations, and it does not care whose spaceships you own.
 * Only on the first page - the rest are arrived at by somebody already reading,
 * and repeating the pitch on each would be furniture.
 *
 * Then what this guide is and is not, before anybody has spent time on it. It
 * teaches the basics and the flow so you can decide whether 2E is for you; it
 * is not a substitute for the book, and somebody who reads all eight pages and
 * then finds out they still cannot play has been wasted. Said here, in bold,
 * rather than apologised for at the end. The caps are the author's.
 */
const GAME_PITCH = `
  <p class="ltp-pitch">A Billion Suns is a tabletop science-fiction miniatures wargame of interstellar
  combat for 2&ndash;4 players. You command a fleet of mighty battleships, sleek destroyers and agile
  fighters, and battle for supremacy of the stars.</p>
  <p class="ltp-pitch ltp-pitch-2">It is an alternating activations space wargame. It&rsquo;s miniature-agnostic.</p>
  <div class="ltp-scope">
    <p>This guide will teach you the BASICS of the game and give you A SENSE OF THE FLOW.
    It can help you understand IF YOU WANT TO GET INTO ABS2E.</p>
    <p>You will need to buy the <a href="${BUY_URL}" target="_blank" rel="noopener">RULEBOOK</a>
    to actually play a full game.</p>
  </div>`;

/**
 * How far through the guide you are, in the header beside the title.
 *
 * Not a scrollbar for this page: the ten stops in READING_ORDER are one read,
 * and the question somebody halfway down the Tactical Phase is asking is "how
 * much of this is left", not "how much of page six is left". So the trough
 * carries both - the pages behind you are already filled in, and the page you
 * are on fills as you scroll it. Reaching the bottom of a page leaves the fill
 * exactly on the next page's boundary, which is what makes pressing Next feel
 * like it continues rather than restarts.
 *
 * It sits in the header row and not as a full-width line under the tab strip,
 * where a reading bar normally goes, because that edge already carries two
 * coloured rules that mean something else: blue under the tab you are on, red
 * under the two pages belonging to the other route. A third line there was read
 * as a third kind of tab marker rather than as progress. Boxed, and captioned
 * with the count, it cannot be mistaken for either.
 *
 * The fill is rendered at the page's own starting fraction so a cold load shows
 * the right amount before any script runs; syncLearnProgress in main.ts takes
 * it from there. The caption counts stops, so the Tactical Phase's five steps
 * are five of them - it is the same path the Previous/Next pager walks, and a
 * count that disagreed with the buttons under it would be worse than no count.
 * The bar itself is aria-hidden with no role="progressbar": a value that
 * changes on every scroll frame is a screen reader talking over the page, and
 * the caption already says the same thing in words that hold still.
 */
// No "1 of 9" beside the bar any more. It counted reading stops, and the
// Tactical Phase is five of them, so it said "of 9" over a strip of six tabs
// and never matched what the eye could count. The bar and the lit tab say
// where you are.
function progressBar(at: number, of: number): string {
  const start = of > 0 ? at / of : 0;
  return `
  <div class="ltp-prog" data-ltp-prog data-at="${at}" data-of="${of}">
    <span class="ltp-prog-track" aria-hidden="true">
      <i class="ltp-prog-fill" style="transform: scaleX(${start.toFixed(4)})"></i>
    </span>
  </div>`;
}

const pagerBtn = (dir: "prev" | "next", t: Stop): string => `
  <a class="ltp-pager-btn ltp-pager-${dir}" href="${t.href}" data-page-name="${escapeHtml(t.label)}">
    ${dir === "prev" ? icon("chevronLeft", 16) : ""}
    <span class="ltp-pager-txt">
      <span class="ltp-pager-dir">${dir === "prev" ? "Previous" : "Next"}</span>
      <span class="ltp-pager-name">${escapeHtml(t.label)}</span>
    </span>
    ${dir === "next" ? icon("chevronRight", 16) : ""}
  </a>`;

/**
 * Previous and Next walk the Jump Phase's A/B/C cards before they leave the
 * page. Jet, 2026-12-11: "the next should actually go to the next subphase ...
 * when on jump point the next button should go to the jump in." So on Open a
 * Jump Point, Next shows Jump In; on Jump In it shows Pass; only on Pass does it
 * go on to the next page. Previous walks back the same way.
 *
 * The picker is radios with no store state (see turnPicker), so this is DOM
 * work too: check the neighbouring radio, bring the cards into view, and relabel
 * both buttons. Returns false when there is no card to step to, and the link
 * then navigates as normal.
 */
function pickerRadios(): HTMLInputElement[] {
  return [...document.querySelectorAll<HTMLInputElement>(".ltp-pick-radio")];
}

export function stepLearnPicker(btn: HTMLElement): boolean {
  const radios = pickerRadios();
  const i = radios.findIndex((r) => r.checked);
  const j = i + (btn.classList.contains("ltp-pager-next") ? 1 : -1);
  if (i < 0 || j < 0 || j >= radios.length) return false;
  radios[j]!.checked = true;
  syncLearnPager();
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelector(".ltp-pick")?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
  return true;
}

/** Relabel Previous and Next for the card that is open. Also run after every
 *  paint, because morphing puts the rendered page names back. */
export function syncLearnPager(): void {
  const radios = pickerRadios();
  const i = radios.findIndex((r) => r.checked);
  const name = (k: number): string | undefined => {
    const r = radios[k];
    return r ? document.querySelector(`.ltp-pick-tab[for="${r.id}"] .ltp-pick-n`)?.textContent ?? undefined : undefined;
  };
  for (const [sel, k] of [[".ltp-pager-prev", i - 1], [".ltp-pager-next", i + 1]] as const) {
    const btn = document.querySelector<HTMLElement>(sel);
    const label = btn?.querySelector(".ltp-pager-name");
    if (!btn || !label) continue;
    const want = (i >= 0 && name(k)) || btn.dataset["pageName"] || "";
    if (label.textContent !== want) label.textContent = want;
  }
}

/** The first page of Learn to Play, the only one that carries the WarLore
 *  footer (Jet, 2026-12-11: it "doesn't belong on these learn to play
 *  subpages, just on that landing"). */
export function isLearnLanding(state: AppState): boolean {
  if (state.route.view !== "learn") return false;
  const tab = state.route.tab;
  return !tab || tab === LEARN_TABS[0]!.id || !LEARN_TABS.some((t) => t.id === tab);
}

export function learnView(state: AppState): string {
  const root = state.route.view === "rules" ? "#/rules" : "#/learn";
  const routeTab = state.route.view === "learn" || state.route.view === "rules" ? state.route.tab : undefined;
  // Match on the route AND the tab: "command" only means the Command Phase
  // under #/rules, and an unknown tab falls back to the first page of the route
  // that was actually asked for.
  const tab =
    ALL_PAGES.find((t) => t.root === root && t.id === routeTab) ?? ALL_PAGES.find((t) => t.root === root)!;

  // Previous and next walk READING_ORDER, straight across the boundary between
  // the two routes and through the Tactical Phase's five steps, so the
  // read-it-in-order path is one path.
  const sub = state.route.view === "rules" ? state.route.sub : undefined;
  const here = tab.id === "tactical" ? `#/rules/tactical/${sub ?? TACTICAL_SUBS[0]!.id}` : pageHref(tab);
  const at = Math.max(0, READING_ORDER.findIndex((x) => x.href === here));
  const prev = READING_ORDER[at - 1];
  const next = READING_ORDER[at + 1];

  return `
  <main class="ltp" data-ltp-active="${escapeHtml(tab.id)}">
    <header class="ltp-head">
      <div class="ltp-head-in">
        <div class="ltp-head-id">
          <p class="ltp-head-title">${root === "#/rules" ? "The rules" : "Learn to Play"}</p>
        </div>
        ${progressBar(at, READING_ORDER.length)}
      </div>
      ${tabStrip(tab.id, "top")}
    </header>
    <div class="ltp-body">
      <section class="ltp-sec" id="ltp-${tab.id}" aria-labelledby="ltp-h-${tab.id}">
        ${at === 0 ? LEARN_VIDEO + GAME_PITCH : ""}
        <header class="ltp-sec-head">
          <h2 class="ltp-sec-title" id="ltp-h-${tab.id}">${escapeHtml(tab.label)}</h2>
        </header>
        ${glossify(SECTIONS[tab.id]!(sub))}
      </section>
      <nav class="ltp-pager" aria-label="Learn to Play pages">
        ${prev ? pagerBtn("prev", prev) : `<span class="ltp-pager-gap"></span>`}
        ${next ? pagerBtn("next", next) : `<span class="ltp-pager-gap"></span>`}
      </nav>
    </div>
    ${tabStrip(tab.id, "bottom")}
  </main>`;
}
