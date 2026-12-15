import type { AllianceSpecies, Era, Faction, FleetHvp, FleetUnit, GameMode, Hvp, ShipClass, Weapon } from "../src/types.ts";
import { ALLIANCE_SPECIES, MODE_BUILDER_SHAPE } from "../src/types.ts";
import { validateFleet, type ValidationIssue } from "../src/validation.ts";
import abs2eWordmark from "./brand/abs-wordmark.svg?raw";
import { hintPopover } from "./hints.ts";
import bookCover from "./brand/abs2e-cover.jpg";
import { GENERIC_HVP } from "../src/data/index.ts";
import { canRollName } from "../src/hvp-names.ts";
import {
  JUNKSPACE_SHIPS,
  PILOT_PERKS,
  STARTING_DEBT_K,
  OUTFIT_BUDGET_K,
  DEBT_CLEAR_GAMES,
} from "../src/data/junkspace.ts";
import { PERKS_BY_CLASS } from "../src/data/junkspace-solo.ts";
// The three pilot marks the outfit builder draws. On the printed sheet a class
// was a word in the same 9.5px caps as everything else around it, and a Gunner,
// a Hauler and a Junker are the one thing on a crew sheet that is a character
// rather than a number.
import gunnerIcon from "./pilots/gunner.png";
import haulerIcon from "./pilots/hauler.png";
import junkerIcon from "./pilots/junker.png";

const PRINT_PILOT_ICON: Record<string, string> = {
  Gunner: gunnerIcon,
  Hauler: haulerIcon,
  Junker: junkerIcon,
};
import { TRAINING_FLEET } from "../src/data/training-fleet.ts";
import { ACTIVATION_STEPS, CORE_ACTIONS, CORE_COMMANDS, ROUND_PHASES } from "../src/data/commands.ts";
import { deriveCommandEffects, effectiveCost } from "../src/command-effects.ts";
import type { CommandCostChange, CommandEffects, RuleSource } from "../src/command-effects.ts";
import { allFactions, factionsByEra, findFaction, makeCatalog, ERA_ORDER } from "./catalog.ts";
import { costBreakdown, credits, creditsText, escapeHtml, pluralise, ruleText } from "./format.ts";
import { markdownEditor, renderMarkdown } from "./richtext.ts";
import {
  commandRow,
  diceRow,
  emblemMark,
  creditsGlyph,
  icon,
  statChips,
  statChipList,
  tacticalDiagram,
} from "./icons.ts";
import {
  LIB_PAGE,
  iconLibraryGrid,
  iconPickGrid,
  libraryUrl,
  queryTerms,
} from "./emblems.ts";
import pkg from "../package.json";
import { learnDiagram } from "./diagrams.ts";
import { imageSrc } from "./image-store.ts";
import { FACTION_LORE } from "./faction-lore.ts";
import type { AppState } from "./state.ts";
import { activeList, activeOutfit, createTrainingList, DEFAULT_PRINT, PAPER } from "./state.ts";
import type { PlayState, SavedList, UnitPosition } from "./storage.ts";
import { isTrainingMode, storageBytes } from "./storage.ts";
import { FleetSync } from "./fleet-sync.ts";
import { appUrl } from "./page-path.ts";
import { soloListView, soloOutfitView, newOutfitModal, logGameModal } from "./solo.ts";
import { learnView, isLearnLanding, BUY_URL, spaceshipGroups } from "./learn.ts";

// The whole app renders from state into #app. Interactive elements carry
// data-action attributes; actions.ts owns all event handling.

const MODE_LABEL: Record<GameMode, string> = {
  "combat-simulator": "Combat Simulator",
  "management-training": "Management Training",
  armageddon: "Armageddon",
  "age-of-unity": "The Age of Unity",
  hypergrowth: "Hypergrowth",
  junkspace: "Junkspace",
};

const MODE_ERA: Partial<Record<GameMode, Era>> = {
  armageddon: "Armageddon",
  "age-of-unity": "Age of Unity",
  hypergrowth: "Hypergrowth",
};

// ---------------------------------------------------------------------------
// Basic Training guided tutorials (rules p.62-68), shown above the builder
// for the two training modes and inside Play Mode.
// ---------------------------------------------------------------------------

interface GuideStep {
  title: string;
  /** Lead paragraph. Verbatim from the rulebook. */
  text?: string;
  /** Sub-points / table rows the book prints as a bulleted or tabulated list. */
  points?: string[];
  diagram?: "deployment" | "arcs";
}

// The two Basic Training scenarios, transcribed VERBATIM from the rulebook
// (Combat Simulator p.62-64, Management Training p.65-68), not summarised. The
// book's own section headings are the step titles, and sub-rules the book
// prints as lists are carried in `points`. Only mechanical smoothing is applied:
// dropped "see page XX" cross-references, and the circled-M mass symbol rendered
// as ⓜ. This is the source of both the on-screen guide and the printable "Steps"
// sheet, so a player reads the real, complete rules either way.
const TRAINING_GUIDES: Partial<Record<GameMode, { intro: string; steps: GuideStep[]; notes: GuideStep[] }>> = {
  "combat-simulator": {
    intro:
      "This scenario is intended as a two-player tutorial, to be played as your first game of A Billion Suns. It is a simple era of play that provides a pre-set fleet, a limited set of ship classes, and simple setup and victory conditions. It focuses on teaching you the basics of activating your fleet: moving and attacking. Combat Simulator operates in basically the same way as Armageddon and so acts as a tutorial for that era of play too. To play, you either build your own ¢300bn fleet or use the Training Fleet. At the start of the game, all your units start in your Reserves area, and will be jumped in during the first Round.",
    steps: [
      {
        title: "Setup",
        text: 'Clear a play area roughly 4 feet by 3 feet. Pick or roll for a Central Objective and place it in the middle of the board. Deploy 3 Jump Points for each player, according to the setup diagram: the two flank Jump Points sit at the table\'s side edges, 5" in from your own edge and 24" apart; the central Jump Point is 15" in from your own edge, on the centreline.',
        diagram: "deployment",
      },
      {
        title: "Central Objective",
        text: "Pick or roll for a Central Objective and place a single object of the selected type in the centre of the play area.",
        points: ["D6 1-2: ComSat", "D6 3-4: Facility", "D6 5-6: Planetoid"],
      },
      {
        title: "High Value Personnel",
        text: "Before the game, gather three High Value Personnel (HVP) tokens or miniatures that are distinguishable as belonging to you. Place them on friendly ships of Mass 1 or higher. HVP tokens are asset tokens. Units can carry any number of HVP tokens. All three of your HVP are Seasoned Captains.",
        points: [
          "Seasoned Captain: Units in this unit's battlegroup can use the Red Alert command for 0 CMD, once per Round.",
          "Red Alert (1 CMD): When a friendly ship without an Activated token would be destroyed, spend 1 CMD token: it isn't destroyed, and regains 1HP instead. At the end of your next activation, if this ship is still in play, it is reduced to 0HP, and you cannot use Red Alert to save it.",
        ],
      },
      {
        title: "Special rules",
        points: [
          "Initiative Checks: During Basic Training, your Initiative Value is 3D6.",
          "Rapid Ingress: All units Jump In during the Round 1 Jump Phase.",
          "Blockading Objectives: You can Blockade enemy Jump Points and the central objective. (Blockading a Jump Point doesn't affect who it belongs to, or stop its owner from Jumping In or Jump Hopping with it.) While you have the greatest Combined Mass of friendly ships within 6\" of an objective, you are Blockading it. In the case of a tie, the player with the greatest number of friendly ships within 6\" is Blockading it. (In the case of a further tie, no player is Blockading it.)",
        ],
      },
      {
        title: "Victory points",
        points: [
          "In each End Phase: gain 2VP for each enemy flank Jump Point you are blockading.",
          "Gain 5VP if you are blockading the enemy's central Jump Point.",
          "Gain 3VP if you are blockading the central objective.",
          "At the end of the game: gain 2VP for each enemy HVP token you are carrying.",
        ],
      },
      {
        title: "Game end and victory",
        text: "The game ends at the end of Round 4 and the player with the most VP is the winner.",
      },
    ],
    notes: [
      {
        title: "Carrying Squadrons",
        text: "When you deploy your Heavy Cruiser or Frigate, you can load units of Fighters and Bombers into them, or you can deploy those units directly. A unit can carry a number of Squadrons up to twice its Combined Mass, so the Heavy Cruiser can carry up to six Fighter or Bomber Wings; the Frigate can carry four; and a unit of three Corvettes can carry up to 12.",
      },
    ],
  },
  "management-training": {
    intro:
      "This scenario is intended as a two-player tutorial, to be played as your second game of A Billion Suns, once you have played the Combat Simulator scenario. It focuses on teaching you the basics of managing your resources: requisitioning and jumping in ships as and where you need them, as well as playing across multiple tables. Management Training operates very similarly to the Hypergrowth game mode and so acts as a tutorial for that.",
    steps: [
      {
        title: "Shipyard",
        text: "At the start of a game of Management Training, the ships in your Training Fleet start in your Shipyard, and must be requisitioned before you can jump them in. When you requisition your Heavy Cruiser or Frigate, you can load units of Fighters and Bombers into them, or you can deploy those units individually. The Heavy Cruiser can carry two units of Mass 0 ships, the Frigate can carry one. You can pick and choose from the ships in your Shipyard to form units of any size you like, deciding only at the point you requisition them.",
      },
      {
        title: "Setup",
        text: "Divide your play area into two roughly equal sections (or use two different surfaces, like a table and a counter-top) to represent two separate Sectors of space. You can't fly ships between these two Sectors, you have to Jump Hop between them.",
        points: [
          "ComSats: Deploy 3 ComSats, the first anywhere on the first Sector and the other two anywhere on the other Sector.",
          "Jump Points: Each player starts the game with 3 Jump Points in their supply.",
          "Start the game: Once you have the tables and ComSats set up, begin Round 1.",
        ],
      },
      {
        title: "Initiative Checks",
        text: "During Basic Training, your Initiative Value is 3D6.",
      },
      {
        title: "Requisitioning units",
        text: "You start with no units in play and nothing in Reserve; the ships in your fleet are all in your Shipyard. You must spend credits (initially putting you into debt) to Requisition units from your Shipyard. In the Jump Phase, when you want to jump in a unit, first requisition it: spend a CMD token to use the Requisition command, check off the ships from your Roster Sheet, and jump the appropriate miniatures into play. You start with 0 credits, and recover that expenditure by earning credits from the objectives. There are a maximum of ¢100bn credits available to earn on each of the three game rounds, so be careful not to spend outside your means.",
      },
      {
        title: "Reinforcements",
        text: "When a ship is destroyed, it returns to your Shipyard and can be requisitioned again as a reinforcement. This represents the massive wealth and construction power of your corporation. If you are prepared to keep paying for more ships, you can keep deploying more ships: just keep an eye on your balance sheet.",
      },
      {
        title: "Earning credits",
        points: [
          "Secure Sectors: In each End Phase, you gain ¢20bn for each Sector you control. You control a Sector if you are the player with the greatest number of ships in that Sector. In the case of a tie, the tied player with the greatest Combined Mass in that Sector controls it.",
          "Infowar: In each End Phase, you gain ¢20bn for each ComSat you are Blockading.",
        ],
      },
      {
        title: "Winning the game",
        text: "At the end of the third game round, the game ends and the player with the most credits is the winner.",
      },
    ],
    notes: [],
  },
};

// `firstSession` opens the band outright for a player who has never been here;
// after that it collapses to its title bar, because a tutorial you have already
// read is a wall of text between you and the builder. The steps inside keep
// their own open/closed state either way.
function trainingGuide(mode: GameMode, firstSession: boolean): string {
  const g = TRAINING_GUIDES[mode];
  if (!g) return "";
  const pointsHtml = (points?: string[]) =>
    points && points.length
      ? `<ul class="guide-points">${points.map((p) => `<li>${ruleText(p)}</li>`).join("")}</ul>`
      : "";
  const stepHtml = (s: GuideStep, n?: number) => `
      <details class="guide-step ${n ? "" : "guide-step-note"}" ${n === 1 ? "open" : ""}>
        <summary>${n ? `<span class="guide-step-n">${n}</span>` : ""}${escapeHtml(s.title)}</summary>
        <div class="guide-step-body">
          ${s.text ? `<p>${ruleText(s.text)}</p>` : ""}
          ${pointsHtml(s.points)}
          ${s.diagram ? tacticalDiagram(s.diagram) : ""}
        </div>
      </details>`;
  const steps = g.steps.map((s, i) => stepHtml(s, i + 1)).join("");
  const notes = g.notes.map((s) => stepHtml(s)).join("");
  return `
  <section class="guide-band">
    <details class="guide-shell" data-persist="guide" ${firstSession ? "open" : ""}>
      <summary class="guide-title">${icon("book", 16)} Guided tutorial</summary>
      <div class="guide-inner">
        <p class="guide-intro">${escapeHtml(g.intro)}</p>
        ${steps}
        ${
          notes
            ? `<h4 class="guide-notes-title">Good to know</h4>
               <p class="guide-notes-sub">Rules that apply throughout the game, not a step you take once.</p>
               ${notes}`
            : ""
        }
      </div>
    </details>
  </section>`;
}

// A dense, fully-expanded print rendering of the same guide content used by
// trainingGuide() above - full sentences in a numbered list, not collapsible
// chips, so it reads as an at-table reference sheet rather than a UI widget.
function trainingPrintBlocks(mode: GameMode): string {
  const g = TRAINING_GUIDES[mode];
  if (!g) return "";
  const subPoints = (points?: string[]) =>
    points && points.length
      ? `<ul class="ref-list ref-subpoints">${points.map((p) => `<li>${ruleText(p)}</li>`).join("")}</ul>`
      : "";
  const stepItems = g.steps
    .map(
      (s) => `<li><b>${escapeHtml(s.title)}${s.text ? ":" : ""}</b>${s.text ? " " + ruleText(s.text) : ""}${subPoints(
        s.points,
      )}${s.diagram ? tacticalDiagram(s.diagram) : ""}</li>`,
    )
    .join("");
  const noteItems = g.notes
    .map((s) => `<li><b>${escapeHtml(s.title)}:</b> ${ruleText(s.text ?? "")}${subPoints(s.points)}</li>`)
    .join("");
  return `
    <p class="print-guide-intro">${ruleText(g.intro)}</p>
    <div class="ref-block">
      <ol class="ref-list ref-list-numbered">${stepItems}</ol>
    </div>
    ${
      noteItems
        ? `<h3 class="sheet-section">Good to know</h3>
           <p class="print-note" style="padding:0 0 8px">Rules that apply throughout the game, not a step you take once.</p>
           <div class="ref-block"><ul class="ref-list">${noteItems}</ul></div>`
        : ""
    }`;
}

// ---------------------------------------------------------------------------
// Composite ship class ids: Free Play units may borrow from any faction, so
// their shipClassId is stored as "factionId/shipId".
// ---------------------------------------------------------------------------

export function resolveShip(
  shipClassId: string,
  faction: Faction | undefined,
  customs: Faction[],
): { ship: ShipClass; owner: Faction } | undefined {
  if (shipClassId.includes("/")) {
    const [fid, sid] = shipClassId.split("/");
    const owner = findFaction(fid ?? "", customs);
    const ship = owner?.ships.find((s) => s.id === sid);
    return ship && owner ? { ship, owner } : undefined;
  }
  const ship = faction?.ships.find((s) => s.id === shipClassId);
  return ship && faction ? { ship, owner: faction } : undefined;
}

/**
 * Fleet units in reading order: lightest Mass first, then cost, then name.
 * Every view that lists units uses this, so the roster, the printed sheet and
 * both Play Mode panels present the fleet in the same order - the order the
 * book's own ship-class tables use. Unresolved units sort last rather than
 * disappearing. Returns a new array; never sorts the stored fleet in place.
 */
function unitsByMass(units: FleetUnit[], faction: Faction | undefined, customs: Faction[]): FleetUnit[] {
  const key = (u: FleetUnit) => {
    const r = resolveShip(u.shipClassId, faction, customs);
    return r ? { mass: r.ship.mass, cost: r.ship.cost, name: r.ship.name } : { mass: Infinity, cost: Infinity, name: "" };
  };
  return [...units].sort((a, b) => {
    const x = key(a);
    const y = key(b);
    return x.mass - y.mass || x.cost - y.cost || x.name.localeCompare(y.name);
  });
}

export function hvpById(id: string, faction: Faction | undefined): Hvp | undefined {
  return faction?.hvp.find((h) => h.id === id) ?? GENERIC_HVP.find((h) => h.id === id);
}

/**
 * Every rule actually in play for a list: the faction rule plus each carried
 * HVP's rule. Feeds the command reader, so the command lists can show what this
 * particular fleet's rules do to them instead of telling the player to go and
 * look it up mid-game.
 */
function rulesInPlay(list: SavedList, faction: Faction | undefined): RuleSource[] {
  const rules: RuleSource[] = faction ? [{ name: faction.rule.name, text: faction.rule.text }] : [];
  for (const sel of list.fleet.hvp) {
    const def = hvpById(sel.hvpId, faction);
    if (def) rules.push({ name: def.name, text: def.rule });
  }
  return rules;
}

/** Effects of this list's rules on the command list. */
function commandEffectsFor(list: SavedList, faction: Faction | undefined): CommandEffects {
  return deriveCommandEffects(rulesInPlay(list, faction));
}

/** "0 CMD" / "1 CMD", with the qualifiers a rule attaches. */
function costChangeSuffix(change: CommandCostChange): string {
  const bits = [change.scope, change.limit].filter(Boolean).join(", ");
  return bits ? ` (${ruleText(bits)})` : "";
}

// Auto-numbered unit names: the first unit of a ship class gets the ship's
// own name, the second gets "Ship Name 2", and so on. Computed once in fleet
// order so the roster, HVP carrier dropdown, and print/play views all agree
// on the same numbering. A player-set custom name always overrides this.
function unitDisplayNames(units: FleetUnit[], faction: Faction | undefined, customs: Faction[]): Map<string, string> {
  const names = new Map<string, string>();
  const seen = new Map<string, number>();
  for (const u of units) {
    const r = resolveShip(u.shipClassId, faction, customs);
    // Three gunships are Gunships. The default name describes the unit, not the
    // class it was built from, so it counts the ships in it.
    const shipName = u.count > 1 ? pluralise(r?.ship.name ?? u.shipClassId) : (r?.ship.name ?? u.shipClassId);
    const count = (seen.get(u.shipClassId) ?? 0) + 1;
    seen.set(u.shipClassId, count);
    names.set(u.id, count === 1 ? shipName : `${shipName} ${count}`);
  }
  return names;
}

export function listTotals(list: SavedList, customs: Faction[]): { total: number; remaining: number } {
  const faction = findFaction(list.fleet.factionId, customs);
  let total = 0;
  for (const u of list.fleet.units) {
    const r = resolveShip(u.shipClassId, faction, customs);
    if (r && Number.isInteger(u.count) && u.count > 0) total += r.ship.cost * u.count;
  }
  return { total, remaining: list.fleet.creditsLimit - total };
}

// ---------------------------------------------------------------------------
// Shared chrome
// ---------------------------------------------------------------------------

interface EmblemFields {
  emblem?: string;
  emblemImage?: string;
  emblemLib?: string;
}

/**
 * A faction's rule and its two per-round numbers, as one block: the rule on the
 * left, Initiative over CMD / round on the right.
 *
 *   Faction rule        | Initiative    3D6
 *                       | CMD / round   7
 *
 * Used everywhere a faction rule appears - the picker, the builder's roster, the
 * printed sheet and Play Mode - so the three facts that describe a faction are
 * always in the same arrangement rather than three different ones per screen.
 */
function factionRuleBlock(f: Faction, size: "full" | "compact" = "full", showInitiative = size === "full"): string {
  const glyph = size === "full" ? 18 : 13;
  // Compact normally drops Initiative: every ON-SCREEN place it is used (the
  // picker, Play Mode) sits next to a "Roll 3D6" button that already states the
  // value, so printing it again beside the button was the same number twice a
  // few pixels apart. The printed sheet has no roll button - there is nothing
  // else on paper that says the faction's Initiative value - so it passes
  // showInitiative explicitly to keep this fact on the sheet at compact size.
  const initiative = showInitiative
    ? `<div class="frv">
        <span class="frv-label">Initiative</span>
        <span class="frv-figure"><span class="frv-value">${escapeHtml(f.initiative)}</span>${diceRow(f.initiative, glyph)}</span>
      </div>`
    : "";
  // Backstory rides the rule block at full size, so a custom faction's own
  // writing shows up where the fleet is actually used - the builder and the
  // picker - not only buried in the Foundry editor. Blank line breaks are kept
  // as paragraph breaks so the notes read the way they were typed.
  const backstory =
    size === "full" && f.backstory?.trim()
      ? `<div class="frule-backstory rt-content">${renderMarkdown(f.backstory)}</div>`
      : "";
  return `
  <div class="frule frule-${size}">
    <div class="frule-main">
      <h4 class="frule-name">${escapeHtml(f.rule.name)}</h4>
      <p class="frule-text">${ruleText(f.rule.text)}</p>
      ${backstory}
    </div>
    <div class="frule-vitals">
      ${initiative}
      <div class="frv">
        <span class="frv-label">CMD / round</span>
        <span class="frv-figure"><span class="frv-value">${escapeHtml(f.cmdTokens)}</span>${commandRow(f.cmdTokens, glyph)}</span>
      </div>
    </div>
  </div>`;
}

// The bare sigil: an uploaded picture, else a library mark, else a built-in
// glyph, all drawn by the shared emblemMark. No tint: the CSS-mask colouring of
// vector marks and the emblemColor that chose it are gone.
function renderSigil(e: EmblemFields, size: number, cls = ""): string {
  // imageSrc resolves an uploaded picture; a library mark is already a URL and
  // passes straight through it. See image-store.ts for the reference format.
  return emblemMark(e.emblem ?? "delta", imageSrc(e.emblemImage) ?? libraryUrl(e.emblemLib), size, cls);
}

/**
 * Full emblem: the mark, and nothing behind it.
 *
 * There used to be an optional coloured ground here - pick Ink/Blue/Red/Steel/
 * Sand and the mark sat on a tile of it, shrunk to 72% to leave a border. It is
 * gone, along with the swatch row that set it. Emblems are round now (see
 * .emblem-img in style.css), and a round mark on a round tile is a mark with a
 * ring of paint around it for no reason: the shape already separates the emblem
 * from whatever it sits on, which is the whole job a ground was doing. Marks
 * with their own solid ground - most of the circles/ set arrives that way - keep
 * it, because that is the artwork, and the clip turns their square into a disc.
 */
export function emblemView(e: EmblemFields, size: number, cls = ""): string {
  return renderSigil(e, size, cls);
}

function listEmblem(l: SavedList, size: number, cls = ""): string {
  return emblemView(l, size, cls);
}

// The sliding highlight that marks the current page is aria-hidden decoration.
// enhanceNav() in main.ts already resolves which item the route lands on, so it
// sets aria-current there rather than every caller threading the route in here.
/* The game's own wordmark is the title in the bar on every page: the middle
 * line of the logo on the official Second Edition Quick Start Rules, its vector
 * paths lifted straight out of that PDF (web/brand/abs-wordmark.svg). It
 * replaced a lockup built here out of a hand-drawn delta and type set in
 * Archivo (BILLION solid, SUNS in outline), December 2026; Jet: "there's the
 * real logo... not a fake one". The logo's other two lines, SECOND EDITION and
 * INTERSTELLAR FLEET BATTLES, would be about 5px tall at bar height, so the
 * bar carries the mark alone. It started life as a planet icon and "A BILLION
 * SUNS 2E", with a big lockup banner on home that said the name twice. */
const WORDMARK = abs2eWordmark.replace("<svg ", '<svg class="wm-logo" aria-hidden="true" ').replace(/ role="img" aria-label="[^"]*"/, "");

function topbar(): string {
  return `
  <header class="topbar">
    <a class="wordmark" href="#/" aria-label="A Billion Suns, home">${WORDMARK}</a>
    <!--
      On a phone the five nav targets fold into a menu behind the hamburger; on
      desktop the summary is hidden and the nav is the usual flat row (.nav-fold).
    -->
    <details class="nav-fold">
      <summary class="nav-fold-btn" aria-label="Menu">${icon("menu", 20)}<span class="nav-fold-label">Menu</span></summary>
      <nav class="topnav" aria-label="Main">
        <span class="nav-pill" aria-hidden="true"></span>
        <a href="#/fleets">${icon("fleets", 17)} Fleets</a>
        <a href="#/solo">${icon("solo", 17)} Solo</a>
        <a href="#/ships">${icon("compendium", 17)} Compendium</a>
        <a href="#/foundry">${icon("custom-rules", 17)} Custom Rules</a>
        <button class="topnav-btn" data-action="open-options" title="Options">${icon("options", 17)} Options</button>
      </nav>
    </details>
  </header>`;
}

function footer(): string {
  // The uniform WarLore builder footer: one centered line. No interpunct
  // separators - the items are spaced apart by the flex gap instead. The version
  // lives in the Options dialog now, not here; the changelog it used to link to
  // is gone entirely (nobody read it, and a version number is enough).
  return `
  <footer class="game-info-footer">
    <div class="gif-inner">
      <span class="gif-title">A Billion Suns</span>
      <span>by <a href="https://planetsmashergames.com/a-billion-suns/" target="_blank" rel="noopener">Mike Hutchinson</a>, Osprey Games</span>
      <a href="${appUrl("ABS-2E-Quick-Reference.pdf")}" target="_blank" rel="noopener">${icon("scroll", 13)} Quick Reference</a>
      <!-- Planet Smasher's own free factions sheet: every faction's ships,
           rule and personnel, and the Training Fleet. Jet, 2026-12-11: "we
           should link to it too". -->
      <a href="https://planetsmashergames.com/abs-factions" target="_blank" rel="noopener">${icon("scroll", 13)} Factions Reference</a>
      <!-- The game's community, on every page. It was one row in Learn to Play's
           list of places to buy spaceships, which is neither where it belongs
           nor the only page somebody might want it from. -->
      <a href="https://planetsmashergames.com/discord/" target="_blank" rel="noopener">${icon("discord", 13)} Planet Smasher Discord</a>
      <span class="gif-builder">Shipyard by <a class="wl-sig" href="https://linktr.ee/warlore" target="_blank" rel="noopener">WarLore</a></span>
      <a href="mailto:warlore1@outlook.com">Send Feedback</a>
      <a href="https://github.com/Type37/a-billion-suns-shipyard" target="_blank" rel="noopener">Source on GitHub</a>
    </div>
  </footer>`;
}

function toast(state: AppState): string {
  if (!state.ui.toast) return "";
  const glyph = state.ui.toastIcon ? icon(state.ui.toastIcon, 18, "toast-ico") : "";
  return `<div class="toast ${state.ui.toastLoud ? "is-loud" : ""}" role="status">${glyph}<span>${escapeHtml(state.ui.toast)}</span></div>`;
}


// A first-run nudge, shown only on the first two visits (or until dismissed / a
// tutorial is taken). Stored in localStorage.
//
// This card used to offer the two Basic Training scenarios directly, which
// answered "which tutorial game shall I set up" for someone who had not yet been
// told what the game is. It points at Learn to Play now, and so does the
// permanent home row: there is one front door for a new player, not two that
// lead to different places.
//
// It also used to say all of that at length - a title, a note, and a card with
// its own description - directly above a home index whose Learn to Play row says
// the same thing. One sentence pointing at the row is the whole job.
// Cut entirely in the October 2026 phone review. The sentence pointed at the
// Learn to Play row sitting directly beneath it, its close X was a 16px glyph,
// and it pushed the whole index down for the first three visits. The row says
// it already. Its dismissed flag (onboarding.tutorialsDismissed) outlived it
// until December 2026; a stored one from an older build is ignored on load.

// ---------------------------------------------------------------------------
// Home hub: decide what you want to do (Dropfleet-builder mental model)
// ---------------------------------------------------------------------------


function homeView(state: AppState): string {
  // Rows are links, except when an action is given (Learn to Play launches a
  // guided tutorial battle rather than routing to a dead page).
  // Name only. Each row used to carry a line under it ("Compare all ships and
  // stats.") that restated the name above it; the names say where they go.
  const row = (href: string, name: string, action?: string, extra = "") => {
    const inner = `
      <span class="index-main">
        <span class="index-name">${name}</span>
      </span>
      <span class="index-go">${icon("chevronRight", 20)}</span>`;
    return action
      ? `<button class="index-row" data-action="${action}" ${extra}>${inner}</button>`
      : `<a class="index-row" href="${href}">${inner}</a>`;
  };
  return `
  ${topbar()}
  <main class="index-wrap">
    <div class="index-col">
      <nav class="index">
        ${row("#/fleets", "Fleets")}
        ${row("#/solo", "Solo Play")}
        ${row("#/ships", "Ship Compendium")}
        ${row("#/learn", "Learn to Play")}
        ${/* No row for #/rules. The route still exists and its four phase pages
              are on the rail inside Learn to Play, but the home menu has one
              door to the walkthrough, not two: this row was added unprompted
              alongside the route split and read as a second, separate feature
              when it is the back half of the one above it. */ ""}
        ${row("#/foundry", "Custom Rules")}
        ${row("#/spaceships", "Where to Get Spaceships")}
      </nav>
    </div>
    ${/* The rulebook link with the cover in it (Jet, December 2026: first
          "the get the rulebook button should look like this kinda", with
          Osprey's product page, the cover beside a dark button; then, of a
          card that also carried the title, subtitle and author: "have it
          just say get the rulebook, no text on that button"). One teal
          block, the cover and the three words, the whole thing the link. */ ""}
    <aside class="index-book" aria-label="The rulebook">
      <a class="index-book-link" href="${BUY_URL}" target="_blank" rel="noopener">
        <img class="index-book-cover" src="${bookCover}" width="72" height="91" alt="" />
        <span class="index-book-cta">${icon("book", 20)} Get the rulebook</span>
      </a>
      ${/* Jet, 2026-12-11: link Planet Smasher's "what's changed" article
            "on the right, underneath get the rulebook", with these words.
            Outlined, not filled: the rulebook block is this screen's one
            filled control. */ ""}
      <a class="index-new" href="https://planetsmashergames.com/news/a-billion-suns-second-edition-whats-changed/" target="_blank" rel="noopener">
        <span>What&rsquo;s new in 2nd Edition?</span>${icon("chevronRight", 16)}
      </a>
    </aside>
  </main>
  ${newFleetModal(state, state.customFactions)}
  ${toast(state)}
  ${footer()}`;
}

// ---------------------------------------------------------------------------
// Fleets: your saved lists, and a prominent Assemble-new-fleet flow
// ---------------------------------------------------------------------------

function fleetsView(state: AppState): string {
  // Training lists (Combat Simulator, Management Training) are their own thing:
  // launched from Learn to Play, never saved into your fleets and never loaded
  // from here. They stay out of this list entirely.
  const lists = [...state.lists]
    .filter((l) => l.mode !== "combat-simulator" && l.mode !== "management-training")
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  // A fleet card is three short lines beside the emblem: name and cost, then
  // faction, then era, with the three actions at the bottom right. It used to
  // be four rows split by a rule: name and faction, then a row of its own for
  // era and cost, then a footer for "Updated <date>" and the actions. The date
  // was cut: the list is already sorted newest first, and the example fleets
  // all claimed "Updated January 1, 2026", which was never true. The whole
  // card is the link to the fleet (the name's ::after covers it); the actions
  // sit above that layer, in one labelled Carbon menu (the same "Actions" as the
  // builder header). They were three bare icons whose only words were hover
  // text, which a phone never shows.
  const cards = lists
    .map((l) => {
      const faction = findFaction(l.fleet.factionId, state.customFactions);
      const { total } = listTotals(l, state.customFactions);
      return `
      <article class="fleet-card">
        <span class="fleet-card-emblem">${listEmblem(l, 40)}</span>
        <a class="fleet-card-name" href="#/list/${l.id}">${escapeHtml(l.fleet.name || "Untitled fleet")}</a>
        <span class="fleet-card-cost">${credits(total)}</span>
        <span class="fleet-card-faction">${escapeHtml(faction?.name ?? "Mixed forces")}</span>
        <span class="fleet-card-mode">${l.freePlay ? "Free Play" : MODE_LABEL[l.mode]}</span>
        <cds-overflow-menu kind="ghost" class="fleet-card-actions card-menu" label="Actions" size="lg" enable-v12-overflowmenu menu-alignment="bottom-end">
          ${icon("ix-context-menu", 20).replace("<svg ", '<svg slot="icon" ')}
          <cds-menu>
            <cds-menu-item label="Duplicate" data-action="duplicate-list" data-id="${l.id}"></cds-menu-item>
            <cds-menu-item label="Share link" data-action="share-list" data-id="${l.id}"></cds-menu-item>
            <cds-menu-item label="Delete" kind="danger" data-action="delete-list" data-id="${l.id}"></cds-menu-item>
          </cds-menu>
        </cds-overflow-menu>
      </article>`;
    })
    .join("");

  // The two Basic Training scenarios (rules p.60-68), on the Fleets page as
  // well as at the end of the rules. Jet, December 2026: "can we get the
  // training pre-made fleets on there?". They are NOT seeded into the saved
  // lists like the starter fleets: a training game lives on its own storage key,
  // one at a time, and persistLists drops it from the registry (storage.ts), so
  // a seeded copy would vanish on the next save and a second copy would exist
  // beside the one Learn to Play makes. Instead each card runs the same action
  // as its Learn to Play button, or reopens the game already under way for that
  // scenario. Starting the other scenario replaces it, exactly as it does from
  // Learn to Play.
  const trainingGame = state.lists.find((l) => isTrainingMode(l.mode));
  const trainingCard = (mode: "combat-simulator" | "management-training") => {
    const game = trainingGame?.mode === mode ? trainingGame : undefined;
    const shown = game ?? createTrainingList(mode);
    const name = escapeHtml(MODE_LABEL[mode]);
    // Combat Simulator launches straight into Play Mode, like the end of Learn
    // to Play; Management Training opens on its Shipyard and setup brief.
    const open = game
      ? `<a class="fleet-card-name" href="${game.play ? `#/play/${game.id}` : `#/list/${game.id}`}">${name}</a>`
      : mode === "combat-simulator"
        ? `<button type="button" class="fleet-card-name" data-action="learn-launch">${name}</button>`
        : `<button type="button" class="fleet-card-name" data-action="new-training" data-mode="management-training">${name}</button>`;
    return `
      <article class="fleet-card">
        <span class="fleet-card-emblem">${listEmblem(shown, 40)}</span>
        ${open}
        <span class="fleet-card-faction">Training Fleet</span>
        <span class="fleet-card-mode">Basic Training</span>
      </article>`;
  };

  return `
  ${topbar()}
  <main class="fleets-main">
    <div class="fleets-head">
      <h1 class="page-title">Fleets</h1>
      <cds-button has-main-content kind="primary" size="lg" class="btn create-cta" data-action="open-new-fleet">New fleet${icon("plus", 18).replace("<svg ", '<svg slot="icon" ')}</cds-button>
    </div>

    <div class="fleet-cards fleet-cards-training">${trainingCard("combat-simulator")}${trainingCard("management-training")}</div>

    ${
      lists.length === 0
        ? `<p class="fleets-empty">No fleets yet.</p>`
        : `<div class="fleet-cards">${cards}</div>`
    }
  </main>
  ${newFleetModal(state, state.customFactions)}
  ${toast(state)}
  ${footer()}`;
}

// The New Fleet modal (after the Dropfleet builder): pick era, then credits
// limit, then a faction. The four factions of the chosen era show first; "show
// all" reveals the rest, since any faction may be played in any era (p.141).
// This is steps 1 and 2 of the rulebook build sequence.
// The detail pane shown on the right of the new-fleet dialog once a faction is
// picked: its summary and signature ability only - not a full ship/personnel
// dump. The point at pick-time is "who are these people and what do they do",
// which the builder itself lays out in full once you commit.
function factionDetailPane(f: Faction): string {
  const lore = FACTION_LORE[f.id];
  const slogan = lore?.tagline;
  // Custom factions have no slogan on file; fall back to their own playstyle
  // blurb so their panel is not left blank.
  const fallback = slogan ? undefined : f.playstyle;
  // Era keys the title's desktop entrance animation (see animateFactionTitle in
  // main.ts): hyper = decode, arma = slam, everything else = wipe. The era class
  // also carries the resting colour and, for Armageddon, the red underline, so
  // the title looks right without JS (mobile, reduced-motion, unrelated repaint).
  const eraKey = f.era === "Hypergrowth" ? "hyper" : f.era === "Armageddon" ? "arma" : "unity";
  const name = escapeHtml(f.name);
  return `
    <div class="nf-detail">
      <h3 class="nfd-title nfd-title--${eraKey}" data-anim-title data-era="${eraKey}" data-title="${name}" aria-label="${name}">${name}<span class="nfd-underline" aria-hidden="true"></span></h3>
      <p class="nfd-era-tag">${escapeHtml(f.era)}</p>
      <div class="nfd-intro">
        ${slogan ? `<p class="nfd-tagline ${slogan.startsWith(">") ? "nfd-tagline--term" : ""}">${escapeHtml(slogan)}</p>` : ""}
        ${fallback ? `<p class="nfd-summary">${escapeHtml(fallback)}</p>` : ""}
      </div>
      ${factionRuleBlock(f, "full")}
    </div>`;
}

function newFleetModal(state: AppState, customs: Faction[]): string {
  const m = state.ui.modal;
  if (!m || m.kind !== "new-fleet") return "";
  const byEra = factionsByEra(customs);
  const customIds = new Set(customs.map((c) => c.id));
  // The default list shows only this era's *official* factions. Custom
  // factions and every other era live behind "More".
  const eraFactions = (byEra.get(m.era) ?? []).filter((f) => !customIds.has(f.id));
  // The rest, sorted: other-era book factions first (by era, then name), then
  // any custom factions last, so the expanded grid reads in a stable order.
  const others = allFactions(customs)
    .filter((f) => !eraFactions.includes(f))
    .sort((a, b) => {
      const ca = customIds.has(a.id) ? 1 : 0;
      const cb = customIds.has(b.id) ? 1 : 0;
      return ca - cb || ERA_ORDER.indexOf(a.era) - ERA_ORDER.indexOf(b.era) || a.name.localeCompare(b.name);
    });
  const sizeBtn = (n: number) =>
    `<button class="nf-opt ${m.limit === n ? "on" : ""}" data-action="nf-size" data-limit="${n}">${credits(n)}</button>`;
  const customIsPreset = [300, 400, 500].includes(m.limit);
  const plaque = (f: Faction) =>
    `<button class="faction-plaque ${m.factionId === f.id ? "selected" : ""}" data-action="nf-faction" data-faction="${f.id}">
      <span class="faction-plaque-name">${escapeHtml(f.name)}</span>
      <span class="faction-plaque-rule">${escapeHtml(f.rule.name)}</span>
    </button>`;

  const selected = m.factionId ? findFaction(m.factionId, customs) : undefined;

  // Carbon's modal (IBM's design system), not the homemade one: on a phone it
  // goes full screen with the footer pinned, so Create fleet is always on
  // screen instead of 250px below the fold; it traps focus and closes on
  // Escape and outside taps itself. Closing fires cds-modal-closed, which
  // main.ts turns into close-modal.
  return `
  <cds-modal open size="lg" class="nf-modal" data-key="nf-modal">
      <cds-modal-header>
        <cds-modal-close-button></cds-modal-close-button>
        <cds-modal-heading>New fleet</cds-modal-heading>
      </cds-modal-header>
      <cds-modal-body class="nf-body" data-modal-primary-focus tabindex="-1">
        <div class="nf-controls">
          <div class="modal-field">
            <span class="control-label">Era</span>
            <div class="nf-eras" role="group" aria-label="Era">
              ${ERA_ORDER.map((era) => {
                const build = era === "Hypergrowth" ? "Build a Shipyard" : "Build a Fleet List";
                return `<button class="nf-era-btn ${m.era === era ? "on" : ""}" data-action="nf-era" data-era="${era}" aria-pressed="${m.era === era}">
                  <span class="nf-era-name">${escapeHtml(era)}</span>
                  <span class="nf-era-hint">${build}</span>
                </button>`;
              }).join("")}
            </div>
          </div>
          <div class="modal-field">
            <span class="control-label">Credits limit</span>
            <div class="nf-opts">
              ${
                // Hypergrowth is just two choices: ¢300bn or No Limit. No custom
                // cap, no explainer - No Limit means no credit ceiling at all.
                m.era === "Hypergrowth"
                  ? `<button class="nf-opt ${!m.noLimit && m.limit === 300 ? "on" : ""}" data-action="nf-size" data-limit="300">${credits(300)}</button>
                     <button class="nf-opt ${m.noLimit ? "on" : ""}" data-action="nf-nolimit">No Limit</button>`
                  : `${[300, 400, 500].map(sizeBtn).join("")}
              ${
                !customIsPreset || m.customOpen
                  ? `<label class="nf-custom on">Custom
                <input type="number" min="1" step="10" value="${!customIsPreset ? m.limit : ""}" placeholder="¢" data-action="nf-size-custom" autofocus /></label>`
                  : `<button type="button" class="nf-custom nf-custom-btn" data-action="nf-size-custom-open">Custom</button>`
              }`
              }
            </div>
          </div>
          <div class="modal-field">
            <span class="control-label">Faction</span>
            <!-- Fixed-height frame: switching era or toggling "More" changes how
                 many plaques there are, but never the modal's outer layout - it
                 scrolls inside this box instead of shoving everything below it. -->
            <div class="nf-faction-scroll">
              <div class="faction-plaques">${eraFactions.map(plaque).join("")}</div>
              <button class="nf-more" data-action="nf-toggle-all">${m.showAll ? "Show fewer" : `${icon("plus", 16)} More factions`}</button>
              ${
                m.showAll
                  ? `<div class="faction-plaques nf-all">${others.map(plaque).join("")}</div>`
                  : ""
              }
            </div>
          </div>
        </div>
        <div class="nf-detail-col">
          ${selected ? factionDetailPane(selected) : '<div class="nf-detail nf-detail-empty"></div>'}
        </div>
      </cds-modal-body>
      <cds-modal-footer>
        <cds-modal-footer-button kind="secondary" data-action="close-modal">Cancel</cds-modal-footer-button>
        <cds-modal-footer-button kind="primary" data-action="nf-create" ${m.factionId ? "" : "disabled"}>Create fleet</cds-modal-footer-button>
      </cds-modal-footer>
  </cds-modal>`;
}

// ---------------------------------------------------------------------------
// Builder
// ---------------------------------------------------------------------------

// An error and a warning used the same glyph and differed only by colour - and
// by a red/amber pair at that, which is the one pair a red-green colour-blind
// reader cannot separate. The severity is now said in words and carries its own
// glyph, so the colour is reinforcement rather than the whole message.
function issueLine(issue: ValidationIssue): string {
  const isError = issue.severity === "error";
  const cls = isError ? "issue-error" : "issue-warning";
  return `<li class="${cls}">${icon(isError ? "close" : "warning", 15)}<span><b class="issue-sev">${
    isError ? "Error" : "Warning"
  }:</b> ${escapeHtml(issue.message)}</span></li>`;
}

/* The Alliance's species, as three buttons rather than a <select>. A select
 * hid the three choices behind a "Choose" that read as optional, and on a
 * phone opened a full-screen picker for a choice between three words. The
 * buttons show all three at once and which one this unit is. A unit with no
 * species yet (one saved before the Add Unit dialog asked) shows none lit. */
function speciesSwitch(unit: FleetUnit): string {
  return `<div class="species-pick" role="group" aria-label="Species">${ALLIANCE_SPECIES.map(
    (s) =>
      `<button class="species-opt ${unit.species === s ? "selected" : ""}" data-action="unit-species" data-unit="${unit.id}" data-species="${s}" aria-pressed="${unit.species === s}">${s}</button>`,
  ).join("")}</div>`;
}

// A segmented switcher with a sliding highlight, for any number of mutually
// exclusive options - one bordered track instead of N independent boxes,
// rather than N buttons each carrying its own border (which is exactly how
// the old 4-box phase tracker turned into a wall of lines). The highlight is
// a single absolutely-positioned bar sized and moved via CSS custom
// properties, so it generalises to any option count with no per-N CSS.
function switcher(
  groupLabel: string,
  action: string,
  dataKey: string,
  opts: readonly [value: string, label: string][],
  selectedValue: string,
): string {
  const selectedIndex = Math.max(
    0,
    opts.findIndex(([value]) => value === selectedValue),
  );
  return `<div class="switcher" role="group" aria-label="${escapeHtml(groupLabel)}" style="--switcher-count:${opts.length};--switcher-selected:${selectedIndex}">
    <span class="switcher-thumb" aria-hidden="true"></span>
    ${opts
      .map(
        ([value, label], i) =>
          `<button class="switcher-opt ${i === selectedIndex ? "selected" : ""}" data-action="${action}" data-${dataKey}="${escapeHtml(value)}">${escapeHtml(label)}</button>`,
      )
      .join("")}
  </div>`;
}

// A ship's weapons as an aligned column layout: firing arc, name, attack
// dice, range and damage. Built with CSS grid (not a <table>) so column
// widths are fixed by the grid template instead of an HTML table's auto
// layout, which stretches short columns apart with huge, uneven gaps.
/**
 * Weapons for a print card, in the hand-drawn layout: the arc and its glyph
 * beside the weapon name, then range / attack / damage on the line beneath.
 * Deliberately not weaponsTable() - that is a five-column grid built for a
 * screen-width panel, and inside a card three to a page it wastes most of its
 * width on column gutters.
 */
// One line per weapon, in the book's own notation - arc, name, then
// [dice, range] in brackets (see weaponsTable() below, the same notation).
// No separate DMG figure: it's a fixed lookup from the die, not a printed column.
function cardWeapons(ship: ShipClass): string {
  return `<div class="guns">${gunLines(ship)}</div>`;
}

/**
 * A ship's stats and guns as one block of two lines, each gun on the line of
 * stats it belongs beside (Jet, October 2026: "the guns should be on the same
 * lines as the unit stats"):
 *
 *   [Mass] [Thrust]   Primary gun
 *   [Sil]  [Shields]  Auxiliary gun
 *
 * One grid, so the rows are shared and cannot drift apart: earlier versions put
 * the chips and the guns in two separate boxes side by side, and a gun that
 * wrapped pushed its partner off the stat line beside it. Here a long gun name
 * on a narrow phone wraps inside its own row; the row grows, the chips stay
 * level with the gun's first line, and the other gun stays on its own stat
 * line. The dice and range never split. Truncating the name with an ellipsis
 * was proposed and turned down (Jet): the name is the label, it stays whole.
 * An empty arc keeps its row blank so the other gun stays on its own line.
 */
export function statGuns(ship: ShipClass, compact = true): string {
  const [mass, thrust, sil, shields] = statChipList(ship, compact);
  return `<div class="sg">${mass}${thrust}<span class="sg-gun">${gunArc(ship, "primary", true)}</span>${sil}${shields}<span class="sg-gun">${gunArc(ship, "aux", true)}</span></div>`;
}


// ---------------------------------------------------------------------------
// Hypergrowth Shipyard  (spec: HYPERGROWTH-SHIPYARD.md)
// ---------------------------------------------------------------------------
// A dedicated single-column screen, not the two-column Fleet-List builder. In
// Hypergrowth you do not build a fleet: you buy a POOL of ships and form units
// later, at requisition, at the table ("Construct Your Shipyard"). So there are
// no units, no unit-size caps, no battlegroups here; ¢300bn is an OWNERSHIP cap,
// not money spent (the Credits Tracker starts the game at zero, in play). Top to
// bottom: masthead, faction block, sticky budget bar, ship list (every class,
// ascending mass), personnel (7 faction + 5 generic, choose up to three).

// One class in the pool: name and cost adjacent on the first line with the
// quantity stepper, then every stat and both weapons always visible below. The
// row is the same height whatever the count, so pressing a stepper never reflows
// it (the stepper keys on the class, so focus survives the 0<->1 boundary too).
function shipyardShipRow(s: ShipClass, count: number): string {
  const zero = count < 1;
  // data-roster-key (not data-key) so the count-change pop animation in main.ts
  // picks these rows up, same as the fleet-list roster.
  return `
  <article class="sy-ship" data-roster-key="syship-${s.id}">
    <div class="sy-ship-head">
      <h4 class="sy-ship-name">${escapeHtml(s.name)}</h4>
      <span class="sy-ship-cost">${costBreakdown(count, s.cost)}</span>
      <span class="stepper sy-qty">
        <button data-action="sy-dec" data-ship="${s.id}" ${zero ? 'aria-disabled="true"' : ""} aria-label="One fewer ${escapeHtml(s.name)}" title="One fewer">${icon("minus", 14)}</button>
        <span class="stepper-count ${zero ? "is-zero" : ""}">${count}</span>
        <button data-action="sy-inc" data-ship="${s.id}" aria-label="One more ${escapeHtml(s.name)}" title="One more">${icon("plus", 14)}</button>
      </span>
    </div>
    <div class="sy-ship-data">
      ${statGuns(s)}
    </div>
  </article>`;
}

/**
 * What a chosen person is called: the whole line you wrote, or the job title if
 * you have not written one.
 *
 * The app does not compose the two halves any more, and that is the point. It
 * used to glue "your name" and "their job" together with a comma, which printed
 * the job twice for anybody who followed p.57 and typed the whole thing. The
 * field now starts out holding the job and lets you write in front of it, so
 * "Kyle Hawkins, Flight Controller" is one string the player made, in the order
 * they wanted it, and nothing here needs an opinion about where the comma goes.
 *
 * The same expression was written out longhand in seven places and one of them
 * (the carrier-assignment panel) had quietly dropped the name altogether.
 */
function hvpDisplayName(sel: FleetHvp, faction: Faction | undefined): string {
  return sel.customName || (hvpById(sel.hvpId, faction)?.name ?? sel.hvpId);
}

/**
 * The name line of a personnel card, in both builders.
 *
 * The app has stored a custom name for an HVP since the beginning - it printed
 * it, exported it, packed it into share links - and there was nowhere in the
 * app to type one. Naming your people is not a footnote in this game, so this
 * is the field, and it is one tap: no drill-in, no modal, no pencil to find
 * first. Tap the box, type "Unhinged Streamer Mike Hutchinson", and the row
 * reads what the roster will print.
 *
 * It wears the same quiet box every renameable thing in the app wears (see "one
 * rename affordance" in style.css), so on a return visit it is still obviously
 * a field. Somebody you have NOT chosen gets no box, because the absence is
 * meaningful too: there is nobody yet to name.
 *
 * THE FIELD OPENS HOLDING THE JOB, AND THE CARET LANDS AT THE END OF IT. The
 * row reads "Commissar"; you click it and type, and it reads "Commissar Sadie
 * Hyatt". Nothing is selected, so nothing is destroyed by the first keystroke,
 * and there is no positioning to do first: click, type, done.
 *
 * The seeded value carries a TRAILING SPACE for that reason. Without it the
 * first thing you type welds itself to the job - "CommissarSadie" - and "all
 * you have to do is type" stops being true. It costs nothing: it is invisible
 * at the end of a line, and the handler trims before it compares, so a field
 * you opened and left alone still counts as untouched.
 *
 * The caret is placed in actions.ts, on focusin only, so a second click inside
 * the field still positions the caret where you actually clicked.
 *
 * Two earlier cuts are worth not repeating. An empty box above the title cost a
 * chosen row a second line and put a blank prompt in a list you are meant to be
 * reading. Pinning the title as a fixed prefix INSIDE the box read beautifully
 * and then died on the measurements: the builder's personnel column is 233px,
 * "Vulnerability Analysis Protocols" is 211px of it, and that left a 1px slot
 * to type your name into. Seeding the field with the title needs no room of its
 * own, because it IS the room.
 *
 * The seeded value is not stored. data-default carries the job title so the
 * handler can tell "they left it alone" from "they named somebody", and an
 * untouched person keeps no custom name at all.
 */
function hvpNameLine(def: Hvp, selIndex: number, factionId: string, customName?: string, cls = "sy-hvp-name"): string {
  if (selIndex < 0) return `<span class="${cls}">${escapeHtml(def.name)}</span>`;
  // The die beside the field fills it in for you. Naming twelve people is the
  // sort of job everyone means to do and nobody does, so the roll is one click
  // and lands in the same field you would have typed into - not a separate
  // mode, and everything it writes can be typed over.
  //
  // It is absent, not disabled, on personnel who take no human name: the four
  // non-human factions and the handful of aliens, groups and relics inside the
  // human ones (see canRollName). A die that refuses to work is worse than no
  // die - the field is still there, and you can still type whatever you like
  // into it, which is the right answer for a Brood-Mother.
  const roll = canRollName(factionId, def.id)
    ? `<button class="hvp-name-roll" data-action="hvp-roll-name" data-index="${selIndex}" data-hvp="${def.id}" title="Roll a random name" aria-label="Roll a random name for ${escapeHtml(def.name)}">${icon("random", 16)}</button>`
    : "";
  // The job title IS the field's name, and the same string is its starting
  // value, so the row says the identical words whether or not you have touched
  // it. aria-label states it too: a value is not an accessible name.
  return `<span class="${cls} is-nameable"><input class="hvp-name-input" type="text" value="${escapeHtml(customName ?? `${def.name} `)}" data-default="${escapeHtml(def.name)}" aria-label="${escapeHtml(def.name)}" data-action="hvp-name" data-index="${selIndex}" />${roll}</span>`;
}

// One person: their name line and its verbatim rule, then a single square
// control on the RIGHT (an HVP is one or nothing - not a stepper). Chosen rows
// fill the square; at the three-chosen cap the remaining squares are
// aria-disabled so a tap is visibly refused. The square is a fixed box whether
// it shows a plus or a tick, so toggling it never changes the row's width. Once
// chosen, the name line opens a field for naming them - see hvpNameLine.
function shipyardHvpRow(h: Hvp, sel: FleetHvp | undefined, selIndex: number, factionId: string, atCap: boolean, generic = false): string {
  const chosen = selIndex >= 0;
  const disabled = !chosen && atCap;
  const label = chosen
    ? `Remove ${h.name}`
    : disabled
      ? `${h.name} unavailable, three personnel already chosen`
      : `Choose ${h.name}`;
  // Generics stay in the one flat list but read a touch quieter (slightly greyer,
  // slightly smaller) so a faction's own HVP feel the more characterful pick.
  return `
  <article class="sy-hvp ${chosen ? "is-chosen" : ""} ${generic ? "is-generic" : ""}" data-key="syhvp-${h.id}">
    <div class="sy-hvp-body">
      ${hvpNameLine(h, selIndex, factionId, sel?.customName)}
      <span class="sy-hvp-rule">${ruleText(h.rule)}</span>
    </div>
    <button class="sy-hvp-check ${chosen ? "is-on" : ""}" data-action="sy-hvp-toggle" data-hvp="${h.id}" aria-pressed="${chosen}" ${disabled ? 'aria-disabled="true"' : ""} aria-label="${escapeHtml(label)}" title="${chosen ? "Chosen" : "Choose"}">${icon(chosen ? "check" : "plus", 16)}</button>
  </article>`;
}

/**
 * Assign each chosen HVP to the unit carrying it.
 *
 * The rule is the same in all three eras and it has a hard constraint the app
 * was ignoring: "Assign them to friendly units of Mass 1 or higher" (Armageddon
 * p.80, Age of Unity p.95, Hypergrowth p.125). The old control was a native
 * <select> listing EVERY unit, so it happily assigned personnel to a Mass 0
 * fighter wing, which is illegal. Mass 0 units are still listed here - hiding
 * them would leave you wondering where a unit went - but they are disabled and
 * say why, so the control teaches the rule instead of just enforcing it.
 *
 * Except for The Discord, whose "Aces and Heroes" says outright "Your HVP
 * tokens can be carried by your Mass 0 units" (p.156). They are the only
 * faction in the book that overrides it, and it matters: four of their nine
 * ship classes are Mass 0, so a blanket rule would have locked personnel out of
 * most of the fleet. See Faction.hvpMass0Carriers.
 *
 * WHEN this appears differs by era, and that follows the play sequences:
 *   Armageddon    step 4, before the mission is chosen -> in the builder
 *   Age of Unity  step 5, after missions are rolled    -> in Play Mode
 *   Hypergrowth   step 4, after missions are rolled    -> in Play Mode
 *
 * Mobile-first: a row per HVP, a full-width carrier button, and a popover of
 * 44px unit rows. It is absolutely positioned, so opening it shifts nothing.
 * Names are whatever they have been renamed to - both the HVP's (custom
 * factions rename them, and the rules invite you to: "not just 'Chief
 * Engineer', but 'Lt. Commander Sadie Hyatt, Chief Engineer'") and the unit's.
 */
function hvpAssignPanel(list: SavedList, faction: Faction | undefined, customs: Faction[]): string {
  if (!list.fleet.hvp.length) return "";
  const names = unitDisplayNames(list.fleet.units, faction, customs);
  const minMass = faction?.hvpMass0Carriers ? 0 : 1;
  const carried = new Map<string, number>();
  for (const h of list.fleet.hvp) {
    if (h.assignedUnitId) carried.set(h.assignedUnitId, (carried.get(h.assignedUnitId) ?? 0) + 1);
  }

  const rows = list.fleet.hvp
    .map((sel, i) => {
      const who = hvpDisplayName(sel, faction);
      const assigned = sel.assignedUnitId ? list.fleet.units.find((u) => u.id === sel.assignedUnitId) : undefined;
      const assignedName = assigned ? assigned.name || names.get(assigned.id) || "Unit" : "";

      const options = list.fleet.units
        .map((u) => {
          const r = resolveShip(u.shipClassId, faction, customs);
          const mass = r?.ship.mass ?? 0;
          const label = u.name || names.get(u.id) || r?.ship.name || "Unit";
          const already = carried.get(u.id) ?? 0;
          // Too light to carry. Shown, not hidden, with the reason.
          if (mass < minMass) {
            return `<span class="hvp-pick-opt is-blocked" aria-disabled="true">
              <span class="hvp-pick-name">${escapeHtml(label)}</span>
              <span class="hvp-pick-why">Mass 0</span>
              <span class="hvp-pick-why">Cannot carry personnel</span>
            </span>`;
          }
          const on = sel.assignedUnitId === u.id;
          return `<button class="hvp-pick-opt ${on ? "on" : ""}" data-action="hvp-assign-to" data-index="${i}" data-unit="${u.id}" aria-pressed="${on}">
            <span class="hvp-pick-name">${escapeHtml(label)}</span>
            <span class="hvp-pick-why">Mass ${mass}</span>${already ? `
            <span class="hvp-pick-why">Already carrying ${already}</span>` : ""}
          </button>`;
        })
        .join("");

      return `
      <div class="hvp-assign-row">
        <span class="hvp-assign-name">${escapeHtml(who)}</span>
        <details class="hvp-pick">
          <summary class="hvp-pick-btn ${assigned ? "is-set" : ""}">
            ${icon("commander", 15)}
            <span class="hvp-pick-current">${assigned ? escapeHtml(assignedName) : "Choose a carrier"}</span>
            ${icon("chevronDown", 13, "hvp-pick-caret")}
          </summary>
          <div class="hvp-pick-panel">
            ${options}
            <button class="hvp-pick-opt is-clear" data-action="hvp-assign-to" data-index="${i}" data-unit="">
              <span class="hvp-pick-name">Not assigned</span>
              <span class="hvp-pick-why">Leave this one off the table for now</span>
            </button>
          </div>
        </details>
      </div>`;
    })
    .join("");

  // No note beside the heading. It used to count who was still unplaced and
  // explain which units can carry personnel; each carrier picker below already
  // shows its own state, and a unit too light to carry is marked there with
  // the reason.
  return `
  <div class="hvp-assign">
    <div class="hvp-assign-head">
      <h3 class="roster-section">Assign carriers</h3>
    </div>
    ${rows}
  </div>`;
}

/**
 * Hypergrowth's personnel, with no carrier picker, because there is nothing
 * honest to pick.
 *
 * Hypergrowth lists "Choose and assign HVPs" as step 4 (p.123) exactly like the
 * other eras, but it is the one era where the units do not exist yet: "You are
 * buying ships; you don't have to organise them into units until you requisition
 * them during the game" (p.122). A unit is formed by the Requisition command,
 * one at a time, mid-game. So there is no list of units to assign to at setup,
 * and a picker over ship CLASSES would be inventing a rule and misrepresenting
 * what a row is.
 *
 * This shows who you picked, says when they actually board, and points at the
 * printed roster - whose "HVP carried" column already has a write-in rule per
 * row, which is the right place to record it as each unit forms.
 */
function hvpRequisitionNote(list: SavedList, faction: Faction | undefined): string {
  if (!list.fleet.hvp.length) return "";
  const rows = list.fleet.hvp
    .map((sel) => {
      return `<li class="hvp-req-row">${escapeHtml(hvpDisplayName(sel, faction))}</li>`;
    })
    .join("");
  return `
  <section class="hvp-req">
    <div class="hvp-assign-head">
      <h3 class="roster-section">Your personnel</h3>
      <p class="hvp-assign-note">${list.fleet.hvp.length} chosen</p>
    </div>
    <ul class="hvp-req-list">${rows}</ul>
    <p class="hvp-req-why">A Shipyard has no units until you requisition one, so there is nobody to assign them to yet. Each rides the unit you form when you requisition it &mdash; write it in the roster's <strong>HVP carried</strong> column as you go.</p>
    <cds-button has-main-content kind="tertiary" size="lg" class="btn" href="#/print/${list.id}">Print the roster${icon("print", 15).replace("<svg ", '<svg slot="icon" ')}</cds-button>
  </section>`;
}

/** The three eras a saved fleet can be built for, and the mode each maps to. */
export const ERA_MODES: { era: Era; mode: GameMode; builds: string }[] = [
  { era: "Hypergrowth", mode: "hypergrowth", builds: "Build a Shipyard" },
  { era: "Age of Unity", mode: "age-of-unity", builds: "Build a Fleet List" },
  { era: "Armageddon", mode: "armageddon", builds: "Build a Fleet List" },
];


/**
 * The builder header's controls, on Carbon (Jet, October 2026: "do not invent
 * a design system", and the header was the last homemade block on the screen).
 *
 * Faction and era are Carbon selects: on a phone they open the system's own
 * picker, which is the biggest, most familiar list a thumb can get, and the
 * era groups in the faction list come through as real option groups. They
 * replace two homemade <details> popovers, one of which was a wall of faction
 * plaques. A choice is replayed as a click on the chosen <cds-select-item>,
 * which carries the same data-action the old buttons did (see the
 * cds-select-selected bridge in main.ts), so the confirm dialogs for a
 * destructive faction or era change still run exactly as before.
 *
 * Everything you do TO the fleet lives in one Carbon overflow menu, Play mode
 * first: the standard ⋮ "more" icon in a 48px keylined square, named
 * "Actions" for screen readers. It was a labelled menu button ("Fleet", then
 * "Actions"), but Carbon draws those at least 12rem wide with a chevron, which
 * crowded the header and cards; Jet: people understand a "more" icon. Play used to be a filled button of its own in the
 * header beside a bare ⋮; Jet moved Play into the menu and asked for the
 * menu to be easier to see, so it carries a word instead of three dots. That
 * also leaves Add unit as the screen's one filled button.
 */
function factionSelect(list: SavedList, customs: Faction[]): string {
  if (list.freePlay) return '<span class="freeplay-badge">All ships unlocked</span>';
  const byEra = factionsByEra(customs);
  const customIds = new Set(customs.map((c) => c.id));
  const item = (f: Faction) =>
    `<cds-select-item value="${escapeHtml(f.id)}" data-action="set-faction" data-faction="${escapeHtml(f.id)}">${escapeHtml(f.name)}</cds-select-item>`;
  const group = (label: string, fs: Faction[]) =>
    fs.length ? `<cds-select-item-group label="${escapeHtml(label)}">${fs.map(item).join("")}</cds-select-item-group>` : "";
  const body =
    ERA_ORDER.map((e) => group(e, (byEra.get(e) ?? []).filter((f) => !customIds.has(f.id)))).join("") +
    group("Custom", allFactions(customs).filter((f) => customIds.has(f.id)));
  return `<cds-select class="hdr-select hdr-faction" hide-label label-text="Faction" size="lg" value="${escapeHtml(list.fleet.factionId)}" data-key="hdr-faction">${body}</cds-select>`;
}

/**
 * The era, as a control rather than a badge.
 *
 * Era was fixed at creation, so trying a fleet in a different era meant
 * rebuilding it ship by ship - which is absurd, because the thing that changes
 * between eras is the SHAPE of the builder and the rules around the fleet, not
 * the ships. Factions are explicitly playable in any era ("You are free to
 * select a faction from any Era", Hypergrowth p.124) and ship classes belong to
 * factions, so the fleet itself carries over intact. See "set-era" in
 * actions.ts for what does and does not survive.
 *
 * Only offered on the two training modes' non-training siblings: Combat
 * Simulator and Management Training are fixed scenarios, not eras, and moving
 * one of those to Armageddon would quietly break the scenario it came from.
 *
 * A Carbon select since October 2026; it was a homemade popover of three
 * buttons with a note under them.
 */
function eraSelect(list: SavedList): string {
  const here = ERA_MODES.find((e) => e.mode === list.mode);
  // Training scenarios are not eras and cannot move (see above).
  if (!here) return `<span class="mf-era-badge">${escapeHtml(MODE_LABEL[list.mode] ?? list.mode)}</span>`;
  return `<cds-select class="hdr-select hdr-era" hide-label label-text="Era" size="lg" value="${list.mode}" data-key="hdr-era">${ERA_MODES.map(
    (e) => `<cds-select-item value="${e.mode}" data-action="set-era" data-mode="${e.mode}">${escapeHtml(e.era)}</cds-select-item>`,
  ).join("")}</cds-select>`;
}

function fleetMenu(list: SavedList, withReference: boolean, withLimit = false): string {
  return `<cds-overflow-menu kind="ghost" class="hdr-menu" label="Actions" size="lg" enable-v12-overflowmenu menu-alignment="bottom-end" data-key="hdr-menu">
      ${icon("ix-context-menu", 20).replace("<svg ", '<svg slot="icon" ')}
      <cds-menu>
        <cds-menu-item label="Play mode" data-action="go" data-href="#/play/${list.id}"></cds-menu-item>
        ${withReference ? `<cds-menu-item label="Ship reference" data-action="open-ship-reference"></cds-menu-item>` : ""}
        <cds-menu-item label="Print setup" data-action="go" data-href="#/print/${list.id}"></cds-menu-item>
        ${withLimit ? `<cds-menu-item label="Credit limit" data-action="open-credit-limit"></cds-menu-item>` : ""}
        <cds-menu-item-divider></cds-menu-item-divider>
        <cds-menu-item label="Share link" data-action="share-list" data-id="${list.id}"></cds-menu-item>
        <cds-menu-item label="Copy as text" data-action="copy-list-text" data-id="${list.id}"></cds-menu-item>
        <cds-menu-item label="Duplicate" data-action="duplicate-list" data-id="${list.id}"></cds-menu-item>
        <cds-menu-item-divider></cds-menu-item-divider>
        <cds-menu-item label="Delete fleet" kind="danger" data-action="delete-list" data-id="${list.id}"></cds-menu-item>
      </cds-menu>
    </cds-overflow-menu>`;
}

function shipyardView(state: AppState): string {
  const list = activeList(state);
  if (!list)
    return `${topbar()}<main class="empty-state"><p>That fleet was not found.</p><p><a href="#/fleets">Back to Fleets</a></p></main>`;

  const customs = state.customFactions;
  const faction = findFaction(list.fleet.factionId, customs);
  const { total, remaining } = listTotals(list, customs);
  const cap = list.fleet.creditsLimit;
  const unlimited = list.unlimitedShipyards === true;
  const over = !unlimited && remaining < 0;
  const pct = !unlimited && cap > 0 ? Math.min(100, (total / cap) * 100) : 0;

  // Masthead chrome, the same pieces the Fleet-List builder uses.
  const emblemPicker = `<button class="emblem-current-btn" data-action="open-emblem-modal" data-target="list" title="Choose an emblem">${listEmblem(list, 46)}${icon("pencil", 12, "emblem-edit-cue")}</button>`;

  // The cap is the control: a Carbon select with the only two choices, ¢300bn
  // or No Limit. No explainer text - No Limit means no credit ceiling.
  const capControl = `<span class="limit-ctl">${unlimited ? "" : `of ${creditsGlyph(13.5)}`}<cds-select class="limit-select" hide-label label-text="Credit cap" size="lg" value="${unlimited ? "none" : "300"}" data-key="cap-select"><cds-select-item value="300" data-action="sy-cap-limited">300</cds-select-item><cds-select-item value="none" data-action="sy-cap-nolimit">No Limit</cds-select-item></cds-select></span>`;

  // Ship list: every class in the faction, ascending mass. The pool holds a
  // count per class (zero when unowned). Unlimited Shipyards is not "cap lifted":
  // Every class in the faction, ascending mass. No Limit does NOT hide the list:
  // it just means every ship is available with no credit ceiling, so the whole
  // list stays visible and you can still stock a pool if you want.
  const held = (shipId: string) => list.fleet.units.find((u) => u.shipClassId === shipId)?.count ?? 0;
  const ships = faction && !list.freePlay ? [...faction.ships].sort((a, b) => a.mass - b.mass) : [];
  const shipList = ships.length
    ? ships.map((s) => shipyardShipRow(s, held(s.id))).join("")
    : "";

  // Personnel: the seven faction HVP and the five generics, in ONE flat list (no
  // heading, no faction/generic split - the generics are always available and
  // the divider was noise). Choose up to three; assignment happens at
  // requisition, not here. A small counter tracks the cap.
  const hvpMax = faction?.hvpMax ?? 3;
  const chosen = new Set(list.fleet.hvp.map((h) => h.hvpId));
  const atCap = chosen.size >= hvpMax;
  const genericIds = new Set(GENERIC_HVP.map((g) => g.id));
  const allHvp = [...(faction?.hvp ?? []), ...GENERIC_HVP];
  const hvpRows = allHvp
    .map((h) => {
      const selIndex = list.fleet.hvp.findIndex((s) => s.hvpId === h.id);
      return shipyardHvpRow(h, list.fleet.hvp[selIndex], selIndex, list.fleet.factionId, atCap, genericIds.has(h.id));
    })
    .join("");

  return `
  ${topbar()}
  <main class="shipyard ${over ? "is-over" : ""}">
    <header class="sy-head">
      <div class="sy-id">
        <span class="mf-emblem">${emblemPicker}</span>
        <span class="name-box">
          <input class="mf-name sy-name" type="text" value="${escapeHtml(list.fleet.name ?? "")}" placeholder="Untitled company" aria-label="Company name" data-action="fleet-name" />
          <button class="mf-name-gen" data-action="reroll-corp-name" title="Roll a random company name" aria-label="Roll a random company name">${icon("random", 18)}</button>
        </span>
      </div>
      <div class="sy-fac">
        ${factionSelect(list, customs)}
        ${eraSelect(list)}
      </div>
      ${fleetMenu(list, false)}
    </header>

    ${faction && !list.freePlay ? `<section class="sy-faction">${factionRuleBlock(faction, "full")}</section>` : ""}

    <div class="sy-budget ${over ? "is-over" : ""}">
      <div class="sy-budget-row">
        <span class="sy-budget-now">${credits(total)}</span>
        <span class="sy-budget-cap">${capControl}</span>
        <span class="sy-budget-free">${
          unlimited ? "No Limit" : over ? `${credits(-remaining)} over` : `${credits(remaining)} left`
        }</span>
      </div>
      ${unlimited ? "" : `<div class="sy-meter"><span class="sy-meter-fill" style="width:${pct}%"></span></div>`}
    </div>

    <div class="sy-list sy-ship-list">${shipList}</div>

    ${
      faction && !list.freePlay
        ? `<div class="sy-personnel">
      <p class="sy-hvp-count">Personnel <span>${chosen.size} of ${hvpMax} chosen</span></p>
      <div class="sy-hvp-list">${hvpRows}</div>
    </div>`
        : ""
    }

    <div class="sy-finish mf-finish">
      <cds-button has-main-content kind="tertiary" size="lg" class="mf-foot-btn" href="#/play/${list.id}">Enter Play Mode${icon("flag", 18).replace("<svg ", '<svg slot="icon" ')}</cds-button>
      <cds-button has-main-content kind="tertiary" size="lg" class="mf-foot-btn" href="#/print/${list.id}">Print setup${icon("print", 18).replace("<svg ", '<svg slot="icon" ')}</cds-button>
    </div>
  </main>
  ${toast(state)}
  ${footer()}`;
}

function builderView(state: AppState): string {
  const list = activeList(state);
  if (!list)
    return `${topbar()}<main class="empty-state"><p>That fleet was not found.</p><p><a href="#/fleets">Back to Fleets</a></p></main>`;

  // Hypergrowth uses its own single-column Shipyard screen, not this two-column
  // Fleet-List builder (see shipyardView and HYPERGROWTH-SHIPYARD.md).
  if (list.mode === "hypergrowth") return shipyardView(state);

  const customs = state.customFactions;
  const faction = findFaction(list.fleet.factionId, customs);
  const { total, remaining } = listTotals(list, customs);
  // Hypergrowth (the only mode with the Unlimited Shipyards toggle) has its own
  // screen now (shipyardView), so nothing that reaches this builder is uncapped.
  const unlimited = false;
  // A Shipyard holds ship CLASSES with a quantity, never units - units are only
  // formed at requisition, in play. So the whole panel drops "unit" language.
  // Declared here because the roster rows below read it.
  const isStocking = MODE_BUILDER_SHAPE[list.mode] === "shipyard";
  const era = MODE_ERA[list.mode];

  // Validation: the full engine for rules play, none for Free Play. The
  // Hypergrowth shipyard has no unit-size limits at build time (rules p.122),
  // ships are bought loose and only form units at requisition.
  let issues: ValidationIssue[] = [];
  let valid = true;
  if (!list.freePlay && faction) {
    const result = validateFleet(list.fleet, makeCatalog(customs));
    // Mode-specific relaxations: shipyard modes buy loose ships (no unit-size
    // limit at build time) and Management Training selects no HVP (p.65).
    const drop = new Set<string>();
    // Management Training uses the Training Fleet as a Shipyard (p.65): loose
    // ships, no unit-size limit at build time.
    if (list.mode === "management-training") {
      drop.add("UNIT_SIZE_EXCEEDED");
    }
    // HVP is not chosen at build for Management Training (no HVP), nor for Age of
    // Unity, where HVP are deferred until the missions are known and assigned in
    // print/play. Only Armageddon requires HVP chosen pre-play.
    if (list.mode === "management-training" || list.mode === "age-of-unity") {
      drop.add("HVP_COUNT");
    }
    // Combat Simulator does not let you pick personnel: the scenario issues
    // three Seasoned Captains (p.63, transcribed in the guide above). One of
    // each is a fleet-BUILDING rule, and this fleet was not built - so the
    // duplicate check does not apply to it.
    if (list.mode === "combat-simulator") drop.add("HVP_DUPLICATE");
    issues = result.issues.filter((i) => !drop.has(i.code));
    valid = !issues.some((i) => i.severity === "error");
  }


  const unitNames = unitDisplayNames(list.fleet.units, faction, customs);
  const autoUnitName = (unitId: string) => unitNames.get(unitId) ?? "";

  // Personnel catalog. Turning one on is the whole interaction: the card you
  // just clicked becomes its own record, with the field for naming them right
  // there. Nothing lives in a second place, so there is no separate
  // roster-personnel list to keep in sync.
  const hvpMax = list.freePlay ? 99 : (faction?.hvpMax ?? 3);
  const hvpMin = faction?.hvpMin ?? 3;
  const atHvpCap = list.fleet.hvp.length >= hvpMax;
  // A stable toggle row (the Shipyard's sy-hvp shape): the check button on the
  // right flips chosen on/off and never changes the row's WIDTH, so the list
  // cannot jitter sideways. Choosing somebody does open a name field on the row
  // and that costs one line - a deliberate exception, because the alternative
  // was storing a name the game asks for with nowhere to type it. The line's
  // height is fixed (see .hvp-title in style.css) so the cost is the same one
  // line for everybody, every time. Carrier assignment (Armageddon only) is a
  // separate block below, so choosing an HVP here shifts nothing above it.
  const personnelCard = (h: Hvp, source: string) => {
    const selIndex = list.fleet.hvp.findIndex((sel) => sel.hvpId === h.id);
    const isChosen = selIndex !== -1;
    const isGeneric = source === "Generic";
    const disabled = !isChosen && atHvpCap;
    return `
    <article class="sy-hvp ${isChosen ? "is-chosen" : ""} ${isGeneric ? "is-generic" : ""}">
      <div class="sy-hvp-body">
        ${hvpNameLine(h, selIndex, list.fleet.factionId, list.fleet.hvp[selIndex]?.customName)}
        <span class="sy-hvp-rule">${ruleText(h.rule)}</span>
      </div>
      <button class="sy-hvp-check ${isChosen ? "is-on" : ""}" data-action="${isChosen ? "remove-hvp" : "add-hvp"}" ${isChosen ? `data-index="${selIndex}"` : `data-hvp="${h.id}"`} aria-pressed="${isChosen}" ${disabled ? 'aria-disabled="true"' : ""} title="${isChosen ? `Remove ${escapeHtml(h.name)}` : disabled ? "Personnel full" : `Add ${escapeHtml(h.name)}`}">${icon(isChosen ? "check" : "plus", 16)}</button>
    </article>`;
  };
  /**
   * WHICH HALF OF THE HVP STEP IS DEFERRED, PER ERA.
   *
   * "Choose" and "assign" are two things, and the eras split them differently:
   *
   *   Armageddon    choose AND assign at build time, before the mission is
   *                 chosen (p.79 step 4) - so both live in this builder.
   *   Age of Unity  the Fleet List you bring is built in advance and the HVP
   *                 system is part of building it, so you CHOOSE here; the
   *                 units exist at build time but the assignment is step 5,
   *                 after the missions are rolled (p.92), so that half is in
   *                 Play Mode.
   *   Hypergrowth   neither, really: a Shipyard has no units until Requisition
   *                 forms one mid-game (p.122), so there is nothing to assign
   *                 to at setup. See hvpRequisitionNote.
   *
   * The count is not enforced for Age of Unity (HVP_COUNT is dropped for the
   * mode) because a player may reasonably arrive with the three in their head
   * rather than in the app, and a list that is otherwise legal should not be
   * flagged for it. Choosing here is offered, not demanded.
   */
  const hvpAssignBlock =
    list.mode === "armageddon" || list.mode === "combat-simulator" ? hvpAssignPanel(list, faction, customs) : "";
  // Combat Simulator issues a fixed crew rather than offering a choice: "All
  // three of your HVP are Seasoned Captains" (p.63). The picker below is one
  // card per HVP *type*, so it physically cannot show three of one person - it
  // would collapse them to a single card and strand the other two, unremovable,
  // while the counter still read 3/3. The scenario gets its own roster instead:
  // one row per captain issued, each assignable, none removable.
  const isFixedCrew = list.mode === "combat-simulator";
  const fixedCrewRoster = list.fleet.hvp
    .map((sel, i) => {
      const def = hvpById(sel.hvpId, faction);
      if (!def) return "";
      // Three Seasoned Captains, all the same rule and all issued rather than
      // chosen - so the name is the only thing that tells them apart, and each
      // row carries its own field keyed to its own index.
      return `
      <article class="personnel-row chosen">
        <div class="personnel-body">
          ${hvpNameLine(def, i, list.fleet.factionId, sel.customName, "personnel-name")}
          <span class="personnel-rule">${ruleText(def.rule)}</span>
        </div>
      </article>`;
    })
    .join("");

  const personnelCatalog = isFixedCrew
    ? fixedCrewRoster
    : faction
      ? faction.hvp.map((h) => personnelCard(h, escapeHtml(faction.name))).join("") +
        GENERIC_HVP.map((h) => personnelCard(h, "Generic")).join("")
      : GENERIC_HVP.map((h) => personnelCard(h, "Generic")).join("");

  // Roster units, in the Shipyard's single-column row shape: name + cost +
  // control on the head line, stat chips and weapons beneath. A unit is an
  // instance with its own size (unit-count), unlike the Shipyard's class pool.
  // Lightest first, as everywhere else.
  const unitRows = unitsByMass(list.fleet.units, faction, customs)
    .map((u) => {
      const r = resolveShip(u.shipClassId, faction, customs);
      const unitName = autoUnitName(u.id);
      const cost = r ? r.ship.cost * u.count : 0;
      const carried = list.fleet.hvp
        .filter((h) => h.assignedUnitId === u.id)
        .map((h) => {
          const def = hvpById(h.hvpId, faction);
          // The person you named, not the job you hired - the roster row is
          // where you look to see who is aboard which ship.
          return { name: hvpDisplayName(h, faction), rule: def?.rule ?? "" };
        });
      const maxCount = list.freePlay ? 99 : r?.ship.mass === 3 ? 1 : 3;
      const unitLabel = u.name || unitName || r?.ship.name || "this unit";
      const showSpecies = faction?.requiresSpecies && !list.freePlay;
      // Mass 3 hulls are always a single ship (maxUnitSize), so they carry no
      // size stepper at all - just a remove control in its place.
      const noStepper = !list.freePlay && r?.ship.mass === 3;
      const carryMarkup = carried.length
        ? `<span class="ru-carry">${icon("commander", 12)}${carried
            .map(
              (c) => `<details class="hvp-pop"><summary title="What does ${escapeHtml(c.name)} do?">${escapeHtml(c.name)}</summary><span class="hvp-pop-panel"><span class="hvp-pop-name">${escapeHtml(c.name)}</span><span class="hvp-pop-rule">${ruleText(c.rule)}</span></span></details>`,
            )
            .join('<span class="ru-carry-sep">,</span> ')}</span>`
        : "";
      const nameCell = isStocking
        ? `<span class="ru-classname">${escapeHtml(r?.ship.name ?? unitName)}</span>`
        : // The ship's default name IS the field's name - the same string the
          // placeholder shows. It has to be stated here as well because a
          // placeholder stops counting as the accessible name the moment the
          // field has a value, so renaming a unit used to leave it nameless.
          `<input class="unit-name-input sy-unit-name" type="text" value="${escapeHtml(u.name ?? "")}" placeholder="${escapeHtml(unitName)}" aria-label="${escapeHtml(unitName || r?.ship.name || "Unit")}" data-action="unit-name" data-unit="${u.id}" />`;
      const control = !r
        ? ""
        : noStepper
          ? `<button class="ru-remove sy-unit-remove" data-action="remove-unit" data-unit="${u.id}" title="Remove this unit" aria-label="Remove ${escapeHtml(unitLabel)}">${icon("trash", 14)}</button>`
          : `<span class="stepper sy-qty">
              <button class="${u.count <= 1 ? "will-remove" : ""}" data-action="unit-count" data-unit="${u.id}" data-delta="-1" aria-label="${u.count <= 1 ? `Remove ${escapeHtml(unitLabel)}` : `One fewer ship in ${escapeHtml(unitLabel)}`}" title="${u.count <= 1 ? "Remove this unit" : "One fewer ship"}">${icon("minus", 16)}</button>
              <span class="stepper-count">${u.count}</span>
              <button data-action="unit-count" data-unit="${u.id}" data-delta="1" ${u.count >= maxCount ? 'aria-disabled="true"' : ""} aria-label="${u.count >= maxCount ? `${escapeHtml(unitLabel)} is at its maximum of ${maxCount} ships` : `One more ship in ${escapeHtml(unitLabel)}`}" title="${u.count >= maxCount ? `Maximum ${maxCount} ships in a unit` : "One more ship"}">${icon("plus", 16)}</button>
            </span>`;
      return `
      <article class="sy-ship sy-unit ${r ? "" : "unresolved"}" data-roster-key="${u.id}">
        <div class="sy-ship-head">
          <span class="sy-unit-id">${r ? "" : `<span class="roster-unit-glyph">${icon("warning", 18)}</span>`}${nameCell}</span>
          <span class="sy-ship-cost">${r ? costBreakdown(u.count, r.ship.cost) : credits(cost)}</span>
          ${control}
        </div>
        ${carried.length || showSpecies ? `<div class="sy-unit-sub">${carryMarkup}${showSpecies ? speciesSwitch(u) : ""}</div>` : ""}
        ${r ? `<div class="sy-ship-data">${statGuns(r.ship)}</div>` : ""}
      </article>`;
    })
    .join("");

  // One button showing the current mark; the whole picker lives in a popover so
  // it stops eating a row in the setup band.
  const emblemPicker = `<button class="emblem-current-btn" data-action="open-emblem-modal" data-target="list" title="Choose an emblem">${listEmblem(list, 46)}${icon("pencil", 12, "emblem-edit-cue")}</button>`;

  // In the credits row the limit is plain text, "/¢300". Changing it is in the
  // Actions menu ("Credit limit"), which opens creditLimitModal. It was a
  // Carbon select right here, but a select spends 64px on its padding and
  // chevron, and with it the row overflowed a 390px phone whenever "1 to
  // resolve" showed: the row wrapped to two lines, and choosing or dropping
  // one personnel card made the whole page below jump 31px.
  const limitControl = unlimited ? "∞" : `<span class="limit-ctl">/${credits(list.fleet.creditsLimit)}</span>`;



  const nUnits = list.fleet.units.length;
  // The fleet's legality sits in the credits row beside what is left to
  // spend (Jet: "the 1 to resolve should live next to the cash remaining"):
  // both answer "is this fleet done?", and the row is pinned while you scroll.
  // Something to fix is the warning mark alone (Jet: no "1", "just the
  // warning icon"); tapping it opens the list. The count is in its name for
  // screen readers.
  const fleetStatus =
    // A legal fleet says nothing worth a standing line; the line is only spent
    // when there is something to resolve. Free Play always announces itself.
    list.freePlay
      ? '<p class="yard-status is-muted">Free Play, no rules check</p>'
      : // An empty fleet is not a broken one. "2 to resolve" in red before the
        // first ship was added greeted every new fleet with an error.
        issues.length > 0 && nUnits > 0
        ? `<details class="yard-status-pop">
          <summary class="yard-status is-fail" aria-label="${issues.length === 1 ? "One thing" : `${issues.length} things`} to resolve">${icon("warning", 20)}</summary>
          <ul class="yard-status-panel issue-list">${issues.map(issueLine).join("")}</ul>
        </details>`
        : nUnits > 0
          ? // The mark alone, in the warning mark's place and size, so the row
            // does not change width between the two (Jet: "instead of legal
            // let's just have a carbon:checkbox-checked-filled").
            `<p class="yard-status is-ok" role="img" aria-label="Legal" title="Legal">${icon("legal", 20)}</p>`
          : "";

  return `
  ${topbar()}
  ${trainingGuide(list.mode, state.onboarding.visits <= 1)}

  <main class="shipyard builder-fleet ${remaining < 0 ? "is-over" : ""}">
    <header class="sy-head">
      <div class="sy-id">
        <span class="mf-emblem">${emblemPicker}</span>
        <span class="name-box">
          <input class="mf-name sy-name" type="text" value="${escapeHtml(list.fleet.name ?? "")}" placeholder="Untitled fleet" aria-label="Fleet name" data-action="fleet-name" />
          <button class="mf-name-gen" data-action="gen-fleet-name" title="Roll a random fleet name" aria-label="Roll a random fleet name">${icon("random", 18)}</button>
        </span>
        <!-- No eraser button. It sat flush against the field, a thumb a few px
             off the name blanked it with no undo, and clearing a text field is
             something every phone keyboard already does. -->
      </div>
      <div class="sy-fac">
        ${factionSelect(list, customs)}
        ${eraSelect(list)}
      </div>
      ${fleetMenu(list, !!faction && !list.freePlay, true)}
    </header>

    ${faction && !list.freePlay ? `<section class="sy-faction">${factionRuleBlock(faction, "full")}</section>` : ""}

    <div class="sy-budget ${remaining < 0 ? "is-over" : ""}">
      <div class="sy-budget-row">
        <span class="sy-budget-now">${credits(total)}</span>
        <span class="sy-budget-cap">${limitControl}</span>
        <div class="sy-budget-status">${fleetStatus}</div>
        ${remaining < 0 ? `<span class="sy-budget-free">${credits(-remaining)} over</span>` : ""}
        ${
          list.freePlay || faction
            ? `<cds-button has-main-content kind="primary" size="lg" class="sy-add-unit" data-action="open-add-unit">Add ${isStocking ? "ship" : "unit"}${icon("plus", 16).replace("<svg ", '<svg slot="icon" ')}</cds-button>`
            : ""
        }
      </div>
      ${/* One row and a line. The band used to be three readings of one sum,
            "¢0 / ¢400", "¢400 left" and a meter, over two rows, with Add unit
            on the second (Jet: "still feels wasteful"). What is spent and the
            limit stay; the meter is the band's bottom edge; "left" shows only
            when it turns into "over". Add unit is pinned at the row's end, so
            it is in reach anywhere down a long roster. */ ""}
      <div class="sy-meter"><span class="sy-meter-fill" style="width:${list.fleet.creditsLimit > 0 ? Math.min(100, (total / list.fleet.creditsLimit) * 100) : 0}%"></span></div>
    </div>

    <div class="sy-cols">
    <div class="sy-col-fleet">
    <h3 class="visually-hidden">${isStocking ? "Your shipyard" : "Your fleet"}</h3>

    <div class="sy-list">${
      // Nothing when empty. The dashed "No units yet / Tap Add unit to begin"
      // box restated the button sitting directly above it.
      nUnits ? unitRows : ""
    }</div>
    </div>

    ${
      // Management Training selects no HVP (p.65). Every other mode shows the
      // personnel picker; Age of Unity notes it is optional until missions land.
      list.mode === "management-training"
        ? ""
        : `<div class="sy-personnel">
      <p class="sy-hvp-count">${isFixedCrew ? "Personnel" : "High-Value Personnel"} <span>${
          isFixedCrew
            ? "issued by the scenario"
            : `${list.fleet.hvp.length} of ${list.freePlay ? "any" : hvpMin === hvpMax ? hvpMax : `${hvpMin}–${hvpMax}`} chosen`
        }</span></p>
      ${list.mode === "age-of-unity" ? '<p class="sy-hvp-note">Choose your personnel here. In Age of Unity you put them aboard ships at the table, once the missions are rolled.</p>' : ""}
      ${isFixedCrew ? `<div class="mf-list personnel-grid">${personnelCatalog}</div>` : `<div class="sy-hvp-list">${personnelCatalog}</div>${hvpAssignBlock}`}
    </div>`
    }
    </div>

    <div class="sy-finish mf-finish">
      <cds-button has-main-content kind="tertiary" size="lg" class="mf-foot-btn" href="#/play/${list.id}">Enter Play Mode${icon("flag", 18).replace("<svg ", '<svg slot="icon" ')}</cds-button>
      <cds-button has-main-content kind="tertiary" size="lg" class="mf-foot-btn" href="#/print/${list.id}">Print setup${icon("print", 18).replace("<svg ", '<svg slot="icon" ')}</cds-button>
    </div>
  </main>
  ${toast(state)}
  ${footer()}
  ${addUnitModal(state)}
  ${shipReferenceModal(state)}
  ${creditLimitModal(state)}`;
}


// The Add-unit picker: the faction's ship classes in a 2x2 grid by Mass (0-3),
// each a full catalogue row you tap to add as a new unit. Free Play offers every
// faction's ships in the same grid. The roster's own size control grows a unit
// after it is added, so a class can be added as several separate units.
function addUnitModal(state: AppState): string {
  const m = state.ui.modal;
  if (!m || m.kind !== "add-unit") return "";
  const list = activeList(state);
  if (!list) return "";
  const customs = state.customFactions;
  const faction = findFaction(list.fleet.factionId, customs);
  const isStocking = MODE_BUILDER_SHAPE[list.mode] === "shipyard";
  const ownedCount = (addId: string) => list.fleet.units.filter((u) => u.shipClassId === addId).length;
  const pool: { ship: ShipClass; owner: Faction; composite: boolean }[] = list.freePlay
    ? allFactions(customs).flatMap((f) => f.ships.map((s) => ({ ship: s, owner: f, composite: true })))
    : faction
      ? faction.ships.map((s) => ({ ship: s, owner: faction, composite: false }))
      : [];

  // The Alliance tags every unit with a species (Fractious Coalition), so for
  // them a tap on a ship opens three buttons on that card and the species is
  // chosen as part of adding it. A species bar at the top of the dialog was
  // tried first and dropped: it read as a filter on the ship list, not as a
  // choice about the ship you were about to add.
  const needsSpecies = !!faction?.requiresSpecies && !list.freePlay;
  const auCard = (ship: ShipClass, addId: string, owned: number) => `
      <div class="au-card-wrap ${m.pickFor === addId ? "is-picking" : ""}" data-key="au-${addId}">
      <button class="au-card" data-action="${needsSpecies ? "add-unit-pick" : "add-unit"}" data-ship="${addId}" title="Add ${escapeHtml(ship.name)}" ${needsSpecies ? `aria-expanded="${m.pickFor === addId}"` : ""}>
        <span class="au-card-grid">
          <span class="au-card-id">
            <span class="au-card-name">${escapeHtml(ship.name)}</span>
            <span class="au-card-cost">${credits(ship.cost)}</span>
            ${owned ? `<span class="au-card-owned">${owned} in fleet</span>` : ""}
          </span>
          ${statGuns(ship)}
        </span>
      </button>
      ${
        needsSpecies && m.pickFor === addId
          ? `<div class="au-species-pick" role="group" aria-label="Add ${escapeHtml(ship.name)} as">${ALLIANCE_SPECIES.map(
              (sp) => `<cds-button kind="tertiary" size="md" data-action="add-unit" data-ship="${addId}" data-species="${sp}">${sp}</cds-button>`,
            ).join("")}</div>`
          : ""
      }
      </div>`;
  // Grouped by mass, lightest first, with a plain rule between groups and no
  // heading. It used to be four blocks under MASS 0 to MASS 3 headings; Jet cut
  // the headings (every card carries its own Mass chip), then asked for the
  // divisions between masses back, so the groups stay and only the words went.
  const cards = [0, 1, 2, 3]
    .map((mass) =>
      pool
        .filter((p) => p.ship.mass === mass)
        .map((p) => {
          const addId = p.composite ? `${p.owner.id}/${p.ship.id}` : p.ship.id;
          return auCard(p.ship, addId, ownedCount(addId));
        })
        .join(""),
    )
    .filter(Boolean)
    .map((group) => `<div class="au-list">${group}</div>`)
    .join("");
  const label = isStocking ? "ship" : "unit";
  // The dialog covers the roster, so the budget it would otherwise hide rides
  // in Carbon's label slot above the title: what is left, or how far over.
  const { remaining } = listTotals(list, state.customFactions);
  const budget =
    list.unlimitedShipyards === true
      ? "No limit"
      : remaining < 0
        ? `${creditsText(-remaining)} over`
        : `${creditsText(remaining)} left`;
  // Carbon's modal, as New Fleet: full screen on a phone, its own focus trap,
  // Escape and outside-tap close (cds-modal-closed, handled in main.ts).
  return `
  <cds-modal open size="lg" class="au-modal" data-key="au-modal">
      <cds-modal-header>
        <cds-modal-close-button></cds-modal-close-button>
        <cds-modal-heading class="au-heading">Add ${label} <span class="au-budget ${remaining < 0 ? "is-over" : ""}">${escapeHtml(budget)}</span></cds-modal-heading>
      </cds-modal-header>
      <cds-modal-body class="au-body" data-modal-primary-focus tabindex="-1">
        <div class="au-groups">${cards}</div>
      </cds-modal-body>
  </cds-modal>`;
}

/**
 * A weapon slot in short form: name, dice, range. The long form used elsewhere
 * ("Blasters: 2D6, range 0-6\", damage 1") wraps to two lines on a phone, and
 * damage is fixed by die type (D6=1, D8=2, D10=3, D12=5) so the die already
 * carries it. Returns "" for a genuinely empty slot, which callers use to drop
 * the line entirely rather than spend a row on a dash.
 */
/**
 * One ship's guns, the one way they are drawn: one line per weapon, the arc's
 * own glyph in front (the wedge for Primary, the dome for Auxiliary), then
 * the name and its dice and range. Primary first, Auxiliary second, so a card
 * reads like Jet's sketch:
 *
 *   Unit name            [wedge] primary gun
 *   Mass  Thrust ...     [dome]  auxiliary gun
 *
 * The glyph carries the arc; the word is in its accessible name and title.
 * An arc with no weapon says "None" so the two rows always line up.
 */
export function gunLines(ship: ShipClass): string {
  return `<span class="gun-arc-row">${gunArc(ship, "primary")}</span><span class="gun-arc-row">${gunArc(ship, "aux")}</span>`;
}

/** One arc's guns: the Primary row or the Auxiliary row of gunLines. */
// `slotTag` prefixes each name with PRI: or AUX: in the name's own type (Jet,
// 9 December 2026: "PRI: MANDIBLES, all same font and stuff"). Only the ship
// cards ask for it (statGuns); the Compendium table and the print roster name
// the slot in their column headers. The arc glyph already tells a screen reader
// which slot it is, so the tag is hidden from one.
export function gunArc(ship: ShipClass, kind: "primary" | "aux", slotTag = false): string {
  const weapons = kind === "primary" ? ship.primary : ship.auxiliary;
  const utility = !!ship.utilityBays && weapons.length === 0;
  const label = kind === "primary" ? "Primary" : "Auxiliary";
  const tag = slotTag ? `<span class="gun-slot" aria-hidden="true">${kind === "primary" ? "PRI" : "AUX"}:</span> ` : "";
  const glyph = `<span class="gun-arc" role="img" aria-label="${label}" title="${label}">${icon(kind === "primary" ? "arc-primary" : "arc-aux", 16)}</span>`;
  if (weapons.length)
    return weapons
      .map((w) => `<span class="gun">${glyph}<span class="gun-txt"><span class="gun-name">${tag}${escapeHtml(w.name)}</span> <span class="gun-fig"><span class="gun-dice">${w.count}${w.die}</span> <span class="gun-range">${w.rangeMin}&ndash;${w.rangeMax}"</span></span></span></span>`)
      .join("");
  if (utility) return `<span class="gun">${glyph}<span class="gun-txt"><span class="gun-name">${tag}${icon("utility", 12, "util-ico")}Utility Bays</span></span></span>`;
  // An empty arc draws nothing. It used to draw the arc glyph and "None", a row
  // that said there was nothing to say (Jet, October 2026). Where the arcs sit
  // in fixed rows (Add unit) the empty one leaves its row blank, so a lone
  // Auxiliary still lines up with the stats beside it.
  return "";
}


// The faction ship reference: one line per ship, grouped by Mass, laid out like
// the rulebook - stats plus both weapon slots at a glance. Opened from the
// masthead in every fleet-list mode.
/**
 * The credit limit, changed from the Actions menu: a Carbon select of 300, 400,
 * 500, any custom amount already set, and "Custom...", which swaps in a
 * Carbon number field. A change applies at once; the X closes the dialog.
 */
function creditLimitModal(state: AppState): string {
  if (state.ui.modal?.kind !== "credit-limit") return "";
  const list = activeList(state);
  if (!list) return "";
  const limit = list.fleet.creditsLimit;
  const preset = [300, 400, 500].includes(limit);
  const options = preset ? [300, 400, 500] : [300, 400, 500, limit].sort((x, y) => x - y);
  const field =
    state.ui.limitCustomOpen === true
      ? `<cds-text-input class="limit-custom" type="number" min="1" step="10" hide-label label="Custom limit" placeholder="Custom amount" size="md" value="${limit}" data-action="set-limit-free" data-key="limit-custom"></cds-text-input>`
      : `<cds-select class="limit-select" hide-label label-text="Credit limit" size="lg" value="${limit}" data-key="limit-select">${options
          .map((n) => `<cds-select-item value="${n}" data-action="set-limit" data-limit="${n}">${n}</cds-select-item>`)
          .join("")}<cds-select-item value="custom" data-action="open-limit-custom">Custom...</cds-select-item></cds-select>`;
  return `
  <cds-modal open size="xs" class="limit-modal" data-key="limit-modal">
    <cds-modal-header>
      <cds-modal-close-button></cds-modal-close-button>
      <cds-modal-heading>Credit limit</cds-modal-heading>
    </cds-modal-header>
    <cds-modal-body data-modal-primary-focus tabindex="-1">${field}</cds-modal-body>
  </cds-modal>`;
}

function shipReferenceModal(state: AppState): string {
  const m = state.ui.modal;
  if (!m || m.kind !== "ship-reference") return "";
  const list = activeList(state);
  if (!list) return "";
  const faction = findFaction(list.fleet.factionId, state.customFactions);
  if (!faction) return "";
  // Not a <table>: a table cannot reflow, so on a phone it could only be read by
  // scrolling sideways. This is a grid that reads as aligned columns on a wide
  // screen and collapses to a compact stacked entry on a narrow one, so the whole
  // sheet is visible at once either way. An empty slot is dropped on narrow
  // screens rather than spending a line on a dash.
  let rows = "";
  for (const mass of [0, 1, 2, 3]) {
    const ships = faction.ships.filter((s) => s.mass === mass).sort((a, b) => a.cost - b.cost);
    if (!ships.length) continue;
    rows += `<div class="sr-mass">Mass ${mass}</div>`;
    for (const s of ships) {
      const pri = gunArc(s, "primary");
      const aux = gunArc(s, "aux");
      rows += `<div class="sr-row">
        <span class="sr-name">${escapeHtml(s.name)}</span>
        <span class="sr-stats">
          <span class="sr-num" data-l="Mass">${s.mass}</span>
          <span class="sr-num" data-l="Thrust">${s.thrust}"</span>
          <span class="sr-num" data-l="SIL">${s.silhouette}</span>
          <span class="sr-num" data-l="Shields">${s.shields}</span>
        </span>
        <span class="sr-weps">
          <span class="sr-w ${pri ? "" : "is-empty"}" data-l="Primary">${pri || "&mdash;"}</span>
          <span class="sr-w ${aux ? "" : "is-empty"}" data-l="Auxiliary">${aux || "&mdash;"}</span>
        </span>
        <span class="sr-cost">${credits(s.cost)}</span>
      </div>`;
    }
  }
  return `
  <cds-modal open size="lg" class="shipref-modal" data-key="shipref-modal">
      <cds-modal-header>
        <cds-modal-close-button></cds-modal-close-button>
        <cds-modal-label>${escapeHtml(faction.name)}</cds-modal-label>
        <cds-modal-heading>Ship reference</cds-modal-heading>
      </cds-modal-header>
      <cds-modal-body class="shipref-body" data-modal-primary-focus tabindex="-1">
        <p class="shipref-cap"><span>${escapeHtml(faction.rule.name)}</span><span>Initiative ${escapeHtml(faction.initiative)}</span><span>${escapeHtml(faction.cmdTokens)} CMD a round</span></p>
        <div class="shipref">
          <div class="sr-row sr-head" aria-hidden="true">
            <span class="sr-name">Ship</span><span class="sr-num">Mass</span><span class="sr-num">Thr</span>
            <span class="sr-num">Sil</span><span class="sr-num">Shd</span>
            <span class="sr-w">Primary</span><span class="sr-w">Auxiliary</span><span class="sr-cost">Cost</span>
          </div>
          ${rows}
        </div>
      </cds-modal-body>
  </cds-modal>`;
}

// ---------------------------------------------------------------------------
// Print
// ---------------------------------------------------------------------------

/**
 * One weapon cell of a printed roster. Module level, because the Junkspace
 * crew sheet prints the same two columns and should not draw them differently.
 */
const prWeapCell = (ship: ShipClass, arc: "primary" | "aux"): string => gunArc(ship, arc);


/**
 * A Junkspace outfit, described as a fleet so the REAL print view draws it.
 *
 * A bespoke outfit sheet was written for one commit and it was the wrong
 * instinct. It had no Roster/Cards toggle, no damage or jump trackers, no ink
 * saver, no rules or actions blocks, and its own quietly different weapon
 * columns - a worse copy of the thing sitting next to it. Everything good
 * about printing in this app is in printView, and an outfit is not a different
 * kind of document: it is five units of one ship each (p.195), which is a
 * fleet with a smaller vocabulary.
 *
 * What an outfit has that a fleet does not is the pilot, so the pilot rides in
 * on the per-ship name line, which is where the sheet already prints per-ship
 * detail. The seven stock hulls are wrapped in a faction because resolveShip
 * looks ships up through one; it is never saved, never offered in the builder,
 * and exists for the length of one render.
 */
function outfitPrintView(state: AppState): string {
  const o = state.outfits.find((x) => x.id === (state.route as { outfitId: string }).outfitId);
  if (!o) return `${topbar()}<main class="empty-state"><p>That outfit was not found.</p></main>`;

  // Shaped like a real faction, not just enough of one. printView reaches for
  // the rule block, the Initiative and CMD figures and the HVP list without
  // asking whether they are there, and a half-built object crashes the render
  // rather than degrading - which is how this first went in.
  const faction = {
    id: "junkspace",
    name: "Junkspace",
    era: "Hypergrowth",
    tagline: "",
    rule: {
      name: "The Rule of Hard Knocks",
      text: "In Junkspace, if you can't figure out precisely what the rules are telling you to do: choose the interpretation or outcome that disadvantages you the most.",
    },
    // Strings and numbers where the real factions keep strings and numbers.
    // Initiative is rendered through escapeHtml, so a number here throws inside
    // the rule block rather than printing "0" - and these are the true values:
    // every pilot starts on 2D6 (p.202) and you gain 5 CMD a round (p.205).
    initiative: "2D6",
    cmdTokens: "5",
    ships: JUNKSPACE_SHIPS,
    hvp: [],
    commands: [],
  } as unknown as Faction;

  const list = {
    id: o.id,
    mode: "junkspace",
    freePlay: false,
    emblem: o.emblem,
    emblemImage: o.emblemImage,
    emblemLib: o.emblemLib,
    fleet: {
      name: o.name || "Unnamed outfit",
      factionId: "junkspace",
      creditsLimit: OUTFIT_BUDGET_K,
      units: o.ships.map((sh) => ({
        id: sh.id,
        shipClassId: sh.shipClassId,
        count: 1,
        ...(sh.shipName?.trim() ? { name: sh.shipName.trim() } : {}),
      })),
      hvp: [],
    },
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
  } as unknown as SavedList;

  /*
   * The pilot, printed. A Junkspace ship is half hull and half crew: the class
   * sets a starting perk and every perk earned since changes how that ship
   * plays (pp.212-213), and none of it is in a stat line. The mark goes on the
   * page beside the word because the three classes are told apart at a glance
   * in the app and should be on paper too.
   *
   * One ruled line under the abilities. Perks arrive between games, one per
   * ¢1k earned, and a sheet you cannot add to is a sheet you reprint every
   * game. A line rather than blank space: blank space under the last ability
   * is just the bottom of the card and nobody writes into it.
   */
  const unitExtra = (unitId: string): string => {
    const sh = o.ships.find((x) => x.id === unitId);
    if (!sh) return "";
    const base = PILOT_PERKS.find((p) => p.class === sh.pilotClass);
    const earned = o.perks
      .filter((p) => p.shipId === sh.id)
      .map((p) => {
        // Look through EVERY class list, not just this pilot's. A perk granted
        // from another class's list - which the app allows, and which the
        // Snapfire and Turbo-Spanner duplicates make ordinary - was not found
        // here, so it printed its name with no rule under it: "Killer
        // Instincts" and nothing else, which is the one thing a printed perk
        // must never be.
        const found = Object.values(PERKS_BY_CLASS)
          .flat()
          .find((x) => x.name === p.perk);
        return `<span class="pp-perk"><b>${escapeHtml(p.perk)}</b> ${found ? ruleText(found.text) : ""}</span>`;
      })
      .join("");
    const mark = PRINT_PILOT_ICON[sh.pilotClass];
    return `
      <span class="pp">
        ${base ? `<span class="pp-perk pp-perk-base"><b>${escapeHtml(base.perkName)}</b> ${ruleText(base.text)}</span>` : ""}
        ${earned}
        <span class="pp-room"></span>
      </span>`;
  };

  // The card's title line, in full: the ship, then its crew. A ship and its
  // pilot are one thing in Junkspace and reading them on one line is how you
  // find the right card on a table.
  const unitBadge = (unitId: string): string => {
    const sh = o.ships.find((x) => x.id === unitId);
    if (!sh) return "";
    const mark = PRINT_PILOT_ICON[sh.pilotClass];
    const name = sh.pilotName?.trim();
    return `<span class="pc-pilot-badge">
      ${mark ? `<img class="pp-ico" src="${mark}" alt="" />` : ""}
      <span class="pp-class">${escapeHtml(sh.pilotClass)}</span>
      ${name ? `<span class="pp-name">${escapeHtml(name)}</span>` : ""}
    </span>`;
  };

  return printView(state, { list, factions: [faction], unitExtra, unitBadge });
}

function printView(
  state: AppState,
  override?: {
    list: SavedList;
    factions: Faction[];
    /**
     * Extra markup for one unit, printed under its name in the roster and in
     * its card. A Junkspace ship is a hull AND a pilot, and the pilot's
     * abilities are the half of it a stat line cannot carry.
     */
    unitExtra?: (unitId: string) => string;
    /** A mark for the card's title line. The pilot belongs beside the ship's
     *  name, not on a row of its own halfway down the card. */
    unitBadge?: (unitId: string) => string;
  },
): string {
  const list = override?.list ?? activeList(state);
  if (!list) return `${topbar()}<main class="empty-state"><p>That fleet was not found.</p></main>`;
  const customs = override ? [...state.customFactions, ...override.factions] : state.customFactions;
  const faction = findFaction(list.fleet.factionId, customs);
  const { total } = listTotals(list, customs);
  const era = MODE_ERA[list.mode];
  const opts = state.ui.print ?? DEFAULT_PRINT;
  const paper = PAPER[opts.paper] ?? PAPER.letter;
  // Shipyard-shape modes (Hypergrowth, Management Training) don't bring a
  // fixed pre-built roster to the table (p.122): the printed sheet is a
  // shopping catalogue of what's in the Shipyard, requisitioned piecemeal
  // over the game, not a list of units already committed to the fight.
  const isShipyard = MODE_BUILDER_SHAPE[list.mode] === "shipyard";
  /*
   * Junkspace counts in a different currency and the book says so: its costs
   * are "in thousands of Juran credits (¢k), rather than the billions of
   * Galactic Universal Credits listed elsewhere in this rulebook (¢bn)"
   * (p.202). credits() draws the ¢bn mark, so an outfit printed its ¢30k loan
   * as thirty billion. Same numbers, different suffix.
   */
  const money = (n: number): string => (list.mode === "junkspace" ? `¢${n}k` : credits(n));
  // Age of Unity assigns HVP only after the missions are generated, so the sheet
  // prints every available HVP plus a blank write-in slot on each ship.
  const isUnity = list.mode === "age-of-unity";
  /*
   * Hypergrowth defers the same step, and the book says so twice: p.123 lists
   * "Choose and assign HVPs" as step 4, AFTER rolling the two D12 missions, and
   * p.141 states it outright - "In Hypergrowth and Age of Unity era games, you
   * select your HVP after you learn the missions for the game."
   *
   * So in both modes the sheet you carry to the table is the menu you choose
   * from, and "All personnel" in the print bar prints all of them. It is offered
   * nowhere else: Armageddon chooses at build (p.79 step 4), and Basic Training
   * fixes all three as Seasoned Captains (p.63), so a menu there is nine blocks
   * of paper answering a question already settled.
   */
  const defersHvp = isUnity || list.mode === "hypergrowth";
  const printAllHvp = opts.allHvp && defersHvp;
  // Credits ARE the score in these two: you spend to requisition and earn from
  // objectives, and the winner is the highest credits score (p.126).
  const isCreditsMode = list.mode === "hypergrowth" || list.mode === "management-training";

  // The printed sheet doubles as the legality check, so the header says whether
  // this list is legal. Same mode-aware relaxations the builder applies (null =
  // Free Play or no faction, i.e. nothing to check).
  const printIssues: number | null = (() => {
    if (list.freePlay || !faction) return null;
    const drop = new Set<string>();
    if (isShipyard) drop.add("UNIT_SIZE_EXCEEDED");
    if (isShipyard || isUnity) drop.add("HVP_COUNT");
    if (list.mode === "combat-simulator") drop.add("HVP_DUPLICATE");
    if (list.mode === "hypergrowth" && list.unlimitedShipyards) drop.add("OVER_BUDGET");
    return validateFleet(list.fleet, makeCatalog(customs)).issues.filter(
      (i) => !drop.has(i.code) && i.severity === "error",
    ).length;
  })();

  // A ship's silhouette is its starting HP; the tracker prints that many empty
  // boxes to tick off as damage lands.
  const hpBoxes = (hp: number) => `<span class="pr-hp">${Array.from({ length: hp }, () => '<span class="pr-hp-box"></span>').join("")}</span>`;

  /**
   * Jump trackers: where a unit IS, as opposed to how hurt it is.
   *
   * One labelled box per ship in the unit. Everywhere it is "Jumped in" alone,
   * because that is the one thing that changes about a unit's position that a
   * roster cannot know in advance. Hypergrowth adds "In reserve": a Shipyard's
   * ships are bought but not in play, and do not become a unit at all until the
   * Requisition command forms one mid-game (p.122), so "not jumped in yet" and
   * "still sitting in the Shipyard" are genuinely different states there.
   *
   * The label is on the box rather than on the column, so a row read on its own
   * mid-turn still says what the box means.
   */
  const jumpMarks = isShipyard ? 2 : 1;
  const jumpBoxes = (count: number): string =>
    Array.from(
      { length: count },
      (_, i) =>
        `<span class="pr-jump-ship">${count > 1 ? `<span class="pr-jump-n">${i + 1}</span>` : ""}${Array.from(
          { length: jumpMarks },
          () => '<span class="pr-jump-box"></span>',
        ).join("")}</span>`,
    ).join("");
  /**
   * The labels live in the column head, once, over the boxes they name - not
   * spelled out beside every box.
   *
   * Written out per ship they were the tallest thing on the sheet: a five-ship
   * unit in Hypergrowth is ten labelled lines in one cell, which stretched its
   * row past everything else in it, and the words repeated forty times down a
   * page said nothing the first two did not. Two mini-headings over two columns
   * of boxes say it once and keep a ship to one line.
   */
  // Single letters, because the column head above them already says "Jumped in
  // / in reserve" in full - these only have to say which box is which, and
  // "Jump" and "Res." at 6.5px in an 11px track ran into each other.
  const jumpHead = isShipyard
    ? '<span class="pr-jump-head"><span class="pr-jump-n"></span><span class="pr-jump-hl">J</span><span class="pr-jump-hl">R</span></span>'
    : "";

  const unitNames = unitDisplayNames(list.fleet.units, faction, customs);
  // Lightest Mass first, matching the builder and the book's ship-class tables.
  const printUnits = unitsByMass(list.fleet.units, faction, customs);

  // HVP ride a unit, and they MOVE: the benefit applies only while an in-play
  // unit carries the token, the token drops as free-floating salvage when the
  // last ship of its unit dies, and an enemy Scan can take it. So a carrier
  // printed as fixed text would be wrong by the second round. Every mode that
  // fields personnel gets a write-in box on each unit; where the carrier is
  // already chosen it is printed faintly as the starting position, with room to
  // strike it out and write the new one.
  // defersHvp, not isUnity: Hypergrowth chooses after the missions too, so a
  // Hypergrowth sheet printed with nobody chosen was printing the whole menu of
  // personnel over a roster with no column to write the chosen ones into.
  const fieldsHvp = defersHvp || list.fleet.hvp.length > 0;
  const hvpCarrierCell = (u: FleetUnit): string => {
    if (!fieldsHvp) return "";
    const held = list.fleet.hvp
      .filter((h) => h.assignedUnitId === u.id)
      .map((h) => hvpDisplayName(h, faction));
    return `<td class="pr-hvp-slot">${
      held.length ? `<span class="pr-hvp-start">${escapeHtml(held.join("; "))}</span>` : ""
    }<span class="pr-writein"></span></td>`;
  };

  // One continuous unit-row table, in the manner of Army Forge / Infinity Army
  // roster printouts: every unit is one scannable row with stat columns, and
  // per-unit annotations (species, carried personnel) fold into a quiet
  // second line under the unit name rather than their own boxes.
  /**
   * A stat figure with its own glyph, and a weapon line with its arc.
   *
   * The glyphs belong on the ROWS, not in the column heads. A header reads once,
   * at the top of a page - and on a roster that runs past one page, not even
   * that - while a row is what somebody has a finger on mid-turn. The per-unit
   * cards below already pair every figure with its mark (statChips) and every
   * gun with its arc (cardWeapons), so this makes the table read the same way
   * the cards do rather than making you count columns back to a heading.
   *
   * Coloured exactly as the cards colour them - the same stat-ico classes, the
   * same blue arc - because parity is the point: whichever view you print, the
   * same fact should look the same. The sheet keeps colour on purpose anyway
   * (see the Ink saver toggle, which drops fills and heavy rules but keeps
   * colour, since a coloured line costs no more ink than a black one).
   */
  const prNum = (name: string, value: string): string =>
    `<span class="prn">${icon(name, 10, `prn-ico stat-ico stat-ico-${name.replace("stat-", "")}`)}<span class="prn-v">${value}</span></span>`;

  const unitRows = printUnits
    .map((u) => {
      const r = resolveShip(u.shipClassId, faction, customs);
      if (!r) return "";
      const ship = r.ship;
      const title = u.name || unitNames.get(u.id) || ship.name;
      const carried = list.fleet.hvp
        .filter((h) => h.assignedUnitId === u.id)
        .map((h) => hvpDisplayName(h, faction));
      // Carried personnel used to be repeated here as well as in the HVP
      // column; the column is the one that can be amended mid-game, so this
      // line carries only what the column does not.
      const notes = u.species ? `Species: ${u.species}` : "";
      // Player-given ship names are cosmetic but they are how the player refers
      // to the ship at the table, so the sheet has to carry them. Blank slots in
      // a partially-named stack are dropped rather than printed as gaps.
      const named = (u.shipNames ?? []).slice(0, u.count).filter((n) => n && n.trim());
      // One hull-tracker box group per ship in the stack, so a 4-ship unit gets
      // four separately-trackable damage tallies, not one shared box.
      const trackCell = opts.trackers
        ? `<td class="pr-track">${Array.from({ length: u.count }, () => `<span class="pr-track-ship">${hpBoxes(ship.silhouette)}</span>`).join("")}</td>`
        : "";
      const jumpCell = opts.jumpTrackers ? `<td class="pr-jump">${jumpBoxes(u.count)}</td>` : "";
      // Shipyard modes: one checkbox per ship, ticked off as each is
      // requisitioned into play over the course of the game (p.122).
      const reqCell = isShipyard
        ? `<td class="pr-req">${Array.from({ length: u.count }, () => `<span class="pr-req-box"></span>`).join("")}</td>`
        : "";
      // The class line only appears when YOU named the unit. An unnamed unit
      // takes its ship class as its display name, so printing the class
      // underneath repeated it - and a `title !== ship.name` test did not catch
      // that, because the auto-name pluralises: "Taurus Assault Wings x3" over
      // "Taurus Assault Wing" is the same words twice with one letter between
      // them, and every multi-ship unit in the fleet printed that way. What
      // matters is whether the name came from a person, so that is what is
      // tested. Free Play keeps the line whatever the name, because there it
      // also carries which faction the class belongs to.
      const showClass = (u.name?.trim() ? u.name.trim() !== ship.name : false) || list.freePlay;
      const countSuffix = u.count > 1 ? ` <span class="pr-unit-x">&times;${u.count}</span>` : "";
      return `
      <tr>
        <td class="pr-unit">
          <span class="pr-unit-name">${escapeHtml(title)}${countSuffix}</span>
          ${named.length ? `<span class="pr-unit-ships">${escapeHtml(named.join(" / "))}</span>` : ""}
          ${notes ? `<span class="pr-unit-notes">${escapeHtml(notes)}</span>` : ""}
        </td>
        <td class="pr-num">${prNum("stat-mass", String(ship.mass))}</td>
        <td class="pr-num">${prNum("stat-thrust", `${ship.thrust}"`)}</td>
        <td class="pr-num">${prNum("stat-silhouette", String(ship.silhouette))}</td>
        <td class="pr-num">${prNum("stat-shields", String(ship.shields))}</td>
        <td class="pr-weap">${prWeapCell(ship, "primary")}</td>
        <td class="pr-weap">${prWeapCell(ship, "aux")}</td>
        <td class="pr-num pr-cost">${costBreakdown(u.count, ship.cost, money)}</td>
        ${reqCell}
        ${trackCell}
        ${jumpCell}
        ${hvpCarrierCell(u)}
      </tr>
      ${
        override?.unitExtra
          ? `<tr class="pr-pilot-row"><td colspan="99">${override.unitExtra(u.id)}</td></tr>`
          : ""
      }`;
    })
    .join("");

  const unitBlocks = unitRows
    ? `
    <table class="print-roster" ${opts.trackers || opts.jumpTrackers ? 'data-dense="1"' : ""}>
      <thead>
        <tr>
          <th class="pr-unit">${isShipyard ? "Ship class" : "Unit"}</th>
          <!--
            Plain words up here. The glyphs are on the ROWS - see prNum and
            prWeapCell below - because a header only reads once, at the top of a
            page, and this sheet is read at a table with a row under a finger.
          -->
          <th class="pr-num">Mass</th><th class="pr-num">Thr</th><th class="pr-num">Sil</th><th class="pr-num">Shd</th>
          <th class="pr-weap">Primary weapons</th><th class="pr-weap">Auxiliary weapons</th><th class="pr-cost">Cost</th>${isShipyard ? '<th class="pr-req">Req’d</th>' : ""}${opts.trackers ? '<th class="pr-track">Hull</th>' : ""}${opts.jumpTrackers ? `<th class="pr-jump">${isShipyard ? "Jumped in / in reserve" : "Jumped in"}${jumpHead}</th>` : ""}${fieldsHvp ? '<th class="pr-hvp-slot">HVP carried</th>' : ""}
        </tr>
      </thead>
      <tbody>${unitRows}</tbody>
    </table>`
    : "";

  // Per-unit cards: a stat card each, several to a page, cut-and-keep at the
  // table. Never split across a page. HP boxes appear when trackers are on.
  const unitCards = printUnits
    .map((u) => {
      const r = resolveShip(u.shipClassId, faction, customs);
      if (!r) return "";
      const ship = r.ship;
      const title = u.name || unitNames.get(u.id) || ship.name;
      const carried = list.fleet.hvp
        .filter((h) => h.assignedUnitId === u.id)
        .map((h) => hvpDisplayName(h, faction));
      const named = (u.shipNames ?? []).slice(0, u.count).filter((n) => n && n.trim());
      // Card layout follows the sketch: name and count on one line with the
      // cost, then a left column (stat block) beside a right column of weapons
      // - not stacked, so the card uses its full width instead of running tall.
      // Same rule as the roster row above: the class line is only worth ink when
      // a PERSON named this unit. `title === ship.name` never caught the common
      // case, because the auto-name pluralises - "Taurus Assault Wings" over
      // "Taurus Assault Wing" printed on every multi-ship card too, not just in
      // the table. Roster and cards now say it or stay quiet together.
      // NO CLASS REMINDER. If you named a unit Paris, the sheet printed
      // "Corvette" under it in every view, every time, forever - the app
      // correcting your own roster back at you. You know what you built.
      const classLine = "";
      const extras = [classLine, u.species ? escapeHtml(u.species) : ""].filter(Boolean).join(", ");
      return `
      <article class="print-card">
        <header class="pc-head">
          <span class="pc-name">${escapeHtml(title)}${u.count > 1 ? ` <span class="pc-x">&times;${u.count}</span>` : ""}</span>
          ${override?.unitBadge?.(u.id) ?? ""}
          <span class="pc-cost">${costBreakdown(u.count, ship.cost, money)}</span>
        </header>
        ${extras ? `<p class="pc-sub">${extras}</p>` : ""}
        <div class="pc-body">
          <div class="pc-main"><div class="pc-stats-chips">${statChips(ship)}</div></div>
          <div class="pc-weapons-col">${cardWeapons(ship)}</div>
        </div>
        ${named.length ? `<p class="pc-ships">${escapeHtml(named.join(" / "))}</p>` : ""}
        ${override?.unitExtra?.(u.id) ?? ""}
        ${carried.length ? `<p class="pc-carry">Carrying: ${escapeHtml(carried.join("; "))}</p>` : ""}
        ${
          opts.jumpTrackers
            ? `<div class="pc-track pc-jump">${jumpHead}${jumpBoxes(u.count)}</div>`
            : ""
        }
        ${
          // One row per ship in the unit, one box per point of Silhouette,
          // because Silhouette is the ship's starting HP (src/types.ts). It
          // used to print as an unheaded block of empty squares, which read as
          // a printing fault rather than a damage tracker. It says what it is
          // now, and each ship's row is numbered so you can tell them apart.
          opts.trackers
            ? `<div class="pc-track">
                 ${Array.from(
                   { length: u.count },
                   (_, i) =>
                     `<span class="pc-track-row"><span class="pc-track-label">${u.count > 1 ? `Ship ${i + 1}` : "Hull"}</span>${hpBoxes(ship.silhouette)}</span>`,
                 ).join("")}
               </div>`
            : ""
        }
      </article>`;
    })
    .join("");

  const cardBlocks = unitCards ? `<div class="print-cards">${unitCards}</div>` : "";

  // NO COMMAND-TOKEN STRIP. "Damage trackers" printed one, plus a credit
  // balance or a reserve line, which is three unrelated things behind one
  // checkbox: you tick it to get HP boxes on your ships and it also staples a
  // CMD counter and a blank rule to the top of the sheet. A toggle does the
  // thing it is named after.

  // No carrier line. The roster above has an HVP column per unit, which is where
  // the assignment is actually written and amended; repeating it here (or, worse,
  // printing a blank rule to write it on a second time) said the same thing twice.
  const selectedBlock = (sel: (typeof list.fleet.hvp)[number]) => {
    const def = hvpById(sel.hvpId, faction);
    if (!def) return "";
    const displayName = hvpDisplayName(sel, faction);
    const generic = GENERIC_HVP.some((g) => g.id === sel.hvpId);
    return `
      <section class="print-hvp ${generic ? "is-generic" : ""}">
        <h4>${escapeHtml(displayName)}</h4>
        <p>${ruleText(def.rule)}</p>
      </section>`;
  };
  const isGenericSel = (sel: (typeof list.fleet.hvp)[number]) => GENERIC_HVP.some((g) => g.id === sel.hvpId);
  /*
   * The same block, drawn from the definition rather than from a selection, so
   * the whole menu can print: your faction's seven and the five generics.
   *
   * The chosen ones are MARKED and left in place rather than lifted into a
   * section of their own. Splitting the list would print several of them twice,
   * and the objection that killed the old always-print-everything behaviour was
   * that your three were lost among the nine you did not take - which a mark
   * answers on its own. A chosen entry prints whatever you named them, since
   * that is what is written on the roster's HVP carried column.
   */
  const menuBlock = (d: Hvp): string => {
    const sel = list.fleet.hvp.find((h) => h.hvpId === d.id);
    const generic = GENERIC_HVP.some((g) => g.id === d.id);
    return `
      <section class="print-hvp ${generic ? "is-generic" : ""} ${sel ? "is-chosen" : ""}">
        <h4>${escapeHtml(sel ? hvpDisplayName(sel, faction) : d.name)}${sel ? '<span class="print-hvp-mark">chosen</span>' : ""}</h4>
        <p>${ruleText(d.rule)}</p>
      </section>`;
  };
  /*
   * Your faction's own, and no generics (user, 2026-08-15: "when you have all
   * personnel toggled on, don't bother showing generics"). The five generics are
   * the same five for every fleet in the game and they are on the shipyard
   * screen you chose from; printing them here spent a third of the block on a
   * list that never changes, in among the seven that are the point.
   *
   * A generic you actually CHOSE still prints - it is in your fleet, and a sheet
   * that drops somebody you took is a worse failure than one that lists five you
   * did not.
   */
  const hvpMenu = [
    ...(faction?.hvp ?? []),
    ...GENERIC_HVP.filter((g) => list.fleet.hvp.some((h) => h.hvpId === g.id)),
  ]
    .map(menuBlock)
    .join("");
  const hvpBlocks = {
    own: list.fleet.hvp.filter((h) => !isGenericSel(h)).map(selectedBlock).join(""),
    shared: list.fleet.hvp.filter(isGenericSel).map(selectedBlock).join(""),
  };
  const hasHvpBlocks = hvpBlocks.own !== "" || hvpBlocks.shared !== "";


  // Actions and Commands reference: the full set every fleet can use, so the
  // sheet replaces the rulebook at the table. Requisition is Hypergrowth-only,
  // so it only appears for the Shipyard-shape modes.
  //
  // This fleet's own rules are read (see src/command-effects.ts) and folded in:
  // a discounted command prints at its real cost with the old one struck out, a
  // granted command prints as a full entry alongside the core ones, and a rule
  // that alters a command prints under it. The sheet is meant to replace the
  // rulebook, so it has to answer "what does Red Alert cost ME" without sending
  // the reader off to cross-reference their own faction rule.
  const effects = commandEffectsFor(list, faction);
  const usableCommands = CORE_COMMANDS.filter((c) => !c.shipyardOnly || isShipyard);
  const commandEntry = (name: string, cost: number, text: string, extra: string) =>
    `<dt>${escapeHtml(name)} <span class="print-ref-cost">${cost} CMD</span></dt><dd>${ruleText(text)}${extra}</dd>`;

  const coreEntries = usableCommands
    .map((c) => {
      const { cost, change } = effectiveCost(c.name, c.cost, effects.costChanges);
      const discount = change
        ? `<span class="print-ref-mod">${cost} CMD for you${costChangeSuffix(change)} — ${escapeHtml(change.source)}</span>`
        : "";
      const mods = effects.notes
        .filter((n) => n.command === c.name)
        .map((n) => `<span class="print-ref-mod">${ruleText(n.text)} — ${escapeHtml(n.source)}</span>`)
        .join("");
      // Print the original cost struck through when a rule undercuts it, so the
      // reader can see it IS the discounted one and not a misprint.
      const costCell = change
        ? `<span class="print-ref-cost"><s>${c.cost}</s> ${cost} CMD</span>`
        : `<span class="print-ref-cost">${c.cost} CMD</span>`;
      return `<dt>${escapeHtml(c.name)} ${costCell}</dt><dd>${ruleText(c.text)}${discount}${mods}</dd>`;
    })
    .join("");

  const grantedEntries = effects.granted
    .map((g) => commandEntry(g.name, g.cost, g.text, `<span class="print-ref-mod">from ${escapeHtml(g.source)}</span>`))
    .join("");
  // No separate heading for granted commands: they sit in the one list with the
  // core ones, each already labelled with the rule that granted it.
  const grantedBlock = "";
  const globalBlock = effects.global.length
    ? `<p class="print-ref-note">${effects.global
        .map((n) => `${ruleText(n.text)} <em>(${escapeHtml(n.source)})</em>`)
        .join(" ")}</p>`
    : "";

  /**
   * Actions and Commands, each printed only if its own checkbox is ticked.
   *
   * They used to be one block gated by `rules`, which also gated the faction
   * rule box - so there was no way to print your faction's ability without four
   * pages of core reference behind it, or the reference without the faction box.
   * They are separate facts and they get separate switches, both on by default.
   *
   * The wrapper is told how many columns it actually has (see .print-ref-cols
   * in style.css). With both on it is the two-column spread it has always been;
   * with one on that column takes the full width rather than sitting in half a
   * page with the other half blank.
   */
  const refCols: string[] = [];
  if (opts.actions) {
    refCols.push(`
        <div class="print-ref-col">
          <h4 class="print-ref-h">Actions</h4>
          <dl class="print-ref-list">
            ${CORE_ACTIONS.map((a) => `<dt>${escapeHtml(a.name)}</dt><dd>${ruleText(a.text)}</dd>`).join("")}
          </dl>
        </div>`);
  }
  if (opts.commands) {
    refCols.push(`
        <div class="print-ref-col">
          <h4 class="print-ref-h">Commands</h4>
          ${globalBlock}
          <dl class="print-ref-list">${coreEntries}${grantedEntries}</dl>
          ${grantedBlock}
        </div>`);
  }
  const commandsSection = refCols.length
    ? `<div class="print-ref-cols" data-cols="${refCols.length}">${refCols.join("")}</div>`
    : "";

  // The project's single interpunct lives in this subtitle, and its single
  // em-dash lives in the attribution line below. Nowhere else, ever.
  const subtitle = `${escapeHtml(faction?.name ?? "Mixed forces")}${era ? `, ${era}` : ""}`;
  const guideAvailable = !!TRAINING_GUIDES[list.mode];

  return `
  ${topbar()}
  <main class="print-page">
    <div class="print-toolbar">
      <cds-button has-main-content kind="tertiary" size="lg" class="btn" href="${override ? `#/solo/${list.id}` : `#/list/${list.id}`}">Back to the ${override ? "outfit" : isShipyard ? "Shipyard" : "Fleet List"}${icon("chevronRight", 15, "flip-x").replace("<svg ", '<svg slot="icon" ')}</cds-button>
      <div class="print-opts">
        <span class="segment" role="group" aria-label="Layout">
          <button class="${opts.format === "roster" ? "selected" : ""}" data-action="print-format" data-format="roster">Roster</button>
          <button class="${opts.format === "cards" ? "selected" : ""}" data-action="print-format" data-format="cards">Cards</button>
          ${guideAvailable ? `<button class="${opts.format === "guide" ? "selected" : ""}" data-action="print-format" data-format="guide">Steps</button>` : ""}
        </span>
        <span class="segment" role="group" aria-label="Paper size">
          <button class="${opts.paper === "letter" ? "selected" : ""}" data-action="print-paper" data-paper="letter">Letter</button>
          <button class="${opts.paper === "a4" ? "selected" : ""}" data-action="print-paper" data-paper="a4">A4</button>
        </span>
        <cds-checkbox id="cb-print-trackers" class="print-toggle" title="A row of HP boxes per ship, to cross off as damage lands" data-action="print-trackers" ${opts.trackers ? "checked" : ""}>Damage trackers</cds-checkbox>
        <cds-checkbox id="cb-print-jumptrackers" class="print-toggle" title="${isShipyard ? "A Jumped in and an In reserve box per ship" : "A Jumped in box per ship"}" data-action="print-jumptrackers" ${opts.jumpTrackers ? "checked" : ""}>Jump trackers</cds-checkbox>
        <cds-checkbox id="cb-print-rules" class="print-toggle" title="Your faction's own rule, Initiative and CMD" data-action="print-rules" ${opts.rules ? "checked" : ""}>Faction rules</cds-checkbox>
        ${
          list.mode === "junkspace"
            ? ""
            : `<cds-checkbox id="cb-print-score" class="print-toggle" title="${isCreditsMode ? "Credits spent, earned and profit per round, the opponent and a notes line" : "Victory points per round, the opponent and a notes line"}" data-action="print-score" ${opts.score ? "checked" : ""}>${isCreditsMode ? "Credits tracker" : "Score table"}</cds-checkbox>`
        }
        ${
          defersHvp
            ? `<cds-checkbox id="cb-print-allhvp" class="print-toggle" title="Every HVP you could take, with the ones you have chosen marked. You choose after the missions are rolled, so the sheet is the menu" data-action="print-allhvp" ${opts.allHvp ? "checked" : ""}>All personnel</cds-checkbox>`
            : ""
        }
        <cds-checkbox id="cb-print-actions" class="print-toggle" title="The core Actions reference" data-action="print-actions" ${opts.actions ? "checked" : ""}>Actions</cds-checkbox>
        <cds-checkbox id="cb-print-commands" class="print-toggle" title="The Commands reference, including any your faction changes" data-action="print-commands" ${opts.commands ? "checked" : ""}>Commands</cds-checkbox>
      </div>
      <div class="print-go">
        <span class="print-pagecount" data-print-pagecount>&nbsp;</span>
        <cds-button has-main-content kind="primary" size="lg" class="btn" data-action="do-print">Print${icon("print", 17).replace("<svg ", '<svg slot="icon" ')}</cds-button>
      </div>
    </div>
    <div class="sheet-viewport">
    <article class="sheet ${list.mode === "junkspace" ? "is-solo" : ""}" data-print-sheet data-paper-label="${paper.label}" style="--page-w:${paper.w}px;--page-h:${paper.h}px">
      <header class="sheet-head">
        <div class="sheet-emblem">${listEmblem(list, 52)}</div>
        <div class="sheet-title-block">
          <h1 class="sheet-title">${escapeHtml(list.fleet.name || "Untitled fleet")}</h1>
          <p class="sheet-subtitle">${subtitle}</p>
        </div>
        <div class="sheet-totals">
          <p class="sheet-total-line">${money(total)}${list.mode === "hypergrowth" && list.unlimitedShipyards ? ", unlimited shipyard" : ` of ${money(list.fleet.creditsLimit)}`}</p>
          <p class="sheet-count">${list.fleet.units.length} ${list.fleet.units.length === 1 ? "unit" : "units"}</p>
        </div>
      </header>


      ${
        faction && opts.rules
          ? // showInitiative:true - the printed sheet has no "Roll 3D6" button
            // standing in for this number, so it has to print here or it is
            // nowhere on the page at all.
            `<section class="print-rule">${factionRuleBlock(faction, "compact", true)}</section>`
          : ""
      }


      ${
        opts.format === "guide" && guideAvailable
          ? `<h2 class="sheet-section">How to play</h2>${trainingPrintBlocks(list.mode)}`
          : `${(opts.format === "cards" ? cardBlocks : unitBlocks) || '<p class="print-note">No units.</p>'}`
      }

      ${
        // The Steps sheet is a how-to-play handout, not a fleet record: HVP
        // rules and a score table belong on the roster the player brings to the
        // table, not stapled to the back of the tutorial. An empty HVP section
        // is dropped outright rather than printing a header over "None selected".
        opts.format === "guide"
          ? ""
          : `
      ${
        // Your own personnel sit directly under your ships: they are part of the
        // fleet you brought. The Actions and Commands reference below is the
        // same for everyone, so it comes after the things specific to you.
        // ONLY THE ONES YOU PICKED - if you have picked any.
        //
        // Age of Unity used to print the faction's entire roster of personnel
        // plus all five generics, a dozen blocks and most of a page, whatever
        // you had chosen. That buried your three in nine you did not take, and
        // it did it differently from every other mode. If the app knows which
        // three are yours, those are the three that print.
        //
        // The menu is now asked for, by the two modes that defer the choice.
        // Hypergrowth (p.123 step 4) and Age of Unity (p.92 step 5) both pick
        // after the missions are rolled, and the builder marks the count
        // optional in both (HVP_COUNT is dropped), so a player can quite
        // legitimately reach the table having chosen nobody. "All personnel"
        // prints the menu on demand; with nobody chosen it prints anyway, since
        // otherwise the sheet loses the one page that has the rules on it.
        //
        // You choose three, so print three columns - one personnel each, side by
        // side. A CSS multi-column flow was used here before; it packs by height
        // rather than by item, so two blocks landed in the first row and the
        // third started a second row with a column and a half of blank paper
        // beside it.
        printAllHvp || (defersHvp && !hasHvpBlocks)
          ? `${
              hasHvpBlocks
                ? ""
                : `<p class="print-note print-hvp-note">None chosen yet &mdash; in ${escapeHtml(era ?? "this era")} you pick and assign once the missions are rolled. Every one available to you:</p>`
            }
               <div class="print-hvp-menu">${hvpMenu}</div>`
          : hasHvpBlocks
            ? `<div class="print-hvp-chosen">${hvpBlocks.own}${hvpBlocks.shared}</div>`
            : ""
      }

      ${commandsSection}

      ${(() => {
        // Junkspace has no score table at all. It was asked for twice: no VP
        // tracker in solo, and it came back as a "Credits earned" row, which is
        // the same five empty boxes wearing a different word. A solo game is
        // logged on the Campaign tab, with a date and notes, where the number
        // actually does something.
        if (list.mode === "junkspace" || !opts.score) return "";
        const maxRound = list.mode === "management-training" ? 3 : 4;
        const roundNames = ["Round One", "Round Two", "Round Three", "Round Four"].slice(0, maxRound);
        const cells = roundNames.map(() => "<td></td>").join("");
        /*
         * Credits are not victory points wearing a different word, and one row
         * saying "Credits earned" made them look like they were.
         *
         * In the credits modes you START at zero and go into debt: ships cost
         * credits when you requisition them in play, and you recover that by
         * earning from the objectives (Hypergrowth p.124, Management Training
         * p.65). So what a round produces is two figures and their difference,
         * and the difference is what the game asks about at the end - the
         * Hypergrowth results table (p.126) checks highest Credits AND whether
         * you finished in profit, which are separate questions and can disagree.
         *
         * Three rows, in the order you fill them in: what you spent, what came
         * back, what is left. Victory points have no equivalent - a VP is never
         * spent - so those modes keep the single row.
         */
        const scoreRows = isCreditsMode
          ? ["Credits spent", "Credits earned", "Round profit"]
          : ["Victory points"];
        return `
      <table class="print-score">
        <thead><tr><th></th>${roundNames.map((n) => `<th>${n}</th>`).join("")}<th>Final</th></tr></thead>
        <tbody>
          ${scoreRows.map((r) => `<tr><th>${r}</th>${cells}<td></td></tr>`).join("")}
          <tr><th>Opponent</th>${cells}<td></td></tr>
          <tr><th>Notes</th>${cells}<td></td></tr>
        </tbody>
      </table>`;
      })()}`
      }
    </article>
    </div>
  </main>`;
}

// ---------------------------------------------------------------------------
// Foundry (custom factions)
// ---------------------------------------------------------------------------

/*
 * The worked-example custom factions (example-factions.ts) are content this
 * page RENDERS but never asks about.
 *
 * Nothing in the app prompts for them. The fifth-visit coachmark that once
 * offered them went in December 2026 with the rest of the coachmarks (usage
 * hints are not written into this interface), and this page used to ask with
 * its own callout before that.
 *
 * The only way in, and the way out, is Options > Display > Show sample custom
 * factions, which is off by default. A switch in the settings is where you look
 * for a thing you turned off; a button sitting on this page forever is a
 * question that never stops being asked.
 */

function foundryListView(state: AppState): string {
  const rows = state.customFactions
    .map(
      (f) => `
      <tr>
        <td class="cell-name"><a href="#/foundry/${f.id}">${escapeHtml(f.name)}</a></td>
        <!-- data-label carries the column name into the mobile card layout, where
             the real <thead> is off-screen and "9" / "7" alone mean nothing. -->
        <td data-label="Era">${f.era}</td>
        <td class="cell-num" data-label="Ships">${f.ships.length}</td>
        <td class="cell-num" data-label="Personnel">${f.hvp.length}</td>
        <td class="cell-actions">
          <cds-button has-main-content kind="tertiary" size="lg" class="btn" data-action="clone-faction" data-source="${f.id}" title="Duplicate this faction">Duplicate${icon("ix-duplicate", 16).replace("<svg ", '<svg slot="icon" ')}</cds-button>
          <cds-button has-main-content kind="tertiary" size="lg" class="btn" data-action="copy-faction" data-id="${f.id}" title="Copy as JSON to share">Copy${icon("scroll", 16).replace("<svg ", '<svg slot="icon" ')}</cds-button>
          <cds-button has-main-content kind="tertiary" size="lg" class="btn" data-action="export-faction" data-id="${f.id}" title="Download as a file">Download${icon("download", 16).replace("<svg ", '<svg slot="icon" ')}</cds-button>
          <cds-button has-main-content kind="danger-tertiary" size="lg" class="btn" data-action="delete-faction" data-id="${f.id}" title="Delete">Delete${icon("ix-trash", 16).replace("<svg ", '<svg slot="icon" ')}</cds-button>
        </td>
      </tr>`,
    )
    .join("");

  // Starting from an existing faction sits right alongside a blank slate, on
  // equal footing in the same picker, so cloning-then-renaming is at least as
  // easy as starting from nothing.
  const startPlaques = allFactions(state.customFactions)
    .map(
      (f) => `
      <button class="faction-plaque" data-action="clone-faction" data-source="${f.id}">
        <span class="faction-plaque-name">${escapeHtml(f.name)}</span>
        <span class="faction-plaque-rule">${escapeHtml(f.rule.name)}</span>
      </button>`,
    )
    .join("");

  return `
  ${topbar()}
  <main class="foundry-main">
    <h1 class="page-title">Custom Rules</h1>
    <p class="panel-note">It may be easiest to just take an existing faction and rename certain elements; for example, taking the Unity and renaming them to "The Empire."</p>
    <div class="foundry-actions">
      <details class="cf-new-picker">
        <summary class="cta-btn">${icon("plus", 18)} Forge a faction</summary>
        <div class="cf-new-panel">
          <button class="faction-plaque faction-plaque-blank" data-action="new-faction">
            <span class="faction-plaque-name">${icon("plus", 15)} Start from a blank sheet</span>
            <span class="faction-plaque-rule">No ships, no rule, no personnel yet</span>
          </button>
          <p class="cf-new-heading">Or start from a template you can rename and change</p>
          <div class="faction-plaques">
            <button class="faction-plaque" data-action="new-faction-template" data-template="solo">
              <span class="faction-plaque-name">${icon("book", 15)} Solo Fleet</span>
              <span class="faction-plaque-rule">A starter outfit of your own to build out</span>
            </button>
          </div>
          <p class="cf-new-heading">Or clone an existing faction</p>
          <div class="faction-plaques">${startPlaques}</div>
        </div>
      </details>
      <span class="file-btn"><cds-button has-main-content kind="tertiary" size="lg" class="btn" tab-index="-1" aria-hidden="true">Import from a file${icon("upload", 16).replace("<svg ", '<svg slot="icon" ')}</cds-button>
        <input class="file-cover" type="file" accept="application/json" data-action="import-faction" aria-label="Import a faction from a file" />
      </span>
      <cds-button has-main-content kind="tertiary" size="lg" class="btn" data-action="paste-faction">Paste from clipboard${icon("duplicate", 16).replace("<svg ", '<svg slot="icon" ')}</cds-button>
    </div>
    ${
      state.customFactions.length === 0
        ? '<p class="muted">No custom factions yet.</p>'
        : `<div class="table-scroll"><table class="dock-table cf-table">
            <thead><tr><th>Faction</th><th>Era</th><th>Ships</th><th>Personnel</th><th></th></tr></thead>
            <tbody>${rows}</tbody>
          </table></div>`
    }
  </main>
  ${toast(state)}
  ${footer()}`;
}

/*
 * One weapon slot of a custom ship class.
 *
 * A ship carries ONE primary and ONE auxiliary weapon system (Jet, 1 October
 * 2026; checked against the book's data: all 108 official classes have at most
 * one of each). The editor used to offer "Add a primary weapon" again under a
 * filled slot. Now the add button exists only while the slot is empty. A saved
 * faction that already has two in a slot still shows both, so nothing a player
 * entered is hidden or dropped; it just cannot grow.
 *
 * Fields carry Carbon labels above them (forms pattern: top-aligned, sentence
 * case) instead of tiny tracked caps beside them, and the row is a fixed grid:
 * the name across the top, then dice, die, minimum and maximum range and the
 * remove button on one line, so every row lines up with the next.
 */
/** Ship art: an upload ("img:" ref) or a library sigil stored as "lib:<id>". */
function shipArtSrc(v: string | undefined): string | undefined {
  if (!v) return undefined;
  return v.startsWith("lib:") ? libraryUrl(v.slice(4)) : imageSrc(v);
}

function weaponEditor(shipIndex: number, slot: "primary" | "auxiliary", weapons: ShipClass["primary"]): string {
  const cell = (wi: number, field: string, extra: string): string =>
    `data-action="cf-weapon" data-ship="${shipIndex}" data-slot="${slot}" data-index="${wi}" data-field="${field}" ${extra}`;
  const rows = weapons
    .map(
      (w, wi) => `
      <div class="weapon-edit-row">
        <label class="we-f we-f-name"><span class="we-l">Name</span>
          <input class="we-name" type="text" value="${escapeHtml(w.name)}" ${cell(wi, "name", "")} /></label>
        <label class="we-f"><span class="we-l">Dice</span>
          <input class="we-num" type="number" min="1" value="${w.count}" ${cell(wi, "count", "")} /></label>
        <label class="we-f"><span class="we-l">Die</span>
          <cds-select class="we-die" hide-label label-text="Die" size="lg" value="${w.die}" data-key="we-die-${shipIndex}-${slot}-${wi}" ${cell(wi, "die", "")}>
            ${["D6", "D8", "D10", "D12"].map((d) => `<cds-select-item value="${d}">${d}</cds-select-item>`).join("")}
          </cds-select></label>
        <label class="we-f"><span class="we-l">Min range</span>
          <input class="we-num" type="number" min="0" value="${w.rangeMin}" ${cell(wi, "rangeMin", "")} /></label>
        <label class="we-f"><span class="we-l">Max range</span>
          <input class="we-num" type="number" min="0" value="${w.rangeMax}" ${cell(wi, "rangeMax", "")} /></label>
        <button class="ghost-btn we-remove" data-action="cf-weapon-remove" data-ship="${shipIndex}" data-slot="${slot}" data-index="${wi}" title="Remove weapon" aria-label="Remove weapon">${icon("close", 16)}</button>
      </div>`,
    )
    .join("");
  const add = weapons.length
    ? ""
    : `<cds-button has-main-content kind="tertiary" size="lg" class="btn" data-action="cf-weapon-add" data-ship="${shipIndex}" data-slot="${slot}">Add ${slot === "auxiliary" ? "an" : "a"} ${slot} weapon${icon("plus", 14).replace("<svg ", '<svg slot="icon" ')}</cds-button>`;
  return `${rows}${add}`;
}

/** One ship class's editor: the form the Custom Rules list used to show inline. */
function shipEditForm(s: ShipClass, si: number): string {
  return `
    <article class="cf-ship">
      ${/* Laid out like a ship in the fleet builder (Jet, 1 October 2026: "where
            are the icons? shouldn't the layout mimic the one when you're
            building a fleet"): name and cost on the first line, then the four
            stats down the left with their own icons and the two weapon slots on
            the right with their firing-arc glyphs - stats left, guns right, at
            every width, the same rule the builder follows. The art tile opens
            the emblem picker (library, upload, crop) instead of a bare file
            input. */ ""}
      <div class="cf-ship-head">
        <button class="cf-art ${s.image ? "has-img" : ""}" data-action="open-emblem-modal" data-target="ship" data-ship="${si}" aria-label="${s.image ? "Change" : "Choose"} art for ${escapeHtml(s.name)}" title="${s.image ? "Change" : "Choose"} art">
          ${s.image ? `<img src="${shipArtSrc(s.image)}" alt="" />` : `${icon("image", 20)}<span>Art</span>`}
        </button>
        <label class="cf-f cf-ship-name"><span class="cf-l">Ship class name</span>
          <input type="text" value="${escapeHtml(s.name)}" data-action="cf-ship" data-ship="${si}" data-field="name" /></label>
      </div>
      <div class="cf-ship-body">
        <div class="cf-ship-stats">
          <label class="cf-f cf-stat cf-ship-cost"><span class="cf-l">¢ Cost</span>
            <input type="number" min="1" value="${s.cost}" data-action="cf-ship" data-ship="${si}" data-field="cost" /></label>
          <label class="cf-f cf-stat"><span class="cf-l">${icon("stat-mass", 16, "stat-ico stat-ico-mass")}Mass</span>
            <cds-select hide-label label-text="Mass" size="lg" value="${s.mass}" data-key="cf-mass-${si}" data-action="cf-ship" data-ship="${si}" data-field="mass">
              ${[0, 1, 2, 3].map((m) => `<cds-select-item value="${m}">${m}</cds-select-item>`).join("")}
            </cds-select></label>
          <label class="cf-f cf-stat"><span class="cf-l">${icon("stat-thrust", 16, "stat-ico stat-ico-thrust")}Thrust</span>
            <input type="number" min="0" value="${s.thrust}" data-action="cf-ship" data-ship="${si}" data-field="thrust" /></label>
          <label class="cf-f cf-stat"><span class="cf-l">${icon("stat-silhouette", 16, "stat-ico stat-ico-silhouette")}Sil</span>
            <input type="number" min="1" max="12" value="${s.silhouette}" data-action="cf-ship" data-ship="${si}" data-field="silhouette" /></label>
          <label class="cf-f cf-stat"><span class="cf-l">${icon("stat-shields", 16, "stat-ico stat-ico-shields")}Shields</span>
            <input type="number" min="0" value="${s.shields}" data-action="cf-ship" data-ship="${si}" data-field="shields" /></label>
        </div>
        <div class="cf-slots">
          <div class="cf-slot">
            <h5>${icon("arc-primary", 16)}Primary weapon <cds-checkbox id="cb-primary-util-${si}" class="check-inline" ${s.primaryUtility ? "checked" : ""} data-action="cf-ship" data-ship="${si}" data-field="primaryUtility">Utility Bays instead</cds-checkbox></h5>
            ${s.primaryUtility ? "" : weaponEditor(si, "primary", s.primary)}
          </div>
          <div class="cf-slot">
            <h5>${icon("arc-aux", 16)}Auxiliary weapon <cds-checkbox id="cb-auxiliary-util-${si}" class="check-inline" ${s.auxiliaryUtility ? "checked" : ""} data-action="cf-ship" data-ship="${si}" data-field="auxiliaryUtility">Utility Bays instead</cds-checkbox></h5>
            ${s.auxiliaryUtility ? "" : weaponEditor(si, "auxiliary", s.auxiliary)}
          </div>
        </div>
      </div>
    </article>`;
}

function shipEditModal(state: AppState): string {
  const m = state.ui.modal;
  if (!m || m.kind !== "ship-edit") return "";
  const fid = state.route.view === "foundry" ? state.route.factionId : undefined;
  const f = fid ? state.customFactions.find((x) => x.id === fid) : undefined;
  const s = f?.ships[m.ship];
  if (!s) return "";
  // Carbon transactional modal: secondary left, primary right, each half the
  // footer. Delete is the danger option among two, so danger-ghost, and it
  // asks first (cf-ship-remove goes through the confirm dialog).
  return `
  <cds-modal open size="md" class="se-modal" data-key="se-modal">
    <cds-modal-header>
      <cds-modal-close-button></cds-modal-close-button>
      <cds-modal-heading>Edit ship class</cds-modal-heading>
    </cds-modal-header>
    <cds-modal-body data-modal-primary-focus tabindex="-1">${shipEditForm(s, m.ship)}</cds-modal-body>
    <cds-modal-footer>
      <cds-modal-footer-button kind="danger-ghost" data-action="cf-ship-remove" data-ship="${m.ship}">Delete ship class</cds-modal-footer-button>
      <cds-modal-footer-button kind="primary" data-action="close-modal">Done</cds-modal-footer-button>
    </cds-modal-footer>
  </cds-modal>`;
}

function foundryEditView(state: AppState, factionId: string): string {
  const f = state.customFactions.find((x) => x.id === factionId);
  if (!f)
    return `${topbar()}<main class="empty-state"><p>That faction was not found.</p><p><a href="#/foundry">Back to Custom Rules</a></p></main>`;

  /*
   * The list is read-only cards laid out like a ship in the fleet builder
   * (name and cost, stats left, guns right), and a card opens its editor in a
   * dialog (Jet, 1 October 2026). Every ship used to be a full form, all open
   * at once: about 1300px per ship on a phone before the compact pass and
   * ~600px after, so nine ships were still several thousand pixels of fields.
   * Nine cards fit on about two phone screens.
   */
  const shipBlocks = f.ships
    .map(
      (s, si) => `
    <article class="cf-ship-card sy-ship" role="button" tabindex="0" data-action="cf-ship-open" data-ship="${si}" aria-label="Edit ${escapeHtml(s.name)}">
      <div class="sy-ship-head">
        ${s.image ? `<img class="cf-card-art" src="${shipArtSrc(s.image)}" alt="" />` : ""}
        <h4 class="sy-ship-name">${escapeHtml(s.name)}</h4>
        <span class="sy-ship-cost">${credits(s.cost)}</span>
      </div>
      <div class="sy-ship-data">${statGuns(s)}</div>
    </article>`,
    )
    .join("");

  const hvpBlocks = f.hvp
    .map(
      (h, hi) => `
    <article class="cf-hvp">
      <span class="cf-hvp-num" aria-hidden="true">${hi + 1}</span>
      <input type="text" value="${escapeHtml(h.name)}" placeholder="Name or title" data-action="cf-hvp" data-index="${hi}" data-field="name" />
      <textarea rows="2" placeholder="Their special rule, written in full" data-action="cf-hvp" data-index="${hi}" data-field="rule">${escapeHtml(h.rule)}</textarea>
      <button class="ghost-btn danger" data-action="cf-hvp-remove" data-index="${hi}">${icon("close", 14)}</button>
    </article>`,
    )
    .join("");

  return `
  ${topbar()}
  <main class="foundry-main">
    <p class="breadcrumb"><a href="#/foundry">Custom Rules</a> / ${escapeHtml(f.name)}</p>
    <div class="cf-title-row">
      <!--
        No <h1> of the faction's name here. The breadcrumb above ends in it and
        the "Faction name" field below holds the same string a third time, live
        and editable. One of the three had to go, and the heading was the one
        that did nothing the other two do not.
      -->
      ${
        f.ships.length
          ? `<cds-button has-main-content kind="tertiary" size="lg" class="btn" data-action="open-new-fleet-with-faction" data-faction="${f.id}">Build a fleet with this faction${icon("flag", 14).replace("<svg ", '<svg slot="icon" ')}</cds-button>`
          : ""
      }
    </div>

    <section class="cf-section">
      <h2 class="panel-title">Identity</h2>
      <div class="cf-grid">
        <label class="field-block wide">Faction name
          <input type="text" value="${escapeHtml(f.name)}" data-action="cf-field" data-field="name" /></label>
        <!-- Two columns wide: at one 190px column the button's own label wrapped
             to "Choose / emblem" beside a 44px preview. -->
        <div class="field-block cf-emblem-field">Emblem
          <button class="emblem-choose-btn" data-action="open-emblem-modal" data-target="faction">
            <span class="emblem-choose-preview">${emblemView({ emblem: "delta", ...f }, 40)}</span>
            <span class="emblem-choose-label">${icon("image", 15)} Choose emblem</span>
          </button>
        </div>
        <label class="field-block">Era
          <cds-select hide-label label-text="Era" size="lg" value="${escapeHtml(f.era)}" data-key="cf-era" data-action="cf-field" data-field="era">
            ${ERA_ORDER.map((e) => `<cds-select-item value="${escapeHtml(e)}">${e}</cds-select-item>`).join("")}
          </cds-select></label>
        <label class="field-block">Initiative, for example 3D6
          <input type="text" value="${escapeHtml(f.initiative)}" data-action="cf-field" data-field="initiative" /></label>
        <label class="field-block">Command tokens each round
          <input type="text" value="${escapeHtml(f.cmdTokens)}" data-action="cf-field" data-field="cmdTokens" /></label>
        <label class="field-block wide">Faction rule name
          <input type="text" value="${escapeHtml(f.rule.name)}" data-action="cf-field" data-field="ruleName" /></label>
        <label class="field-block wide">Faction rule, written in full
          <textarea rows="3" data-action="cf-field" data-field="ruleText">${escapeHtml(f.rule.text)}</textarea></label>
        <div class="field-block wide">Backstory / notes
          ${markdownEditor(f.backstory ?? "", "cf-field", "backstory")}</div>
      </div>
    </section>

    <section class="cf-section">
      <h2 class="panel-title">Ship classes</h2>
      <div class="cf-ship-cards">${shipBlocks}</div>
      <cds-button has-main-content kind="primary" size="lg" class="btn" data-action="cf-ship-add">Add a ship class${icon("plus", 16).replace("<svg ", '<svg slot="icon" ')}</cds-button>
    </section>

    <section class="cf-section">
      <h2 class="panel-title">High-Value Personnel</h2>
      ${hvpBlocks || '<p class="muted">None yet.</p>'}
      <cds-button has-main-content kind="primary" size="lg" class="btn" data-action="cf-hvp-add">Add a person${icon("plus", 16).replace("<svg ", '<svg slot="icon" ')}</cds-button>
    </section>
  </main>
  ${toast(state)}
  ${footer()}`;
}

// ---------------------------------------------------------------------------
// Play mode: a table companion for the fleet game
// ---------------------------------------------------------------------------

// Each phase as a real checklist rather than a paragraph to read and
// interpret yourself - the player ticks steps off as they do them at the
// table. Steps are self-reported, with one exception: a step marked `clears`
// changes the state it describes, because the app holds that state itself.
/** A checklist step: the line to tick, plus an optional italic aside. */
interface PhaseStep {
  text: string;
  note?: string;
  /**
   * This step also carries out its own instruction when ticked. Set only where
   * the app holds the very thing the step tells you to change and the link is
   * 1:1 - see the "acted" note in the End Phase below.
   */
  clears?: "acted";
}
/** A reference bullet (no checkbox), with optional nested sub-bullets. */
interface PhaseRef {
  text: string;
  sub?: string[];
}
interface PhaseGuide {
  name: string;
  /** Tickable checklist steps. */
  steps?: PhaseStep[];
  /** A no-checkbox reference block: a lead line and bullets you read, not tick. */
  intro?: string;
  reference?: PhaseRef[];
  /** True on the End Phase, where the mode's scoring reminders belong. */
  scoring?: boolean;
}

// The Initiative step is self-reported like every other one. An earlier version
// of this comment said it auto-ticked "when the player uses the Roll button
// below" - there has never been a Roll button on this screen, and the same
// belief is why the compact faction block drops the Initiative value here (see
// factionRuleBlock). Nothing on this screen rolls dice: it is a physical
// miniatures game and the app cannot see the table.

// Command Phase, verbatim (A and B). The +1-CMD-for-losers line is not in the
// player's transcription, so it is not invented back in here.
const COMMAND_PHASE: PhaseGuide = {
  name: "Command Phase",
  steps: [
    {
      text: "You gain a number of CMD tokens determined by your faction (if you are using the Training Fleet, you gain 7 CMD tokens).",
      note: "Unspent CMD tokens are discarded at the end of the round.",
    },
    {
      text: "All players make an Initiative Check. Roll a number of D6 equal to your faction's Initiative value. Each roll of a 2 or 3 counts as one success; each roll of a 1 counts as two successes. The player that rolls the most successes wins the Initiative Check and chooses which player has the Initiative for this round.",
    },
  ],
};

// Jump Phase for the Shipyard modes: reference text, not a checklist, because
// requisitioning happens repeatedly on your turns, not once. Verbatim.
const JUMP_PHASE_SHIPYARD: PhaseGuide = {
  name: "Jump Phase",
  intro:
    "In the Jump Phase, players take turns, clockwise from the player with Initiative. On your turn, you do one of the following:",
  reference: [
    {
      text: 'Open a Jump Point: Take a jump point from the supply and place it into play, anywhere you like at least 9" outside of any planetoids. (Some missions have other restrictions.) You have access to 3 jump points +1 if there are 3 sectors.',
    },
    {
      text: "Requisition (1 CMD): When it is your turn to Jump In a unit, spend 1 CMD token to form a new unit using ships in your Shipyard, paying their cost in credits. Move the appropriate miniatures into your Reserves area and then jump them into play. Once you have requisitioned a particular ship, strike it off your Shipyard Roster – you cannot requisition it again.",
      sub: [
        "When you requisition a unit, you can additionally requisition Squadron units, without spending additional CMD tokens, if they can all be carried by the first unit.",
      ],
    },
    {
      text: "Jump In a Unit - If you have any units in your Reserves (IE If units Jumped Out) you may have the Jump In without paying a command token or their cost in credits.",
    },
  ],
};

// Jump Phase for the Fleet-List modes: a short checklist (no requisition).
const JUMP_PHASE_DEFAULT: PhaseGuide = {
  name: "Jump Phase",
  steps: [
    { text: "Starting with whoever has Initiative, take turns clockwise." },
    { text: "On your turn: open a Jump Point, Jump In a unit from Reserve, or pass." },
    { text: "Once everyone has passed in a row, the phase ends." },
  ],
};

const TACTICAL_PHASE: PhaseGuide = {
  name: "Tactical Phase",
  steps: [
    { text: "Starting with whoever has Initiative, take turns clockwise." },
    { text: 'Drag to Select a battlegroup: a lead unit, plus any unactivated friendly units within 6" of it (Combined Mass 10 or less).' },
    { text: "Activate every unit in that battlegroup, then pass to the next player." },
    { text: "The phase ends once every unit in play has activated." },
  ],
};

const END_PHASE: PhaseGuide = {
  name: "End Phase",
  scoring: true,
  steps: [
    { text: "Check your mission(s) for anything you scored this round." },
    // The one step that does what it says: the fleet panel tracks Activated
    // tokens now, so ticking this clears them rather than leaving the app
    // showing a fleet still activated while the box beside it says otherwise.
    { text: "Clear every Activated token.", clears: "acted" },
    { text: "Resolve any other End Phase effects your mission or faction calls for." },
    { text: "Discard any unused CMD tokens." },
    { text: "Start the next round." },
  ],
};

function phasesFor(mode: GameMode): PhaseGuide[] {
  const shipyard = MODE_BUILDER_SHAPE[mode] === "shipyard";
  return [COMMAND_PHASE, shipyard ? JUMP_PHASE_SHIPYARD : JUMP_PHASE_DEFAULT, TACTICAL_PHASE, END_PHASE];
}

/** End Phase scoring reminders by mode, from the relevant rules pages. */
const SCORING_NOTES: Partial<Record<GameMode, string[]>> = {
  "combat-simulator": [
    "Each End Phase: 2VP per enemy flank Jump Point you are blockading; 5VP for the enemy's central Jump Point; 3VP for the central objective.",
    "Game end (end of Round 4): 2VP per enemy HVP token you are carrying.",
  ],
  armageddon: [
    "Each End Phase (core mission): 2VP per enemy flank Jump Point you are blockading; 5VP for the enemy's central Jump Point; 3VP for the central objective.",
    "Game end (end of Round 4): 2VP per enemy HVP token you are carrying. Check your chosen mission for exact scoring.",
  ],
  "management-training": [
    "Each End Phase: ¢20bn per Sector you control (most ships there; ties by Combined Mass) and ¢20bn per ComSat you are Blockading.",
    "The game ends after Round 3; most credits wins.",
  ],
  hypergrowth: [
    "Each End Phase: collect the Revenue your two rolled missions award for their objectives.",
    "Game end (end of Round 4): highest Credits wins; ties go to the player carrying the most HVP tokens.",
  ],
  "age-of-unity": [
    "Each End Phase: score the VP listed on the two rolled missions (Attacker and Defender briefings differ).",
    "Game end (end of Round 4): most VP wins; check each mission's end-of-game scoring.",
  ],
};

/**
 * What still has to be added to the scores before the result means anything.
 *
 * The app cannot see the table, and every mode's end-of-game scoring turns on
 * something only the players can count - enemy HVP tokens in your hold, a
 * mission's own end-of-game clause. So the result block prompts for that first
 * and leaves the counters live while it does, rather than declaring a winner
 * from a number it knows is incomplete.
 */
const GAME_END_SCORING: Partial<Record<GameMode, string>> = {
  "combat-simulator": "Add 2VP per enemy HVP token you are carrying before reading the result.",
  armageddon:
    "Add 2VP per enemy HVP token you are carrying, plus anything your chosen mission scores at game end.",
  "age-of-unity": "Add whatever your two missions score at the end of the game, for both sides.",
  hypergrowth: "Settle any Revenue still owed from your two missions.",
  "management-training": "Count the Credits you finished on, including this round's Sectors and ComSats.",
};

/** How a tie is broken, where the rulebook says. Empty where it does not. */
const GAME_END_TIE: Partial<Record<GameMode, string>> = {
  hypergrowth: "Level on Credits goes to whoever is carrying the most HVP tokens.",
  armageddon: "Level on VP: check your mission for its own tiebreak.",
  "age-of-unity": "Level on VP: check your missions for their own tiebreak.",
};

/**
 * The result, once the last round's End Phase has been closed out.
 *
 * Play Mode used to hold both scores for four rounds and then say nothing:
 * pressing Next phase on the final End Phase rolled quietly back to that same
 * round's Command Phase, for ever. Every number needed to finish the game was
 * on the screen and none of them were ever added up.
 */
function playResult(list: SavedList, play: PlayState, maxRound: number): string {
  const isCredits = list.mode === "hypergrowth" || list.mode === "management-training";
  const fmt = (n: number) => (isCredits ? credits(n) : String(n));
  const noun = isCredits ? "Credits" : "VP";
  const diff = play.vp - play.oppVp;
  // `sub` is markup, not text: in the credit modes fmt() is credits(), which
  // returns the rendered ¢ glyph. Escaping it prints the raw <svg> source on the
  // screen, which is the same trap the Requisition button fell into.
  const verdict =
    diff > 0
      ? { cls: "is-win", head: "You win", sub: `${fmt(play.vp)} to ${fmt(play.oppVp)}, ahead by ${fmt(Math.abs(diff))}.` }
      : diff < 0
        ? { cls: "is-loss", head: "Your opponent wins", sub: `${fmt(play.oppVp)} to ${fmt(play.vp)}, ahead by ${fmt(Math.abs(diff))}.` }
        : { cls: "is-draw", head: `Level on ${noun}`, sub: `${fmt(play.vp)} each.` };
  const tie = diff === 0 ? GAME_END_TIE[list.mode] : undefined;
  const scoring = GAME_END_SCORING[list.mode];
  return `
    <section class="play-result ${verdict.cls}">
      <p class="play-result-round">Round ${maxRound} complete &mdash; game over</p>
      <h3 class="play-result-head">${escapeHtml(verdict.head)}</h3>
      <p class="play-result-sub">${verdict.sub}</p>
      ${scoring ? `<p class="play-result-note">${ruleText(scoring)} The counters below are still live.</p>` : ""}
      ${tie ? `<p class="play-result-note">${ruleText(tie)}</p>` : ""}
    </section>`;
}

/**
 * The fleet in Play Mode: every unit with its stats and weapons, and the two
 * things about it that change during a round.
 *
 * The panel exists at all because "I cannot see my fleet" was the loudest
 * complaint about Play Mode - it tracked the round while hiding the ships the
 * round is about. It has no hull tracker: those boxes were never wired to
 * anything, so they were a grid of dead squares costing more height than every
 * stat on the card put together. Damage belongs on the printed sheet, where you
 * can mark it.
 *
 * WHERE a unit is. Units start in Reserve and are jumped in through a Jump
 * Point during the Jump Phase; the Jump Out action puts one straight back. Two
 * places, one toggle, and a tally so the shape of the fleet is a glance.
 *
 * WHETHER it has ACTIVATED. The Tactical Phase asks one question over and over
 * - "the phase ends once every unit in play has activated" - and it was the one
 * question this screen made you answer by looking at the table and counting
 * tokens. Now the tally answers it, the End Phase step that clears the tokens
 * actually clears them, and a unit reads as activated from its own row.
 *
 * Hypergrowth is deliberately not routed here - see playShipyardTracker, where
 * ships move Shipyard -> Reserves -> play and cost credits on the way out, and
 * where there are no units to activate until you requisition one.
 */
function playFleetPanel(list: SavedList, faction: Faction | undefined, customs: Faction[]): string {
  const names = unitDisplayNames(list.fleet.units, faction, customs);
  const pos = list.play?.pos ?? {};
  const acted = list.play?.acted ?? {};
  const units = unitsByMass(list.fleet.units, faction, customs);
  const posOf = (id: string): UnitPosition => pos[id] ?? "reserve";

  const tally = { reserve: 0, play: 0 };
  // Activation is counted over units IN PLAY only, because that is exactly what
  // the rule asks: "The phase ends once every unit in play has activated."
  // A unit sitting in Reserve is not waiting for its turn, and counting it
  // would mean the Tactical Phase could never read as finished.
  let actedInPlay = 0;
  for (const u of units) {
    tally[posOf(u.id)] += 1;
    if (posOf(u.id) === "play" && acted[u.id]) actedInPlay += 1;
  }

  const PLACES: { key: UnitPosition; label: string }[] = [
    { key: "reserve", label: "Reserve" },
    { key: "play", label: "Jumped in" },
  ];

  const rows = units
    .map((u) => {
      const r = resolveShip(u.shipClassId, faction, customs);
      if (!r) return "";
      const ship = r.ship;
      const title = u.name || names.get(u.id) || ship.name;
      const here = posOf(u.id);
      const isActed = !!acted[u.id];
      const carried = list.fleet.hvp
        .filter((h) => h.assignedUnitId === u.id)
        .map((h) => hvpDisplayName(h, faction));
      const places = PLACES.map(
        (pl) => `<button class="pf-pos-opt ${here === pl.key ? "on" : ""}" data-action="play-pos" data-unit="${u.id}" data-to="${pl.key}" aria-pressed="${here === pl.key}">${pl.label}</button>`,
      ).join("");
      // The Activated token stays pressable on a unit in Reserve rather than
      // being disabled there: Jump Out is an ACTION, so the ordinary way a unit
      // ends up in Reserve mid-round is by activating and jumping out, and a
      // control that greys out the instant you record the move would be
      // unreachable at exactly the moment you need it.
      const actBtn = `<button class="pf-acted ${isActed ? "on" : ""}" data-action="play-acted" data-unit="${u.id}" aria-pressed="${isActed}" title="${isActed ? "Remove this unit's Activated token" : "Give this unit an Activated token"}">${isActed ? icon("check", 13) : ""}Activated</button>`;
      return `
      <article class="pf-unit is-${here}${isActed ? " is-acted" : ""}">
        <header class="pf-head">
          <span class="pf-name">${escapeHtml(title)}${u.count > 1 ? ` <span class="pf-x">&times;${u.count}</span>` : ""}</span>
        </header>
        <div class="pf-controls">
          <div class="pf-pos" role="group" aria-label="Where ${escapeHtml(title)} is">${places}</div>
          ${actBtn}
        </div>
        <div class="pf-data">${statGuns(ship)}</div>
        ${carried.length ? `<p class="pf-carry">Carrying: ${escapeHtml(carried.join("; "))}</p>` : ""}
      </article>`;
    })
    .join("");
  if (!rows) return "";
  // Two facts, in the order the round asks for them: where the fleet is (Jump
  // Phase) and how much of it has gone (Tactical Phase). The activation line
  // only appears once something is on the table, since "0 of 0 activated"
  // before the first Jump In is a sum about nothing.
  const actLine =
    tally.play > 0
      ? `<span class="pf-tally-sep" aria-hidden="true"></span>
         <span class="pf-tally-n ${actedInPlay === tally.play ? "is-done" : "is-acted"}">${actedInPlay}</span> of ${tally.play} activated`
      : "";
  return `<section class="play-fleet">
    <div class="pf-panel-head">
      <h3 class="roster-section">Your fleet</h3>
      <p class="pf-tally">
        <span class="pf-tally-n is-play">${tally.play}</span> jumped in
        <span class="pf-tally-sep" aria-hidden="true"></span>
        <span class="pf-tally-n is-reserve">${tally.reserve}</span> in reserve
        ${actLine}
      </p>
      ${/* No "Clear tokens" button. It appeared above the fleet the moment the
            first Activated token went down and pushed every unit 40px down
            under the thumb that had just tapped. It was also redundant: Next
            phase into a new round clears every token, so does the End phase
            checklist line, and each token toggles off on its own unit. */ ""}
    </div>
    <div class="pf-list">${rows}</div>
  </section>`;
}

// Hypergrowth's Play Mode fleet panel: not a damage tracker (nothing is printed
// here) but a live Shipyard. Every class you own is always visible, with its
// stats and weapons, and three moves per class: Requisition (one out of the
// Shipyard, paid for in Credits and struck off for good), Jump out (a unit in
// play retreats to Reserves), and Jump in (a unit in Reserves returns to play).
// yard = total in the Shipyard still, play = in play, reserve = jumped out.
//
// Requisition costs 1 CMD token as well as the Credits, and the button charges
// only the Credits. That is not an oversight: the CMD pile above is the one
// place tokens are spent, so a button reaching in to take one would mean tokens
// leaving the pile from two places - and it would be wrong as often as right,
// because Squadron units carried by the first one are requisitioned with it for
// no extra token. Credits are arithmetic the app can do exactly; the token is a
// judgement the player makes, and the button's tooltip says so.
function playShipyardTracker(list: SavedList, faction: Faction | undefined, customs: Faction[]): string {
  // No Limit: any ship in the faction can be requisitioned, in any quantity, so
  // the tracker lists the whole faction with no Shipyard cap. Otherwise it lists
  // the classes actually stocked in the Shipyard, capped at what you hold.
  const unlimited = list.unlimitedShipyards === true;
  // Management Training reinforces: a destroyed ship goes back to the Shipyard
  // to be requisitioned (and paid for) again. Hypergrowth strikes it off.
  const reinforce = list.mode === "management-training";
  const byClass = new Map<string, number>();
  const order: string[] = [];
  // Lightest Mass first either way, matching every other view.
  if (unlimited && faction) {
    for (const s of [...faction.ships].sort((a, b) => a.mass - b.mass || a.cost - b.cost)) {
      order.push(s.id);
      byClass.set(s.id, Infinity);
    }
  } else {
    for (const u of unitsByMass(list.fleet.units, faction, customs)) {
      if (!byClass.has(u.shipClassId)) order.push(u.shipClassId);
      byClass.set(u.shipClassId, (byClass.get(u.shipClassId) ?? 0) + u.count);
    }
  }
  const req = list.play?.req ?? {};

  // Ledger: the full activity log - every Requisition / Jump out / Jump in,
  // newest first, with the Credit cost of each requisition and a running total
  // spent. It sits to the RIGHT of the heading and opens on a tap.
  const logEntries = list.play?.log ?? [];
  const totalSpent = logEntries.filter((e) => e.kind === "deploy").reduce((n, e) => n + e.cost, 0);
  // "Requisitioned", not "Deployed". The `deploy` key is what the saved state
  // has always called it and renaming it would break every game in progress,
  // but the word on screen is the rulebook's: Requisition is a named command
  // with a printed cost, and it was being called by a different name eight
  // pixels from the command card that names it properly.
  const logVerb = { deploy: "Requisitioned", jumpout: "Jumped out", jumpin: "Jumped in", lost: "Destroyed" } as const;
  const logHtml = logEntries.length
    ? `<ul class="sy-ledger-list">${[...logEntries]
        .reverse()
        .map(
          (e) =>
            `<li class="sy-log sy-log-${e.kind}"><span class="sy-log-verb">${logVerb[e.kind]}</span> <span class="sy-log-ship">${escapeHtml(e.ship)}</span>${
              e.kind === "deploy"
                ? `<span class="sy-ledger-cost">${credits(e.cost)}</span>`
                : `<span class="sy-log-move">${
                    e.kind === "jumpout" ? "to reserve" : e.kind === "jumpin" ? "to play" : reinforce ? "back to yard" : "struck off"
                  }</span>`
            }</li>`,
        )
        .join("")}</ul>
       <p class="sy-ledger-sum">Total requisitioned <span>${credits(totalSpent)}</span></p>`
    : "";
  const ledger = `<details class="sy-ledger" data-persist="sy-ledger">
      <summary class="sy-ledger-btn">${icon("scroll", 14)} Ledger <span class="sy-ledger-total">${credits(totalSpent)}</span></summary>
      <div class="sy-ledger-panel">${logHtml}</div>
    </details>`;

  const rows = order
    .map((cid) => {
      const r = resolveShip(cid, faction, customs);
      if (!r) return "";
      const ship = r.ship;
      const total = byClass.get(cid) ?? 0;
      const inPlay = req[cid]?.play ?? 0;
      const reserve = req[cid]?.reserve ?? 0;
      const lost = req[cid]?.lost ?? 0;
      const yard = total === Infinity ? Infinity : Math.max(0, total - inPlay - reserve - lost);
      // `label` is plain text and gets escaped. The Requisition button carries
      // the credits glyph, which is trusted markup, so it is written out below
      // rather than going through here - escaping it printed the raw <svg>
      // source on the button.
      const btn = (act: string, label: string, on: boolean) =>
        `<button class="sy-req-btn" data-action="${act}" data-ship="${cid}" ${on ? "" : "disabled"}>${escapeHtml(label)}</button>`;
      const yardLabel = yard === Infinity ? "∞" : String(yard);
      return `
      <article class="pf-unit sy-req" data-roster-key="req-${cid}">
        <header class="pf-head">
          <span class="pf-name">${escapeHtml(ship.name)} <span class="sy-req-cost">${credits(ship.cost)}</span>${total !== Infinity && total > 1 ? ` <span class="pf-x">&times;${total}</span>` : ""}</span>
          <span class="sy-req-tally"><span class="sy-req-yard">${yardLabel}</span> yard <span class="sy-req-sep" aria-hidden="true"></span> ${inPlay} in play <span class="sy-req-sep" aria-hidden="true"></span> ${reserve} reserve${
            lost ? ` <span class="sy-req-sep" aria-hidden="true"></span> <span class="sy-req-lost">${lost} lost</span>` : ""
          }</span>
        </header>
        <div class="pf-data">${statGuns(ship)}</div>
        <!--
          Three buttons, three verbs the rulebook uses, all in the same
          imperative. They read "Deploy / Jumped out / Jump in" before: one
          invented word for a named command, one past tense in a row of
          instructions, and a player left to work out that the button called
          Deploy was the command called Requisition on the card beside it.

          The tally above says what has already happened; a button says what
          pressing it will do.
        -->
        <div class="sy-req-acts">
          <button class="sy-req-btn" data-action="play-deploy" data-ship="${cid}" ${yard > 0 ? "" : "disabled"} title="Pay its cost in Credits and strike it off the Shipyard. Costs 1 CMD token.">Requisition ${credits(ship.cost)}</button>
          ${btn("play-jumpout", "Jump out", inPlay > 0)}
          ${btn("play-jumpin", "Jump in", reserve > 0)}
          <button class="sy-req-btn sy-req-lost-btn" data-action="play-lost" data-ship="${cid}" ${inPlay > 0 ? "" : "disabled"} title="${
            reinforce
              ? "Destroyed. It returns to your Shipyard and can be requisitioned again as a reinforcement &mdash; you pay for it a second time."
              : "Destroyed. Struck off for good; it cannot be requisitioned again."
          }">Destroyed</button>
        </div>
      </article>`;
    })
    .join("");
  if (!rows) return "";
  return `<section class="play-fleet play-shipyard">
    <div class="sy-shipyard-head">
      <h3 class="roster-section">Your shipyard</h3>
      ${ledger}
    </div>
    <div class="pf-list sy-req-list">${rows}</div>
  </section>`;
}

/**
 * Every command in the fleet's list, with what the faction and the carried HVP
 * do to each one's cost. Requisition only exists in the Shipyard modes.
 */
function playCommandsPanel(list: SavedList, cmdLeft: number, faction: Faction | undefined): string {
  const isShipyard = MODE_BUILDER_SHAPE[list.mode] === "shipyard";
  const effects = commandEffectsFor(list, faction);

  // Every command, always. CMD tokens are a single free pool in 2E and may be
  // spent on any command at any legal moment, so filtering this list to the
  // current phase hid options the player could legitimately take - including
  // reactive ones like Red Alert and Power to Shields, which are spent during an
  // OPPONENT's activation and so would never show under your own phase.
  const core = CORE_COMMANDS.filter((c) => !c.shipyardOnly || isShipyard).map((c) => {
    const { cost, change } = effectiveCost(c.name, c.cost, effects.costChanges);
    return {
      name: c.name,
      cost,
      // Requisition's text opens "*Hypergrowth only*", which is true of the
      // three eras and false on the screen it was being printed on: Management
      // Training is the Hypergrowth tutorial and requisitions exactly the same
      // way ("spend a CMD token to use the Requisition command, check off the
      // ships from your Roster Sheet", p.65). So the card sat in a Management
      // Training game telling the player the command they had just been told to
      // use did not apply to them. The qualifier is dropped in that mode rather
      // than rewritten, because the rest of the sentence is the rule verbatim.
      text: list.mode === "management-training" ? c.text.replace(/^\*Hypergrowth only\*\.\s*/, "") : c.text,
      base: c.cost,
      change,
      notes: effects.notes.filter((n) => n.command === c.name),
    };
  });
  const granted = effects.granted.map((g) => ({
    name: g.name,
    cost: g.cost,
    text: g.text,
    base: g.cost,
    change: undefined as CommandCostChange | undefined,
    notes: [] as { text: string; source: string }[],
    from: g.source,
  }));
  const usable = [...core, ...granted];

  const body = usable.length
    ? `<div class="pc-cmd-grid">${usable
        .map((c) => {
          const from = "from" in c && c.from ? `<span class="pc-cmd-from">from ${escapeHtml(c.from)}</span>` : "";
          const disc = c.change
            ? `<span class="pc-cmd-from">${c.cost} CMD${costChangeSuffix(c.change)} — ${escapeHtml(c.change.source)}</span>`
            : "";
          const mods = c.notes
            .map((n) => `<span class="pc-cmd-from">${ruleText(n.text)} — ${escapeHtml(n.source)}</span>`)
            .join("");
          const costLabel = c.change ? `<s>${c.base}</s> ${c.cost} CMD` : `${c.cost} CMD`;
          // Commands are never greyed out: you can always choose to spend on any
          // command, and faction/HVP rules can change what you can afford, so the
          // list stays fully live rather than dimming ones the raw CMD count
          // cannot cover this instant.
          return `
        <article class="pc-cmd ${c.change ? "is-discounted" : ""}">
          <header class="pc-cmd-head">
            <h4 class="pc-cmd-name">${escapeHtml(c.name)}</h4>
            <span class="pc-cmd-cost">${costLabel}</span>
          </header>
          <p class="pc-cmd-text">${ruleText(c.text)}</p>
          ${from}${disc}${mods}
        </article>`;
        })
        .join("")}</div>
      ${effects.global
        .map((n) => `<p class="pc-cmd-note">${ruleText(n.text)} <em>(${escapeHtml(n.source)})</em></p>`)
        .join("")}`
    : `<p class="pc-cmd-none">No commands are spent in this phase.</p>`;
  return `
    <section class="pc-cmds">
      <div class="pc-cmds-head">
        <h3 class="roster-section">Commands</h3>
      </div>
      ${body}
    </section>`;
}

function playView(state: AppState): string {
  const list = activeList(state);
  if (!list)
    return `${topbar()}<main class="empty-state"><p>That fleet was not found.</p><p><a href="#/fleets">Back to Fleets</a></p></main>`;
  const customs = state.customFactions;
  const faction = findFaction(list.fleet.factionId, customs);
  const play = list.play ?? { round: 1, phase: 0, cmd: faction ? Number(faction.cmdTokens) || 0 : 0, vp: 0, oppVp: 0 };
  const maxRound = list.mode === "management-training" ? 3 : 4;
  const isCredits = list.mode === "hypergrowth" || list.mode === "management-training";
  const scoreLabel = isCredits ? "Credits" : "Victory points";
  const PHASES = phasesFor(list.mode);
  const currentPhase = PHASES[play.phase];
  // Over: the last round's End Phase has been closed out. The phase track stays
  // live so picking a phase resumes (see the play-phase handler), but the
  // checklist and Next phase give way to the result.
  const isOver = play.over === true;
  const atLastPhase = play.round >= maxRound && play.phase >= 3;
  const checks = play.checks ?? [];
  const stepCount = currentPhase?.steps?.length ?? 0;
  const doneCount = checks.filter(Boolean).length;
  // A reference phase (e.g. the Shipyard Jump Phase) has nothing to tick, so it
  // is never "done" via the checklist and shows no count or checkmark.
  const phaseDone = stepCount > 0 && doneCount === stepCount;

  // A bespoke instance of the switcher pattern (one bordered track, a
  // sliding highlight) rather than the plain switcher() helper, since this
  // one needs a per-option checkmark once that phase's checklist is clear -
  // the four-separate-boxes version this replaced was the single biggest
  // contributor to "too many lines" on this page.
  const phaseBtns = `<div class="switcher" role="group" aria-label="Round phase" style="--switcher-count:${PHASES.length};--switcher-selected:${play.phase}">
    <span class="switcher-thumb" aria-hidden="true"></span>
    ${PHASES.map(
      (p, i) => `
      <button class="switcher-opt ${play.phase === i ? "selected" : ""}" data-action="play-phase" data-phase="${i}">
        <span class="phase-n">${play.phase === i && phaseDone ? icon("check", 13) : i + 1}</span>${p.name.replace(" Phase", "")}
      </button>`,
    ).join("")}
  </div>`;

  // Each phase renders either as a tickable checklist (steps, with an optional
  // italic aside) or as a read-only reference block (a lead line and bullets you
  // do not tick, because the action repeats on every turn).
  const checklistHtml = currentPhase?.reference
    ? `<div class="phase-ref">
        ${currentPhase.intro ? `<p class="phase-ref-lead">${ruleText(currentPhase.intro)}</p>` : ""}
        <ul class="phase-ref-list">
          ${currentPhase.reference
            .map(
              (r) => `<li>${ruleText(r.text)}${
                r.sub ? `<ul class="phase-ref-sub">${r.sub.map((s) => `<li>${ruleText(s)}</li>`).join("")}</ul>` : ""
              }</li>`,
            )
            .join("")}
        </ul>
      </div>`
    : (currentPhase?.steps ?? [])
        .map(
          (step, i) => `
    <cds-checkbox id="cb-step-${i}" class="phase-check ${checks[i] ? "done" : ""}" data-action="play-check-step" data-index="${i}"${step.clears ? ` data-clears="${step.clears}"` : ""} ${checks[i] ? "checked" : ""}>${ruleText(step.text)}${step.note ? `<em class="phase-check-note">${ruleText(step.note)}</em>` : ""}</cds-checkbox>`,
        )
        .join("");

  // Management Training scores in ¢20bn awards ("¢20bn per Sector"), so it steps
  // by ten. Hypergrowth credits are the granular cost of requisitioning ships
  // (¢4bn, ¢8bn, ¢25bn...), so they step by one - single digits, not tens.
  // Victory points step by one and read as a bare number.
  const scoreStep = list.mode === "management-training" ? 10 : 1;
  const scoreFmt = (n: number) => (isCredits ? credits(n) : String(n));
  const counter = (
    label: string,
    value: number,
    action: string,
    step = 1,
    fmt: (n: number) => string = (n) => String(n),
    glyph = "",
  ) => `
    <div class="play-counter">
      <span class="control-label">${label}</span>
      <div class="round-control">
        <button class="stepper-btn" data-action="${action}" data-delta="${-step}" aria-label="Decrease ${escapeHtml(label)}" title="Decrease ${escapeHtml(label)}">${icon("minus", 16)}</button>
        <span class="round-value ${value < 0 ? "is-debt" : ""}">${glyph}${fmt(value)}</span>
        <button class="stepper-btn" data-action="${action}" data-delta="${step}" aria-label="Increase ${escapeHtml(label)}" title="Increase ${escapeHtml(label)}">${icon("plus", 16)}</button>
      </div>
    </div>`;

  // CMD tokens as tokens. A bare number told you how many were left but not how
  // many you started with, and a -/+ pair is the wrong shape for a resource you
  // spend one at a time with a finger. This is the pile in front of you: every
  // token the round gave you, drawn, and the spent ones greyed out where they
  // were rather than vanishing - so "3 of 7 gone" is one glance, not arithmetic.
  //
  // The -/+ still sizes the pool, because the pool is not fixed: +1 for losing
  // the Initiative Check, and HVPs like Customs Officer take tokens off you.
  const cmdMax = play.cmdMax ?? play.cmd;
  const cmdPips =
    cmdMax > 0
      ? Array.from({ length: cmdMax }, (_, i) => {
          const spent = i >= play.cmd;
          return `<button class="cmd-pip ${spent ? "is-spent" : ""}" data-action="play-cmd-set" data-i="${i}" aria-pressed="${spent}" title="${spent ? "Take a token back" : "Spend a token"}" aria-label="${spent ? `Token ${i + 1} of ${cmdMax}, spent` : `Token ${i + 1} of ${cmdMax}, unspent`}">${icon("cmd-delta", 20)}</button>`;
        }).join("")
      : `<span class="cmd-pips-none">No CMD tokens this round</span>`;
  const cmdStrip = `
    <div class="cmd-strip">
      <div class="cmd-strip-head">
        <span class="control-label">CMD tokens</span>
        <span class="cmd-strip-count"><b>${play.cmd}</b> of ${cmdMax} left</span>
        <span class="cmd-strip-adjust">
          <button class="stepper-btn" data-action="play-cmd" data-delta="-1" aria-label="One fewer CMD token this round" title="One fewer CMD token this round">${icon("minus", 15)}</button>
          <button class="stepper-btn" data-action="play-cmd" data-delta="1" aria-label="One more CMD token this round" title="One more CMD token this round">${icon("plus", 15)}</button>
        </span>
      </div>
      <div class="cmd-pips" role="group" aria-label="CMD tokens">${cmdPips}</div>
    </div>`;

  // Scoring reminders live in the End Phase only now (that is when you score),
  // not in a standing block that repeated on every phase.
  const scoringNotes = currentPhase?.scoring
    ? (SCORING_NOTES[list.mode] ?? []).map((n) => `<li>${ruleText(n)}</li>`).join("")
    : "";

  // The phase's steps are always shown, as a plain list of tickable lines,
  // with no heading and no count. They used to fold behind a "Steps" bar on a
  // phone with a "0 of 2 done" tally: one more tap before the thing you are
  // meant to be doing, and a count of a two-line list you can see (Jet: "total
  // slop"). A finished game shows the result in their place.
  const checklistBlock = isOver
    ? playResult(list, play, maxRound)
    : `<div class="phase-checklist">
        ${checklistHtml}
        ${scoringNotes ? `<div class="phase-scoring"><ul class="rule-list">${scoringNotes}</ul></div>` : ""}
      </div>`;

  // Hypergrowth is played from a Shipyard, so its Play Mode is laid out
  // differently: the faction ability and the Commands sit together (commands
  // right under the ability), and the right column is the live Shipyard where
  // you Deploy ships, always visible, rather than a damage tracker.
  const isShipyard = MODE_BUILDER_SHAPE[list.mode] === "shipyard";
  // Age of Unity builds its Fleet List into UNITS up front (p.92 step 3) and
  // only assigns HVPs once the missions are rolled (step 5), so the carrier
  // picker belongs here, at the table, with real units to choose from.
  // Armageddon assigns at build time (p.79 step 4) and has it in the builder.
  //
  // Hypergrowth gets NO picker, and that is the rules' problem rather than an
  // omission. Its step 4 says "choose and assign HVPs" like the others, but a
  // Hypergrowth Shipyard has no units to assign to: "You are buying ships; you
  // don't have to organise them into units until you requisition them during
  // the game" (p.122), and Requisition is what "form[s] a new unit using ships
  // in your Shipyard". So the units your personnel would board do not exist
  // until mid-game, one at a time. Offering a picker over ship CLASSES would be
  // inventing a rule and quietly lying about what a row is. Instead the chosen
  // three are listed with the truth, and the printed roster's "HVP carried"
  // column is where you write it down as each unit forms.
  const playHvpAssign =
    list.mode === "age-of-unity"
      ? hvpAssignPanel(list, faction, customs)
      : list.mode === "hypergrowth"
        ? hvpRequisitionNote(list, faction)
        : "";
  const factionBlock = faction ? factionRuleBlock(faction, "compact") : "";
  const commandsPanel = playCommandsPanel(list, play.cmd, faction);
  // This screen is used standing at a table mid-turn, so it has one job the rest
  // of the app doesn't: fit on the screen. Everything below is in service of
  // that, and the height came from three places.
  //
  // The masthead was a 137px band whose headline said "Round 1 of 4" while a
  // Round stepper sat 200px below saying "1" - the same fact twice, one of them
  // in 26px type. The band is gone; the round now reads and is adjusted in one
  // compact control on a single header line.
  //
  // The counters were a repeat(auto-fit, minmax(170px)) grid, so the fourth one
  // wrapped to a second row and cost ~80px for one number. Moving Round into
  // the header leaves exactly three, which fit one row at any usable width.
  //
  // Reset moved up here too. It was the last thing on the page, which meant the
  // page had to be scrollable to reach a button you press once per game.
  return `
  ${topbar()}
  <main class="solo-body play-body">
    <!--
      Round, phase and the CMD pile are the three things you look at between
      every action, and on a phone they were 2,600px above wherever you had
      scrolled to. This wrapper pins them. On a desktop it is display:contents,
      so the layout is exactly what it was.
    -->
    <div class="play-sticky">
      <header class="play-bar">
        <p class="play-bar-id"><a href="#/list/${list.id}" aria-label="Back to ${escapeHtml(list.fleet.name || "Untitled fleet")}">${icon("chevronRight", 16, "flip-x play-bar-back")}<span class="play-bar-name">${escapeHtml(list.fleet.name || "Untitled fleet")}</span></a><span class="play-bar-id-tail"> <span aria-hidden="true">/</span> Play mode</span></p>
        <!--
          A readout, not a control. The round only ever moves one way and it moves
          by itself: Next phase past the End Phase rolls it over. A pair of steppers
          beside it was two more things to look at that nobody needed to press.
        -->
        <p class="play-bar-round">
          <span class="control-label">Round</span>
          <span class="round-value">${play.round}</span>
          <span class="play-bar-of">of ${maxRound}</span>
        </p>
        <!--
          Three controls, and the two new ones are the way out.

          Play Mode had no exit. The only way back to the fleet was the
          breadcrumb at the far left, which reads as a location - "Megamart /
          Play mode" - not as a door, and on a phone it is a 10.5px line of
          uppercase grey. So the screen you stand at a table with was the one
          screen you could not obviously leave. "End play" says what it does and
          sits with the other controls, where you look when you want one.

          Print sits beside it because the moment you want the sheet is the
          moment you are setting up or packing down, which is the same moment
          you are leaving - and until now Play Mode had no print button at all,
          so getting a roster meant going back to the builder to find one.

          "Reset" alone does not say what it resets, and it is sitting next to a
          round counter and a phase track it would wipe.
        -->
        <cds-button has-main-content kind="tertiary" size="lg" class="btn play-bar-print" href="#/print/${list.id}">Print${icon("print", 14).replace("<svg ", '<svg slot="icon" ')}</cds-button>
        <cds-button has-main-content kind="tertiary" size="lg" class="btn play-bar-reset" data-action="play-reset" title="Reset the round, phase, CMD and VP trackers">Reset game${icon("eraser", 14).replace("<svg ", '<svg slot="icon" ')}</cds-button>
        <cds-button has-main-content kind="tertiary" size="lg" class="btn play-bar-end" href="#/list/${list.id}">End play${icon("check", 15).replace("<svg ", '<svg slot="icon" ')}</cds-button>
      </header>
      <div class="phase-track">${phaseBtns}</div>
      ${cmdStrip}
      <!--
        One button, three states. "Next phase" all the way to the last End
        Phase, where it says what it is actually about to do - a game ends
        without ceremony otherwise, and "Next phase" pointing at no next phase
        is how it used to loop back round in silence. Once the game is over the
        button goes: there is nothing to advance to, and the result below says
        how to carry on if that was a mis-tap.
      -->
      ${
        isOver
          ? ""
          : `<div class="play-sticky-next">
        <cds-button has-main-content kind="primary" size="lg" class="btn ${atLastPhase ?" play-next-final" : ""}" data-action="play-next">${atLastPhase ? "End the game" : "Next phase"}${icon(atLastPhase ? "flag" : "chevronRight", 16).replace("<svg ", '<svg slot="icon" ')}</cds-button>
      </div>`
      }
    </div>
    ${
      isShipyard
        ? // Shipyard layout: left column is what you're doing PLUS the faction
          // ability with the Commands right underneath it; right column is the
          // live Shipyard, always in view, and the counters above it.
          `<div class="play-cols">
      <div class="play-col play-col-do">
        ${checklistBlock}
        <div class="play-counters">
          ${counter(scoreLabel, play.vp, "play-vp", scoreStep, scoreFmt)}
          ${counter("Opponent " + scoreLabel.toLowerCase(), play.oppVp, "play-oppvp", scoreStep, scoreFmt)}
        </div>
        ${factionBlock ? `<div class="play-notes">${factionBlock}</div>` : ""}
        ${commandsPanel}
      </div>

      <div class="play-col play-col-spend">
        ${playHvpAssign}
        ${playShipyardTracker(list, faction, customs)}
      </div>
    </div>`
        : // Fleet-List layout, now the same shape as the Shipyard one above:
          // left is what you are doing and what you can spend CMD on, right is
          // the fleet.
          //
          // Commands used to sit under the fleet in the RIGHT column, which put
          // every one of them below a roster nine to thirteen units long. Two
          // things were wrong with that. On a desktop the columns are laid out
          // from the top (align-items: start) and the left one ran out after the
          // checklist, the two counters and the faction rule - measured at 680px
          // against a 1,895px page in Armageddon and 530 against 2,667 in Age of
          // Unity, so between a third and four fifths of the left half of the
          // screen was blank paper. On a phone the columns stack in source
          // order, which put the command list - the thing you check most often
          // mid-turn, and the one thing here you cannot read off the table -
          // 2,069px down a 2,764px page.
          //
          // Moving it left fixes both at once and makes the two layouts one
          // idea rather than two.
          `<div class="play-cols">
      <div class="play-col play-col-do">
        ${checklistBlock}
        <div class="play-counters">
          ${counter(scoreLabel, play.vp, "play-vp", scoreStep, scoreFmt)}
          ${counter("Opponent " + scoreLabel.toLowerCase(), play.oppVp, "play-oppvp", scoreStep, scoreFmt)}
        </div>
        ${factionBlock ? `<div class="play-notes">${factionBlock}</div>` : ""}
        ${commandsPanel}
      </div>

      <div class="play-col play-col-spend">
        ${playHvpAssign}
        ${playFleetPanel(list, faction, customs)}
      </div>
    </div>`
    }

  </main>
  ${isOver ? "" : playDock(play, maxRound, atLastPhase, currentPhase?.name ?? "")}
  ${toast(state)}
  ${footer()}`;
}

/**
 * Play mode's bar on a phone: fixed to the bottom of the screen, in thumb
 * reach, one row. It replaces pinning the whole header block to the top, which
 * held the round, print/reset/end, the four phase tabs, the token row and
 * Next phase, and measured 282px of a 664px portrait screen (42%) and 239 of
 * 342 in landscape (70%): the fleet you were playing was a strip at the
 * bottom. The bar carries only what you touch between every action: where you
 * are, spend or take back a CMD token, and Next phase. The full header still
 * sits at the top of the page and scrolls away. Desktop never shows the bar.
 * Buttons are Carbon's.
 */
function playDock(play: PlayState, maxRound: number, atLastPhase: boolean, phaseName: string): string {
  const phase = phaseName.replace(" Phase", "");
  return `
  <div class="play-dock" role="region" aria-label="Game controls">
    <p class="play-dock-where"><span class="play-dock-round">Round ${play.round} of ${maxRound}</span><span class="play-dock-phase">${escapeHtml(phase)}</span></p>
    <div class="play-dock-cmd" role="group" aria-label="CMD tokens">
      <cds-button kind="ghost" size="lg" data-action="play-cmd" data-delta="-1" aria-label="Spend a CMD token" ${play.cmd <= 0 ? "disabled" : ""}>${icon("minus", 18)}</cds-button>
      <span class="play-dock-cmd-n"><b>${play.cmd}</b><span>CMD</span></span>
      <cds-button kind="ghost" size="lg" data-action="play-cmd" data-delta="1" aria-label="Take a CMD token back">${icon("plus", 18)}</cds-button>
    </div>
    <cds-button kind="primary" size="lg" class="play-dock-next" data-action="play-next">${atLastPhase ? "End game" : "Next phase"}</cds-button>
  </div>`;
}

// ---------------------------------------------------------------------------
// Ship compendium (reference tool)
// ---------------------------------------------------------------------------

interface CompRow {
  name: string;
  factionName: string;
  factionKey: string;
  era: string;
  mass: number;
  thrust: number;
  silhouette: number;
  shields: number;
  primary: string;
  auxiliary: string;
  cost: number;
  costLabel: string;
  isCustom: boolean;
}

// Compendium "Compare" view: a horizontal bar chart of the currently filtered
// ships by one stat. Restored to the Compendium (only) after the builder
// refactor dropped it. Reads straight off the CompRow fields.
type ChartStatKey = "cost" | "mass" | "thrust" | "silhouette" | "shields";
const CHART_STATS: Record<ChartStatKey, { label: string; icon: string; get: (r: CompRow) => number; fmt: (r: CompRow) => string }> = {
  cost: { label: "Cost", icon: "", get: (r) => r.cost, fmt: (r) => r.costLabel },
  mass: { label: "Mass", icon: "stat-mass", get: (r) => r.mass, fmt: (r) => String(r.mass) },
  thrust: { label: "Thrust", icon: "stat-thrust", get: (r) => r.thrust, fmt: (r) => `${r.thrust}"` },
  silhouette: { label: "Sil", icon: "stat-silhouette", get: (r) => r.silhouette, fmt: (r) => String(r.silhouette) },
  shields: { label: "Shields", icon: "stat-shields", get: (r) => r.shields, fmt: (r) => String(r.shields) },
};

function catalogChartPicker(stat: ChartStatKey): string {
  return `<div class="chart-picker" role="group" aria-label="Compare ships by">
    ${(Object.keys(CHART_STATS) as ChartStatKey[])
      .map((key) => {
        const m = CHART_STATS[key];
        return `<button class="chart-picker-btn ${stat === key ? "selected" : ""}" data-action="set-chart-stat" data-stat="${key}">${m.icon ? icon(m.icon, 13) : ""}${m.label}</button>`;
      })
      .join("")}
  </div>`;
}

function compendiumChart(rows: CompRow[], stat: ChartStatKey): string {
  const meta = CHART_STATS[stat];
  const sorted = [...rows].sort((a, b) => meta.get(b) - meta.get(a) || a.name.localeCompare(b.name));
  const max = Math.max(1, ...sorted.map(meta.get));
  if (!sorted.length) return '<p class="muted" style="padding:20px">No ships match these filters.</p>';
  return `<div class="chart">${sorted
    .map((r) => {
      const v = meta.get(r);
      const pct = Math.max(2, Math.round((v / max) * 100));
      return `<div class="chart-row"><span class="chart-label">${escapeHtml(r.name)} <span class="chart-fac">${escapeHtml(r.factionName)}</span></span><span class="chart-track"><span class="chart-bar" style="width:${pct}%"></span></span><span class="chart-val">${meta.fmt(r)}</span></div>`;
    })
    .join("")}</div>`;
}

function shipsView(state: AppState): string {
  const customs = state.customFactions;
  const f = state.ui.shipFilter ?? { era: "", faction: "", mass: "", q: "", sort: "faction" };
  const chartMode = state.ui.catalogView === "chart";
  const chartStat: ChartStatKey = state.ui.catalogChartStat ?? "cost";

  const rows: CompRow[] = [];
  const pushFaction = (fac: Faction, isCustom: boolean): void => {
    for (const s of fac.ships) {
      rows.push({
        name: s.name,
        factionName: fac.name,
        factionKey: fac.id,
        era: fac.era,
        mass: s.mass,
        thrust: s.thrust,
        silhouette: s.silhouette,
        shields: s.shields,
        primary: gunArc(s, "primary"),
        auxiliary: s.auxiliaryFitting ? escapeHtml(s.auxiliaryFitting) : gunArc(s, "aux"),
        cost: s.cost,
        costLabel: credits(s.cost),
        isCustom,
      });
    }
  };
  // Official ships from the built-in factions (allFactions([]) is built-ins
  // only), then every custom faction the user has - "Show custom" is exactly
  // the way to surface hidden/seed factions here.
  for (const fac of allFactions([])) pushFaction(fac, false);
  for (const fac of customs) pushFaction(fac, true);
  for (const s of JUNKSPACE_SHIPS) {
    rows.push({
      name: s.name,
      factionName: "Junkspace (solo)",
      factionKey: "__junkspace__",
      era: "Junkspace",
      mass: s.mass,
      thrust: s.thrust,
      silhouette: s.silhouette,
      shields: s.shields,
      primary: gunArc(s, "primary"),
      auxiliary: s.auxiliaryFitting ? escapeHtml(s.auxiliaryFitting) : gunArc(s, "aux"),
      cost: s.cost,
      costLabel: `&cent;${s.cost}k`,
      isCustom: false,
    });
  }

  const customCount = rows.filter((r) => r.isCustom).length;
  const q = f.q.trim().toLowerCase();
  let shown = rows.filter(
    (r) =>
      (f.showCustom || !r.isCustom) &&
      (!f.era || r.era === f.era) &&
      (!f.faction || r.factionKey === f.faction) &&
      (!f.mass || String(r.mass) === f.mass) &&
      (!q || r.name.toLowerCase().includes(q) || r.factionName.toLowerCase().includes(q)),
  );
  const eraRank = (e: string) => ["Hypergrowth", "Age of Unity", "Armageddon", "Junkspace"].indexOf(e);
  shown = shown.sort((a, b) => {
    switch (f.sort) {
      case "cost":
        return b.cost - a.cost || a.name.localeCompare(b.name);
      case "mass":
        return a.mass - b.mass || a.name.localeCompare(b.name);
      case "silhouette":
        return b.silhouette - a.silhouette || a.name.localeCompare(b.name);
      case "thrust":
        return b.thrust - a.thrust || a.name.localeCompare(b.name);
      case "shields":
        return b.shields - a.shields || a.name.localeCompare(b.name);
      case "name":
        return a.name.localeCompare(b.name);
      default:
        return eraRank(a.era) - eraRank(b.era) || a.factionName.localeCompare(b.factionName) || a.mass - b.mass;
    }
  });

  const facOptions = [
    ...allFactions(customs).map((x) => `<cds-select-item value="${escapeHtml(x.id)}">${escapeHtml(x.name)}</cds-select-item>`),
    `<cds-select-item value="__junkspace__">Junkspace (solo)</cds-select-item>`,
  ].join("");
  const eraOptions = ["Hypergrowth", "Age of Unity", "Armageddon", "Junkspace"]
    .map((e) => `<cds-select-item value="${e}">${e}</cds-select-item>`)
    .join("");
  const massOptions = [0, 1, 2, 3]
    .map((m) => `<cds-select-item value="${m}">Mass ${m}</cds-select-item>`)
    .join("");
  const grouped = f.sort === "faction";
  // Clickable sort headers, each showing icon AND text. Click a column to sort
  // by it; click Faction to fold back into groups. No sort dropdown.
  const sortH = (key: string, ico: string, label: string) =>
    `<th class="comp-stat comp-sortable ${f.sort === key ? "sorted" : ""}" data-action="ship-sort" data-sort="${key}" title="Sort by ${label}">${icon(ico, 13, "stat-ico")}<span class="comp-hlabel">${label}</span></th>`;
  const textH = (key: string, label: string) =>
    `<th class="comp-sortable ${f.sort === key ? "sorted" : ""}" data-action="ship-sort" data-sort="${key}">${label}</th>`;
  const statHeaders = `${sortH("mass", "stat-mass", "Mass")}${sortH("thrust", "stat-thrust", "Thr")}${sortH("silhouette", "stat-silhouette", "Sil")}${sortH("shields", "stat-shields", "Shd")}`;

  // A ship's data cells (stats + weapons + cost), shared by both layouts.
  // data-label carries each column's heading down into the cell, so the mobile
  // card layout can label every value in place once the <thead> is off-screen.
  const shipCells = (r: CompRow) => `
    <td class="comp-num" data-label="Mass">${r.mass}</td>
    <td class="comp-num" data-label="Thrust">${r.thrust}"</td>
    <td class="comp-num" data-label="Sil">${r.silhouette}</td>
    <td class="comp-num" data-label="Shields">${r.shields}</td>
    <td class="comp-weap" data-label="Primary">${r.primary || '<span class="muted">None</span>'}</td>
    <td class="comp-weap" data-label="Auxiliary">${r.auxiliary || '<span class="muted">None</span>'}</td>
    <td class="comp-num comp-cost" data-label="Cost">${r.costLabel}</td>`;

  // Grouped by faction (the default): a full-width faction bar, then its ships,
  // with the redundant Faction/Era columns dropped. Sorted by a stat instead:
  // a flat list with a faction tag, so cross-faction comparison stays global.
  let bodyHtml: string;
  if (grouped) {
    const groups: { key: string; name: string; era: string; rows: CompRow[] }[] = [];
    for (const r of shown) {
      let g = groups[groups.length - 1];
      if (!g || g.key !== r.factionKey) {
        g = { key: r.factionKey, name: r.factionName, era: r.era, rows: [] };
        groups.push(g);
      }
      g.rows.push(r);
    }
    // A build-with-this-faction deep link into the actual builders: Junkspace
    // ships route to Solo (there is no fleet list for them), everyone else to
    // the New Fleet modal, pre-selected.
    const buildLink = (g: { key: string; name: string }) =>
      g.key === "__junkspace__"
        ? `<a class="cg-build" href="#/solo">${icon("book", 13)} Build an outfit</a>`
        : `<button class="cg-build" data-action="open-new-fleet-with-faction" data-faction="${g.key}">${icon("flag", 13)} Build a fleet</button>`;
    bodyHtml = groups
      .map(
        (g) => `
        <tr class="comp-group"><td colspan="8"><div class="cg-bar"><span class="cg-name">${escapeHtml(g.name)}</span><span class="cg-era">${escapeHtml(g.era)}</span>${buildLink(g)}</div></td></tr>
        ${g.rows.map((r) => `<tr><td class="comp-name">${escapeHtml(r.name)}</td>${shipCells(r)}</tr>`).join("")}`,
      )
      .join("");
  } else {
    bodyHtml = shown
      .map(
        (r) =>
          `<tr><td class="comp-name">${escapeHtml(r.name)}</td><td class="comp-fac" data-label="Faction">${escapeHtml(r.factionName)}</td>${shipCells(r)}</tr>`,
      )
      .join("");
  }

  const headRow = grouped
    ? `<tr>${textH("name", "Ship")}${statHeaders}<th>Primary</th><th>Auxiliary</th>${textH("cost", "Cost")}</tr>`
    : `<tr>${textH("name", "Ship")}<th>Faction</th>${statHeaders}<th>Primary</th><th>Auxiliary</th>${textH("cost", "Cost")}</tr>`;
  const colspan = grouped ? 8 : 9;

  // No visible labels over the filters (Jet, 9 December 2026: "reduce vertical
  // height by removing those eyebrows/labels"). Each control already says what it
  // is: the search placeholder, and options that read "All eras" or "Mass 2". The
  // label text stays, visually hidden, so screen readers still name each control.
  // The three filters are Carbon selects (December 2026), the same control as the
  // builder's faction and era; they were the browser's own <select>, in Arial.
  // "All" is the value "all", not "": Carbon shows an empty value as a blank
  // field rather than selecting the item whose value is empty. The ship-filter
  // action turns "all" back into no filter.
  return `
  ${topbar()}
  <main class="compendium">
    <header class="comp-head">
      <h1 class="page-title">Ship Compendium</h1>
    </header>

    <div class="comp-filters">
      <label class="control-group"><span class="visually-hidden">Search</span>
        <input id="ship-search" class="limit-input comp-search" type="text" value="${escapeHtml(f.q)}" placeholder="Ship or faction" data-action="ship-search" /></label>
      <div class="control-group"><cds-select class="comp-select" hide-label label-text="Era" size="lg" value="${escapeHtml(f.era || "all")}" data-action="ship-filter" data-field="era" data-key="comp-era"><cds-select-item value="all">All eras</cds-select-item>${eraOptions}</cds-select></div>
      <div class="control-group"><cds-select class="comp-select" hide-label label-text="Faction" size="lg" value="${escapeHtml(f.faction || "all")}" data-action="ship-filter" data-field="faction" data-key="comp-faction"><cds-select-item value="all">All factions</cds-select-item>${facOptions}</cds-select></div>
      <div class="control-group"><cds-select class="comp-select" hide-label label-text="Mass" size="lg" value="${escapeHtml(f.mass || "all")}" data-action="ship-filter" data-field="mass" data-key="comp-mass"><cds-select-item value="all">All masses</cds-select-item>${massOptions}</cds-select></div>
      <cds-checkbox id="cb-group-faction" class="comp-check" data-action="ship-group-faction" ${grouped ? "checked" : ""}>Sort by faction</cds-checkbox>
      ${
        customCount > 0
          ? `<cds-checkbox id="cb-show-custom" class="comp-check" data-action="ship-show-custom" ${f.showCustom ? "checked" : ""}>Show custom ships</cds-checkbox>`
          : ""
      }
      ${f.era || f.faction || f.mass || f.q ? '<cds-button has-main-content kind="tertiary" size="lg" class="btn comp-clear" data-action="ship-filter-clear">Clear filters</cds-button>' : ""}
    </div>

    <div class="comp-viewbar">
      <div class="comp-view-toggle" role="group" aria-label="Compendium view">
        <button class="comp-view-btn ${!chartMode ? "on" : ""}" data-action="set-catalog-view" data-view="list">${icon("grid", 13)} Table</button>
        <button class="comp-view-btn ${chartMode ? "on" : ""}" data-action="set-catalog-view" data-view="chart">${icon("shuffle", 13)} Compare</button>
      </div>
    </div>
    ${
      chartMode
        ? `${catalogChartPicker(chartStat)}<div class="comp-chart-wrap">${compendiumChart(shown, chartStat)}</div>`
        : `<div class="table-scroll comp-scroll">
      <table class="comp-table ${grouped ? "grouped" : ""}">
        <thead>${headRow}</thead>
        <tbody>${bodyHtml || `<tr><td colspan="${colspan}" class="muted" style="padding:20px">No ships match these filters.</td></tr>`}</tbody>
      </table>
    </div>`
    }
  </main>
  ${toast(state)}
  ${footer()}`;
}

// ---------------------------------------------------------------------------
// Root
// ---------------------------------------------------------------------------

// No coachmarks. There used to be first-visit popovers pointing at Add unit,
// the fleet name, Sync and the sample factions ("Check it out now!"). They
// covered the controls they described, took the first tap meant for them and
// chirped at people who already know the game; the mobile review cut them.

// App-wide Options dialog: back up / restore / wipe the browser-stored data,
// plus the about-and-links that also live in the footer. Rendered from the root
// so it is reachable on every view.
/**
 * The destructive-action dialog.
 *
 * Fluent's rule is that the confirm button is a specific response to the title:
 * "Delete this file?" gets "Delete", never "OK". A native window.confirm cannot
 * do that - its buttons are OK and Cancel and nothing can change them - so the
 * app used to load the meaning into the sentence and hope. This says it on the
 * button, where the finger is.
 *
 * Cancel comes first in the DOM and the destructive button is the one that has
 * to be reached for, rather than being the default under a returning Enter.
 */
/**
 * A shared fleet, before it is saved: what it is, so the player can decide.
 * Saving is "share-save" in actions.ts; closing saves nothing.
 */
function shareModal(state: AppState): string {
  const m = state.ui.modal;
  if (!m || m.kind !== "share") return "";
  const { list, customFaction } = m.decoded;
  const customs = customFaction ? [...state.customFactions.filter((f) => f.id !== customFaction.id), customFaction] : state.customFactions;
  const faction = findFaction(list.fleet.factionId, customs);
  const { total } = listTotals(list, customs);
  const already = state.lists.some((l) => l.mode === list.mode && JSON.stringify(l.fleet) === JSON.stringify(list.fleet));
  const rows = list.fleet.units
    .map((u) => {
      const ship = resolveShip(u.shipClassId, faction, customs)?.ship;
      return `<li><span>${escapeHtml(u.name || ship?.name || u.shipClassId)}</span><span class="share-n">${u.count > 1 ? `${u.count} ships` : "1 ship"}</span></li>`;
    })
    .join("");
  return `
  <cds-modal open size="sm" class="share-modal" data-key="share-modal">
      <cds-modal-header>
        <cds-modal-close-button></cds-modal-close-button>
        <cds-modal-label>Shared with you</cds-modal-label>
        <cds-modal-heading>${escapeHtml(list.fleet.name || "Untitled fleet")}</cds-modal-heading>
      </cds-modal-header>
      <cds-modal-body class="share-body" data-modal-primary-focus tabindex="-1">
        <p class="share-meta"><span>${escapeHtml(faction?.name ?? "Unknown faction")}</span><span>${escapeHtml(list.freePlay ? "Free Play" : MODE_LABEL[list.mode])}</span><span>${credits(total)} of ${credits(list.fleet.creditsLimit)}</span></p>
        ${rows ? `<ul class="share-units">${rows}</ul>` : ""}
      </cds-modal-body>
      <cds-modal-footer>
        <cds-modal-footer-button kind="secondary" data-action="close-modal">Not now</cds-modal-footer-button>
        <cds-modal-footer-button kind="primary" data-action="share-save">${already ? "Open my copy" : "Save to my fleets"}</cds-modal-footer-button>
      </cds-modal-footer>
  </cds-modal>`;
}

function confirmModal(state: AppState): string {
  const m = state.ui.modal;
  if (!m || m.kind !== "confirm") return "";
  // Carbon's modal at its smallest size, with Carbon's danger button when the
  // action destroys something. Cancel sits where the trigger was more likely
  // to be (left), the decision on the right.
  return `
  <cds-modal open size="xs" alert class="cf-modal" data-key="cf-modal">
      <cds-modal-header>
        <cds-modal-close-button></cds-modal-close-button>
        <cds-modal-heading>${escapeHtml(m.title)}</cds-modal-heading>
      </cds-modal-header>
      <cds-modal-body data-modal-primary-focus tabindex="-1"><p class="cf-body">${escapeHtml(m.body)}</p></cds-modal-body>
      <cds-modal-footer>
        <cds-modal-footer-button kind="secondary" data-action="confirm-cancel">Cancel</cds-modal-footer-button>
        <cds-modal-footer-button kind="${m.danger ? "danger" : "primary"}" data-action="confirm-go">${escapeHtml(m.confirmLabel)}</cds-modal-footer-button>
      </cds-modal-footer>
  </cds-modal>`;
}

function optionsModal(state: AppState): string {
  const m = state.ui.modal;
  if (!m || m.kind !== "options") return "";
  const v = pkg.version;
  return `
  <cds-modal open size="sm" class="opt-modal" data-key="opt-modal">
      <cds-modal-header>
        <cds-modal-close-button></cds-modal-close-button>
        <cds-modal-heading>Options</cds-modal-heading>
      </cds-modal-header>
      <cds-modal-body class="opt-body" data-modal-primary-focus tabindex="-1">
        ${/* Audited 1 October 2026 for order, Carbon and truth.
              Order: Sync first, because it decides where everything below it
              lives; then the data actions with the destructive one last; then
              the one display setting; then the version.
              Truth: "Everything you build is saved in this browser only" was
              false for anyone syncing, and "Keep the same fleets on your phone
              and your computer" was a pitch, not a fact - both gone (no
              explainer copy). The status line that stays is a fact about this
              device: how it syncs and, for Discord, as whom. The button says
              "Manage sync" once sync is on; "Sync fleets online" on a device
              already syncing read as an instruction to do it again.
              Carbon: section heads in heading-compact type, sentence case, not
              tracked caps; the sample-factions switch applies the moment it is
              pressed, which Carbon gives to a toggle, not a checkbox. */ ""}
        <section class="opt-section">
          <h3 class="opt-h">Sync</h3>
          ${(() => {
            if (!FleetSync.enabled()) return "";
            const who = FleetSync.discordUser();
            return `<p class="opt-note">${who ? `Signed in with Discord as <strong>${escapeHtml(who.name)}</strong>` : "Syncing with a sync token"}</p>`;
          })()}
          <div class="opt-actions">
            <cds-button has-main-content kind="tertiary" size="lg" class="btn" data-action="open-sync">${FleetSync.enabled() ? "Manage sync" : "Sync fleets online"}${icon("sync", 15).replace("<svg ", '<svg slot="icon" ')}</cds-button>
            ${FleetSync.discordConfigured() && !FleetSync.discordUser()
              ? `<cds-button has-main-content kind="primary" size="lg" class="btn sync-discord-btn" data-action="sync-discord">Sign in with Discord${icon("discord", 16).replace("<svg ", '<svg slot="icon" ')}</cds-button>`
              : ""}
          </div>
        </section>
        <section class="opt-section">
          <h3 class="opt-h">Your data</h3>
          ${
            storageBytes() > 250_000
              ? `<p class="opt-note opt-usage">Fleets, factions and outfits are using about ${Math.round(storageBytes() / 1024)}&nbsp;KB. Uploaded images are stored separately and are not counted here.</p>`
              : ""
          }
          <div class="opt-actions">
            <cds-button has-main-content kind="tertiary" size="lg" class="btn" data-action="export-data">Export a backup${icon("download", 15).replace("<svg ", '<svg slot="icon" ')}</cds-button>
            <span class="file-btn"><cds-button has-main-content kind="tertiary" size="lg" class="btn" tab-index="-1" aria-hidden="true">Import a backup${icon("upload", 15).replace("<svg ", '<svg slot="icon" ')}</cds-button>
              <input class="file-cover" type="file" accept="application/json,.json" data-action="import-data" aria-label="Import a backup file" /></span>
            <cds-button has-main-content kind="danger-tertiary" size="lg" class="btn" data-action="clear-data">Clear all data${icon("trash", 15).replace("<svg ", '<svg slot="icon" ')}</cds-button>
          </div>
        </section>
        <section class="opt-section">
          <h3 class="opt-h">Display</h3>
          <cds-toggle id="tg-example-factions" class="opt-switch" data-action="toggle-example-factions" label-text="Sample custom factions" ${state.settings.exampleFactions ? "toggled" : ""}></cds-toggle>
        </section>
        <section class="opt-section">
          <h3 class="opt-h">About</h3>
          <p class="opt-version">Version ${escapeHtml(v)}</p>
        </section>
      </cds-modal-body>
  </cds-modal>`;
}

// ---------------------------------------------------------------------------
// Fleet Sync: opt-in cross-device sync of the saved-list registry. Engine and
// merge rules live in fleet-sync.ts; this is just the dialog. Busy/error text
// and the join token field are deliberately NOT in AppState - see actions.ts's
// sync-* handlers, which write those two spans directly so an in-flight fetch
// never fights a re-render for the input the user is still typing into. The
// one genuinely stateful step, "you're about to combine N + M fleets, go
// ahead?", DOES live in ui.modal (pendingJoin) because it has to survive a
// render like any other decision the user is asked to make.
// ---------------------------------------------------------------------------

function syncNoteHTML(): string {
  return `<p class="sync-note">It is not an account and has no password. Anyone holding the token can read and change your fleets.</p>`;
}

/* Discord sign-in sits above the token flow because it is the easier of the
 * two: nothing to copy, nothing to type on the second device. The token flow
 * stays for anyone without Discord. */
function syncDiscordHTML(): string {
  if (!FleetSync.discordConfigured()) return "";
  return `
    <section class="opt-section">
      <div class="opt-actions">
        <cds-button has-main-content kind="primary" size="lg" class="btn sync-discord-btn" data-action="sync-discord">Sign in with Discord${icon("discord", 16).replace("<svg ", '<svg slot="icon" ')}</cds-button>
      </div>
      <p class="sync-hint">Sign in on each device and your fleets follow you.</p>
    </section>`;
}

function syncOffHTML(): string {
  return `${syncDiscordHTML()}
    <section class="opt-section">
      <p>A sync token is a phrase. Enter it on another device and the same fleets load there and stay in step.</p>
      ${syncNoteHTML()}
      <div class="opt-actions">
        <cds-button has-main-content kind="primary" size="lg" class="btn" id="sync-generate" data-action="sync-generate">Generate a sync token${icon("sync", 15).replace("<svg ", '<svg slot="icon" ')}</cds-button>
      </div>
    </section>
    <section class="opt-section sync-existing">
      <h3 class="opt-h">Already have one?</h3>
      <div class="sync-join-row">
        <input type="text" id="sync-input" class="sync-input" placeholder="Sync token"
               autocapitalize="none" autocorrect="off" spellcheck="false" aria-label="Sync token" />
        <cds-button has-main-content kind="tertiary" size="lg" class="btn" id="sync-join" data-action="sync-join">Confirm${icon("check", 14).replace("<svg ", '<svg slot="icon" ')}</cds-button>
      </div>
      <p class="sync-status" id="sync-busy" hidden></p>
      <p class="sync-error" id="sync-error" hidden></p>
    </section>`;
}

function syncOnHTML(state: AppState): string {
  const last = FleetSync.lastSync();
  const when = last ? new Date(last).toLocaleString() : "not yet";
  const n = state.lists.length;
  const who = FleetSync.discordUser();
  if (who) {
    const avatar = who.avatar ? `<img class="sync-avatar" src="${escapeHtml(who.avatar)}" alt="" width="32" height="32" />` : icon("discord", 20);
    return `
    <section class="opt-section">
      <p class="sync-discord-who">${avatar} <span>Signed in as <strong>${escapeHtml(who.name)}</strong></span></p>
      <p class="sync-on-state">${n} fleet${n === 1 ? "" : "s"}, last synced ${escapeHtml(when)}.</p>
    </section>
    <section class="opt-section">
      <div class="opt-actions">
        <cds-button has-main-content kind="primary" size="lg" class="btn" id="sync-now" data-action="sync-now">Sync now${icon("sync", 15).replace("<svg ", '<svg slot="icon" ')}</cds-button>
        <cds-button has-main-content kind="tertiary" size="lg" class="btn" id="sync-stop" data-action="sync-stop">Sign out</cds-button>
        <cds-button has-main-content kind="danger-tertiary" size="lg" class="btn" id="sync-delete" data-action="sync-delete">Delete online copy${icon("trash", 14).replace("<svg ", '<svg slot="icon" ')}</cds-button>
      </div>
      <p class="sync-status" id="sync-busy" hidden></p>
      <p class="sync-error" id="sync-error" hidden></p>
    </section>`;
  }
  return `
    <section class="opt-section">
      <p class="sync-on-state"><strong>Syncing is on for this device.</strong>
        ${n} fleet${n === 1 ? "" : "s"}, last synced ${escapeHtml(when)}.</p>
      <h3 class="opt-h">Your sync token</h3>
      <div class="sync-token-row">
        <code class="sync-token" id="sync-token-text">${escapeHtml(FleetSync.token() ?? "")}</code>
        <cds-button has-main-content kind="tertiary" size="lg" class="btn" id="sync-copy" data-action="sync-copy">Copy${icon("duplicate", 14).replace("<svg ", '<svg slot="icon" ')}</cds-button>
      </div>
      <p class="sync-hint">Put this phrase into any device and it will load and sync your current fleets.</p>
      ${syncNoteHTML()}
    </section>
    ${syncDiscordHTML()}
    <section class="opt-section">
      <div class="opt-actions">
        <cds-button has-main-content kind="primary" size="lg" class="btn" id="sync-now" data-action="sync-now">Sync now${icon("sync", 15).replace("<svg ", '<svg slot="icon" ')}</cds-button>
        <cds-button has-main-content kind="tertiary" size="lg" class="btn" id="sync-stop" data-action="sync-stop"
          title="Keeps your fleets on this device and leaves the online copy alone">Stop syncing here</cds-button>
        <cds-button has-main-content kind="danger-tertiary" size="lg" class="btn" id="sync-delete" data-action="sync-delete"
          title="Removes the online copy. Your fleets on this device are kept">Delete online copy${icon("trash", 14).replace("<svg ", '<svg slot="icon" ')}</cds-button>
      </div>
      <p class="sync-status" id="sync-busy" hidden></p>
      <p class="sync-error" id="sync-error" hidden></p>
    </section>`;
}

/** The one moment this dialog IS state-driven: counts are back from
 *  preview() and the user has to say yes before anything is written. */
function syncPendingJoinHTML(p: { token: string; remoteCount: number; localCount: number; exists: boolean }): string {
  const body = !p.exists
    ? `That token has no fleets saved against it yet. Your ${p.localCount} fleet${p.localCount === 1 ? "" : "s"}
       on this device will be uploaded to it.`
    : `That token has ${p.remoteCount} fleet${p.remoteCount === 1 ? "" : "s"}. This device has ${p.localCount}.
       Both sets are kept, giving you ${p.remoteCount + p.localCount} at most (fleets already shared between them
       are not duplicated).`;
  return `
    <section class="opt-section">
      <p>${body}</p>
      ${syncNoteHTML()}
      <p class="sync-status" id="sync-busy" hidden></p>
      <p class="sync-error" id="sync-error" hidden></p>
    </section>`;
}

/** The pendingJoin footer, a sibling of .modal-body like confirmModal's -
 *  nesting it INSIDE the body (which already has its own 20px padding) would
 *  double the inset and put the border-top in the wrong place. */
function syncPendingJoinFooter(p: { token: string; exists: boolean }): string {
  return `
  <cds-modal-footer>
    <cds-modal-footer-button kind="secondary" data-action="sync-join-cancel">Cancel</cds-modal-footer-button>
    <cds-modal-footer-button kind="primary" data-action="sync-join-confirmed" data-token="${escapeHtml(p.token)}">${p.exists ? "Combine fleets" : "Start syncing"}</cds-modal-footer-button>
  </cds-modal-footer>`;
}

function syncModal(state: AppState): string {
  const m = state.ui.modal;
  if (!m || m.kind !== "sync") return "";
  const body = !FleetSync.supported()
    ? `<p class="opt-note">This browser cannot sync fleets online.</p>`
    : m.pendingJoin
      ? syncPendingJoinHTML(m.pendingJoin)
      : FleetSync.enabled()
        ? syncOnHTML(state)
        : syncOffHTML();
  const footer = m.pendingJoin && FleetSync.supported() ? syncPendingJoinFooter(m.pendingJoin) : "";
  return `
  <cds-modal open size="sm" class="opt-modal" data-key="sync-modal">
      <cds-modal-header>
        <cds-modal-close-button></cds-modal-close-button>
        <cds-modal-heading>Sync your fleets</cds-modal-heading>
      </cds-modal-header>
      <cds-modal-body class="opt-body" data-modal-primary-focus tabindex="-1">${body}</cds-modal-body>
      ${footer}
  </cds-modal>`;
}

// ---------------------------------------------------------------------------
// Learn to Play: a short guided explainer that hands you a ready-made fleet,
// walks the round structure with a looping demo, then drops you into Play Mode.
// ---------------------------------------------------------------------------

// The walkthrough. Five pages, and the four phases live as accordions INSIDE
// "The round" rather than as four more pages after it.
//
// They used to be both, which is what made the tutorial repeat itself: "The
// round" listed all four phases with their summary text, then listed all four
// again as links, and then each phase got its own page that opened by repeating
// that same name and summary a third time. Reading it straight through you met
// the words "Command Phase" three times before learning anything about it. Now
// each phase is stated exactly once, in one accordion that carries its summary
// in the header and everything else in the body.
interface LearnStep {
  label: string;
  /** Renders the four phase accordions, and gets sub-anchors in the progress nav. */
  phases?: boolean;
}
// Battle is deliberately NOT in here. It was a fifth page whose entire content
// was a heading and a button that did the thing the page was named after, so
// reaching the battle took two clicks where one would do. It is an action in the
// progress rail now, and the last page's Next button launches directly.
// "The table" (setup, blockading, scoring) folds into Mission: it IS the mission
// briefing, and splitting it across two steps made the player page back and forth
// between the objective and the board it is scored on.
const LEARN_STEPS: LearnStep[] = [
  { label: "Mission" },
  { label: "Your fleet" },
  { label: "The round", phases: true },
];

/** "Command Phase" -> "command". The anchor in #/learn/3/command. */
const phaseSlug = (name: string): string => name.replace(/ Phase$/, "").toLowerCase();

function learnCounts(): Map<string, number> {
  // Combat Simulator fleet composition (Basic Training p.60).
  return new Map([
    ["heavy-cruiser", 1],
    ["frigate", 1],
    ["corvette", 3],
    ["gunship", 3],
    ["light-utility-ship", 3],
    ["fighter-wing", 3],
    ["bomber-wing", 3],
  ]);
}

function learnFleetTable(): string {
  const counts = learnCounts();
  const order = ["heavy-cruiser", "frigate", "corvette", "gunship", "light-utility-ship", "fighter-wing", "bomber-wing"];
  const byId = new Map(TRAINING_FLEET.ships.map((s) => [s.id, s]));
  const rows = order
    .map((id) => {
      const s = byId.get(id);
      if (!s) return "";
      const weap = (arc: "PRI" | "AUX", ws: Weapon[]) =>
        ws.map((w) => `<span class="lf-arc lf-arc-${arc.toLowerCase()}">${arc}</span> ${escapeHtml(w.name)} ${w.count}${w.die}`).join("<br>");
      const cells = [
        [...s.primary.length ? [weap("PRI", s.primary)] : []],
        [...s.auxiliary.length ? [weap("AUX", s.auxiliary)] : []],
      ]
        .flat()
        .join("<br>");
      return `<tr>
        <td class="lf-qty" data-label="Qty">${counts.get(id) ?? 1}</td>
        <td class="lf-ship">${escapeHtml(s.name)}</td>
        <td data-label="Mass">${s.mass}</td><td data-label="Thrust">${s.thrust}"</td><td data-label="Sil">${s.silhouette}</td><td data-label="Shields">${s.shields}</td>
        <td class="lf-weap" data-label="Weapons">${cells || (s.utilityBays ? "Utility bays" : "&mdash;")}</td>
      </tr>`;
    })
    .join("");
  return `<div class="lf-table-wrap"><table class="lf-table">
    <thead><tr><th>Qty</th><th>Ship</th>
      ${(
        [
          ["stat-mass", "Mass"],
          ["stat-thrust", "Thrust"],
          ["stat-silhouette", "Sil"],
          ["stat-shields", "Shields"],
        ] as const
      )
        // Symbol AND word in the header, in the stat's own colour, so the
        // reader meets each glyph here attached to its name before running
        // into it bare in a rule further down the walkthrough.
        .map(([ico, label]) => `<th><span class="lf-h">${icon(ico, 14, `stat-ico stat-ico-${ico.replace("stat-", "")}`)}${label}</span></th>`)
        .join("")}
      <th>Weapons</th></tr></thead>
    <tbody>${rows}</tbody>
  </table></div>`;
}

// A short, endlessly looping SVG: a ship advances, then its firing cone sweeps
// out and a target flashes. Pure CSS keyframes (see .learn-demo in style.css),
// so it plays on its own timeline and honours reduced-motion.
function learnActivationDemo(): string {
  return `
  <svg class="learn-demo" viewBox="0 0 320 150" role="img" aria-label="A ship moves forward, then fires its weapons at a target within its firing arc">
    <line class="ld-track" x1="46" y1="75" x2="150" y2="75" stroke-dasharray="4 4"/>
    <circle class="ld-target" cx="250" cy="75" r="11"/>
    <g class="ld-unit">
      <path class="ld-cone" d="M0 0 L104 -38 A110 110 0 0 1 104 38 Z"/>
      <path class="ld-ship" d="M12 0 L-9 9 L-3 0 L-9 -9 Z"/>
    </g>
    <text x="46" y="128" class="ld-label">1. MOVE up to Thrust</text>
    <text x="196" y="128" class="ld-label">2. SHOOT within arc</text>
  </svg>`;
}

function learnClassicView(state: AppState): string {
  const step = state.route.view === "learn-classic" ? state.route.step : 0;
  const anchor = state.route.view === "learn-classic" ? state.route.anchor : undefined;

  // Two rows, not one. The phase links used to live inside step 4's chip, which
  // made that one chip as wide as four links and shoved "Battle" out to the far
  // edge with a dead span between them. They are their own row now: the main
  // track of five steps on top, the four phases of step 4 underneath it.
  const chips = LEARN_STEPS.map(
    (s2, i) =>
      `<a class="learn-dot ${i === step ? "on" : ""} ${i < step ? "done" : ""}" href="#/learn-classic${i > 0 ? "/" + i : ""}"><span class="learn-dot-n">${i + 1}</span><span class="learn-dot-l">${escapeHtml(s2.label)}</span></a>`,
  )
    .concat([
      `<button class="learn-dot learn-dot-go" data-action="learn-launch"><span class="learn-dot-n">${LEARN_STEPS.length + 1}</span><span class="learn-dot-l">Battle</span></button>`,
    ])
    .join("");

  const phaseStep = LEARN_STEPS.findIndex((s2) => s2.phases);
  const subs = ROUND_PHASES.map((p2) => {
    const slug = phaseSlug(p2.name);
    const on = phaseStep === step && anchor === slug;
    return `<a class="learn-dot is-sub ${on ? "on" : ""}" href="#/learn-classic/${phaseStep}/${slug}"><span class="learn-dot-l">${escapeHtml(p2.name.replace(" Phase", ""))}</span></a>`;
  }).join("");
  // The phase row belongs to step 4, so it starts under step 4. Invisible copies
  // of the chips before it reserve exactly their width (same markup, same font),
  // which aligns the row to that chip's left edge without hard-coding a pixel
  // offset that would drift with the labels. Dropped on narrow screens, where the
  // rail wraps and there is no column to line up with.
  const subGhosts = LEARN_STEPS.slice(0, phaseStep)
    .map(
      (s2, i) =>
        `<span class="learn-dot learn-dot-ghost" aria-hidden="true"><span class="learn-dot-n">${i + 1}</span><span class="learn-dot-l">${escapeHtml(s2.label)}</span></span>`,
    )
    .join("");
  const progress = `<div class="learn-rail">${chips}</div><div class="learn-dot-subs">${subGhosts}<span class="learn-subs-tag">Step ${phaseStep + 1}</span>${subs}</div>`;

  // Rules text on these pages comes from TRAINING_GUIDES (transcribed from the
  // Combat Simulator scenario) and ROUND_PHASES / ACTIVATION_STEPS (transcribed
  // from the Quick Reference). Nothing here is a summary written from memory -
  // the previous scoring bullets were, and they both softened the Blockading
  // rule and dropped the end-of-game HVP scoring entirely.
  const cs = TRAINING_GUIDES["combat-simulator"];
  const csStep = (title: string) => cs?.steps.find((x) => x.title === title);
  const bullets = (b: GuideStep | undefined, match?: RegExp) =>
    (b?.points ?? [])
      .filter((t) => !match || match.test(t))
      .map((t) => `<li>${ruleText(t)}</li>`)
      .join("");

  // One activation step: its name, its Quick Reference line, its diagram and its
  // rules, in that order, in one block.
  //
  // These used to be listed as a numbered <ol> of all three steps and THEN
  // explained further down, with the diagrams floating between the two - so the
  // movement diagram sat under a list item about the Action Step, and Passive
  // Attacks was written out twice. The animation for a step belongs under that
  // step's heading and nowhere else.
  const activationStep = (i: number, body: string) => {
    const a = ACTIVATION_STEPS[i]!;
    return `<section class="learn-step">
      <h3 class="learn-step-h"><span class="learn-step-n">${i + 1}</span>${escapeHtml(a.name)}</h3>
      <p class="learn-note">${ruleText(a.text)}</p>
      ${body}
    </section>`;
  };

  // One phase, stated once. The name and the Quick Reference summary live in the
  // header, the detail in the body, and nothing repeats either of them. Opening
  // is driven by the URL, so #/learn-classic/3/tactical is a real, shareable link to the
  // Tactical Phase rather than a scroll position.
  const phaseAccordion = (i: number, body: string) => {
    const ph = ROUND_PHASES[i]!;
    const slug = phaseSlug(ph.name);
    const open = anchor ? anchor === slug : i === 0;
    return `<details class="learn-acc" id="phase-${slug}" ${open ? "open" : ""}>
      <summary class="learn-acc-head">
        <span class="learn-acc-n">${i + 1}</span>
        <span class="learn-acc-text">
          <span class="learn-acc-title">${escapeHtml(ph.name)}</span>
          <span class="learn-acc-lede">${ruleText(ph.text)}</span>
        </span>
        ${icon("chevronRight", 17, "learn-acc-chev")}
      </summary>
      <div class="learn-acc-body">${body}</div>
    </details>`;
  };

  const screens = [
    // 0 - Mission brief, and the table it is fought and scored on: the scenario's
    // own introduction, setup, blockading and victory points, all verbatim.
    `<div class="learn-screen">
      <h1 class="learn-title">Your first battle</h1>
      <p class="learn-lede">${ruleText(cs?.intro ?? "")}</p>
      <h2 class="learn-sub">Setup</h2>
      <p class="learn-note">${ruleText(csStep("Setup")?.text ?? "")}</p>
      ${learnDiagram("deployment")}
      <h2 class="learn-sub">Blockading</h2>
      <ul class="learn-rules">${bullets(csStep("Special rules"), /^Blockading/)}</ul>
      <h2 class="learn-sub">Victory points</h2>
      <p class="learn-note">In <b>this tutorial mission</b>, this is the scoring. Every mission and game type has its own scoring, though &mdash; always read the mission.</p>
      <ul class="learn-rules">${bullets(csStep("Victory points"))}</ul>
      <p class="learn-note">${ruleText(csStep("Game end and victory")?.text ?? "")}</p>
    </div>`,
    // 1 - Your fleet
    `<div class="learn-screen">
      <h1 class="learn-title">The Training Fleet</h1>
      <p class="learn-lede">This is a sample fleet that can be used in the tutorials.</p>
      ${learnFleetTable()}
      <div class="learn-stat-defs">
        <p><b>Mass</b> ${icon("stat-mass", 15, "stat-ico stat-ico-mass")} is a broad measure of the size and bulk of a ship. Throughout the rules, when you see the icon ${icon("stat-mass", 15, "stat-ico stat-ico-mass")}, replace that with the value of the Mass of the unit&rsquo;s ship class. If a rule refers to the Combined Mass of ships, sum the ${icon("stat-mass", 15, "stat-ico stat-ico-mass")} of all the related individual ships to form a total.</p>
        <p><b>Thrust</b> ${icon("stat-thrust", 15, "stat-ico stat-ico-thrust")} is the maximum number of inches this ship can travel in a single move.</p>
        <p><b>Silhouette</b> ${icon("stat-silhouette", 15, "stat-ico stat-ico-silhouette")} represents both the physical size of the ship as well as the brightness of its energy signature. The larger and &lsquo;louder&rsquo; the ship, the easier it is for enemy vessels to track, target and hit it, but the more punishment it can withstand. A ship&rsquo;s Silhouette value is the highest roll on any attack die that will be considered a hit. Each ship enters play with Hull Points (HP) equal to its Silhouette. A ship&rsquo;s HP value is the number of damage tokens required to remove the ship from play.</p>
        <p><b>Shields</b> ${icon("stat-shields", 15, "stat-ico stat-ico-shields")} &mdash; most larger ships are equipped with kinetic field generators, used to absorb and disperse the energy of incoming attacks. A ship&rsquo;s Shields value indicates the strength and sophistication of the defensive shields it possesses. A ship&rsquo;s Shields value determines the highest die roll that counts as a successful saving throw when defending against attacks.</p>
        <p><b>Weapons</b> &mdash; the weapons this ship is carrying and in what quantity. Ships may have Primary and/or Auxiliary weapon systems. Weapon systems have a Range (Minimum and Maximum), a number and type of Attack Dice, and a damage value.</p>
      </div>
    </div>`,
    // 2 - The round. Four accordions, one per phase, each stated exactly once.
    `<div class="learn-screen">
      <h1 class="learn-title">The round</h1>
      <p class="learn-lede">Four rounds, each running the same four phases in the same order.</p>
      <div class="learn-accs">
        ${phaseAccordion(
          0,
          `${learnDiagram("command")}
           <h3 class="learn-sub">Gain CMD tokens</h3>
           <p class="learn-note">You gain a number of CMD tokens determined by your faction (if you are using the Training Fleet, you gain 7 CMD tokens). Unspent CMD tokens are discarded at the end of the round.</p>
           <h3 class="learn-sub">Seize Initiative</h3>
           <p class="learn-note">All players make an Initiative Check. Roll a number of D6 equal to your faction&rsquo;s Initiative value. Each roll of a 2 or 3 counts as one success; each roll of a 1 counts as two successes. (This is equivalent to rolling to hit against a unit with Silhouette 3, if that helps you remember this mechanic.)</p>
           <p class="learn-note">The player that rolls the most successes wins the Initiative Check and chooses which player has the Initiative for this round. If two or more players are tied, the tied players sum their dice values: the player with the lowest sum wins the Initiative Check. If still tied, the tied player clockwise from the last player to have Initiative wins the Initiative Check.</p>
           <p class="learn-note">The player(s) that didn&rsquo;t win the Initiative Check receive 1 additional CMD token each.</p>
           <ul class="learn-rules">${bullets(csStep("Special rules"), /^Initiative Checks/)}</ul>`,
        )}
        ${phaseAccordion(
          1,
          `${learnDiagram("jump")}
           <p class="learn-note">The units in your Fleet start the game in Reserve and must be jumped into the combat zone via jump point during the Jump Phase.</p>
           <p class="learn-note">In the Jump Phase, players take turns, clockwise from the player with Initiative. On your turn, you do one of the following:</p>
           <ul class="learn-rules">
             <li><b>Open a Jump Point:</b> Take a jump point from the supply and place it into play, anywhere you like.</li>
             <li><b>Jump In:</b> Deploy a unit from Reserve.</li>
             <li><b>Pass:</b> You take no further turns during this Jump Phase.</li>
           </ul>
           <p class="learn-note">Once all players have passed, the Jump Phase ends.</p>
           <ul class="learn-rules">${bullets(csStep("Special rules"), /^Rapid Ingress/)}</ul>

           <h3 class="learn-sub">Jump Points</h3>
           <p class="learn-note">A Jump Point is represented on the tabletop by a token approximately 1" in diameter. You could use a gaming gem, a coin or a token. All measurements to and from jump points are from its centrepoint, so the exact size isn&rsquo;t important.</p>
           <p class="learn-note">The number of Jump Points you start the game with is determined by the era of play, and sometimes by the mission.</p>

           <h3 class="learn-sub">Jump Strain</h3>
           <p class="learn-note">Due to gravitational strains, the complexities of &phi;-space calculations, and the time required to recharge the &phi;-fold drives: each unit can only &lsquo;jump&rsquo; once per round. This means that, for example, a unit that Jumped In this round cannot Jump Hop or Jump Out later in the same round.</p>

           <h3 class="learn-sub">Opening a Jump Point</h3>
           <p class="learn-note">During the Jump Phase, you can use your turn to open a new Jump Point, if you have any remaining in your supply. Take a Jump Point from your supply, and place it into play, anywhere outside of 9" from a planetoid.</p>

           <h3 class="learn-sub">Leaving by jump</h3>
           <ul class="learn-rules">
             <li>Jump Hop: if all ships are within 6" of a friendly Jump Point, remove them and set up within 6" of a friendly Jump Point in another Sector.</li>
             <li>Jump Out: if all ships are within 6" of a friendly Jump Point, remove them to your Reserves.</li>
             <li>Both count as the unit&rsquo;s one jump for the round, and both discard its Activated token.</li>
           </ul>`,
        )}
        ${phaseAccordion(
          2,
          `<p class="learn-note">In the Tactical Phase, players take turns to activate battlegroups, clockwise from the player with Initiative.</p>
           <p class="learn-note">On your turn, you Drag to Select a battlegroup and activate the units in that battlegroup.</p>
           <h3 class="learn-sub">Drag to Select</h3>
           <p class="learn-note">When you Drag to Select a battlegroup:</p>
           <ol class="learn-rules learn-rules-num">
             <li>Select a friendly unactivated unit to be the lead unit.</li>
             <li>Select any number of other friendly unactivated units at least partially within 6" of the lead unit. The Combined Mass of selected units must be 10 or less.</li>
             <li>Activate the units in that Battlegroup.</li>
             <li>After a unit activates, give it an &lsquo;Activated&rsquo; token. Once you have finished activating all the units in that battlegroup, the battlegroup is deselected, and you pass play to the next player clockwise.</li>
             <li>Once all in-play units have activated, the Tactical Phase ends.</li>
           </ol>
           ${learnDiagram("drag-select")}
           <p class="learn-note">Then every unit in the battlegroup works through three steps, finishing each step before the next one starts.</p>
           ${activationStep(
             0,
             `${learnDiagram("movement")}
              <p class="learn-fn">A single pivot of more than 90&deg; costs this unit its Primary attacks for the activation (Inertial Strain). A unit that moved under 3" and did not jump becomes an Easy Target: enemies re-roll attack dice against it.</p>
              <h4 class="learn-sub-min">Doubling your move <span class="learn-optional">Optional</span></h4>
              <p class="learn-note">Spend 1 CMD on <b>Power to Engines</b> at the start of a unit&rsquo;s movement step and it takes the whole step twice &mdash; pivot and move, then pivot and move again. It is the only way a ship covers more than its Thrust in one activation.</p>
              ${learnDiagram("double-move")}`,
           )}
           ${activationStep(
             1,
             `${learnDiagram("passive")}
              <p class="learn-note">After moving the units in the battlegroup, there is a Passive Attacks step. Every passive enemy unit that has one or more active units in range and arc of fire of their auxiliary weapons may attack once with their auxiliary weapons, targeting only active units.</p>
              <p class="learn-note">A unit can only make passive attacks once during this battlegroup&rsquo;s activation. It can make further passive attacks in later activations.</p>
              <p class="learn-note">If you have three or more players, the passive players make attacks in turns in a clockwise direction, beginning with the player to the left of the active player.</p>`,
           )}
           ${activationStep(2, learnDiagram("action"))}
           <p class="learn-note">Give each activated unit an Activated token. The phase ends when all units have activated.</p>`,
        )}
        ${phaseAccordion(
          3,
          `<p class="learn-note">In the End Phase:</p>
           <ol class="learn-rules learn-rules-num">
             <li>Check the scoring conditions on contracts or missions.</li>
             <li>Clear all &lsquo;Activated&rsquo; tokens.</li>
             <li>Resolve any other &lsquo;End Phase&rsquo; game effects.</li>
             <li>Discard all unused CMD tokens.</li>
             <li>Begin a new Round.</li>
           </ol>
           <h3 class="learn-sub">Score</h3>
           <p class="learn-note">In <b>this tutorial mission</b>, this is the scoring. Every mission and game type has its own scoring, though &mdash; always read the mission.</p>
           <ul class="learn-rules">${bullets(csStep("Victory points"))}</ul>
           <p class="learn-note">${ruleText(csStep("Game end and victory")?.text ?? "")}</p>`,
        )}
      </div>
    </div>`,
  ];

  const atEnd = step >= LEARN_STEPS.length - 1;
  const backHref = step > 0 ? `#/learn-classic${step - 1 > 0 ? "/" + (step - 1) : ""}` : "#/";
  const backLabel = step > 0 ? `${icon("chevronRight", 16, "flip-x")} Back` : `${icon("home", 16)} Home`;
  // At the end, Next becomes the launch itself rather than a link to a page whose
  // only job was to hold the same button.
  const nav = `
    <div class="learn-nav">
      <a class="learn-btn learn-btn-back" href="${backHref}">${backLabel}</a>
      <a class="learn-btn learn-btn-ref" href="${appUrl("ABS-2E-Quick-Reference.pdf")}" target="_blank" rel="noopener">${icon("scroll", 16)} Quick Reference (PDF)</a>
      ${
        atEnd
          ? `<button class="learn-btn learn-btn-next" data-action="learn-launch">${icon("flag", 16)} Start the battle</button>`
          : `<a class="learn-btn learn-btn-next" href="#/learn-classic/${step + 1}">Next ${icon("chevronRight", 16)}</a>`
      }
    </div>`;

  // data-learn-step changes on every page turn, so morphing swaps the node
  // rather than patching it in place - which is what lets the entrance
  // animation re-run instead of firing once and never again.
  return `
  ${topbar()}
  <main class="learn-main">
    <nav class="learn-progress" aria-label="Tutorial progress">${progress}</nav>
    <div class="learn-stage" data-learn-step="${step}${anchor ? "-" + escapeHtml(anchor) : ""}">${screens[step] ?? screens[0]}</div>
    ${nav}
  </main>
  ${footer()}`;
}

// The unified emblem picker (Option B): a single "Choose emblem" button in the
// builder, foundry, and solo opens this one modal. The Library / Upload
// tabs and Random / Remove actions dispatch to the existing per-context emblem
// actions, which resolve their own target (active list / faction / outfit), so
// the modal only needs to know which target it's editing to pick action names.
function emblemModal(state: AppState): string {
  const m = state.ui.modal;
  if (!m || m.kind !== "emblem") return "";

  interface Cfg {
    fields: EmblemFields;
    currentLib?: string;
    hasImage: boolean;
    libA: string;
    upA: string;
    rndA: string;
    clrA: string;
  }
  let cfg: Cfg | undefined;
  if (m.target === "list") {
    const l = activeList(state);
    if (l)
      cfg = {
        fields: l,
        currentLib: l.emblemLib,
        hasImage: Boolean(l.emblemImage || l.emblemLib),
        libA: "set-emblem-lib",
        upA: "emblem-upload",
        rndA: "random-emblem",
        clrA: "clear-emblem-image",
      };
  } else if (m.target === "faction") {
    const fid = state.route.view === "foundry" ? state.route.factionId : undefined;
    const f = fid ? state.customFactions.find((x) => x.id === fid) : undefined;
    if (f)
      cfg = {
        fields: { emblem: "delta", ...f },
        currentLib: f.emblemLib,
        hasImage: Boolean(f.emblemImage || f.emblemLib),
        libA: "cf-set-lib",
        upA: "cf-emblem-upload",
        rndA: "cf-random-emblem",
        clrA: "cf-clear-emblem",
      };
  } else if (m.target === "new-outfit") {
    // The outfit being started in the dialog. It has no id and is not in
    // `outfits` yet, so it is read off ui.newOutfit - otherwise identical.
    const d = state.ui.newOutfit;
    if (d)
      cfg = {
        fields: d,
        currentLib: d.emblemLib,
        hasImage: Boolean(d.emblemImage || d.emblemLib),
        libA: "no-set-lib",
        upA: "no-emblem-upload",
        rndA: "no-random-emblem",
        clrA: "no-clear-emblem",
      };
  } else if (m.target === "ship") {
    // Ship art in Custom Rules: the same library, upload and crop as every
    // emblem (Jet, 1 October 2026: "should use the same picker setup and
    // libraries"). A library pick is kept as "lib:<id>", an upload as its
    // image-store reference; shipArtSrc resolves either.
    const fid = state.route.view === "foundry" ? state.route.factionId : undefined;
    const f = fid ? state.customFactions.find((x) => x.id === fid) : undefined;
    const sh = f && m.ship !== undefined ? f.ships[m.ship] : undefined;
    if (sh)
      cfg = {
        fields: {
          emblem: "delta",
          emblemImage: sh.image && !sh.image.startsWith("lib:") ? sh.image : undefined,
          emblemLib: sh.image?.startsWith("lib:") ? sh.image.slice(4) : undefined,
        },
        currentLib: sh.image?.startsWith("lib:") ? sh.image.slice(4) : undefined,
        hasImage: Boolean(sh.image),
        libA: "cf-ship-set-lib",
        upA: "cf-ship-image-upload",
        rndA: "cf-ship-random-art",
        clrA: "cf-ship-image-clear",
      };
  } else {
    const o = activeOutfit(state);
    if (o)
      cfg = {
        fields: o,
        currentLib: o.emblemLib,
        hasImage: Boolean(o.emblemImage || o.emblemLib),
        libA: "outfit-set-lib",
        upA: "outfit-emblem-upload",
        rndA: "outfit-random-emblem",
        clrA: "outfit-clear-emblem",
      };
  }
  if (!cfg) return "";

  // Two tabs, Library and Upload. Colour used to be a third tab, then a row of
  // controls under the grid; both went with tinting itself, so there is no
  // colour to pick anywhere now. The grid's selected tile is the preview.
  const tabDefs: Array<[string, string]> = [["library", "Library"], ["upload", "Upload"]];
  const tab = tabDefs.some(([id]) => id === m.tab) ? m.tab : "library";
  const tabBtns = tabDefs
    .map(
      ([id, label]) =>
        `<button class="em-tab ${tab === id ? "on" : ""}" role="tab" aria-selected="${tab === id}" data-action="emblem-modal-tab" data-tab="${id}">${escapeHtml(label)}</button>`,
    )
    .join("");

  // No folder chips. Twelve of them wrapped to two rows on a desktop and five on
  // a phone, which cost the grid more height than the filter ever saved anybody
  // scrolling - and the search box below already reaches every mark by what it
  // depicts, folder or not. The grid is one list of everything now.

  // The uploaded image, if the current mark IS one. Only an upload can be shown
  // back at full size here; a library sigil is a URL the grid already displays.
  const uploaded = imageSrc(cfg.fields.emblemImage);

  /*
   * The file input, rendered exactly once per open picker.
   *
   * It used to be permanently `hidden` with a <button> forwarding clicks to it,
   * because a hidden input is out of the tab order and there was otherwise no
   * keyboard route to the file dialog. On the Upload tab it is now a real input
   * stretched invisibly across the whole drop box instead: the box is clickable
   * because the input IS the box, and the input keeps its own focus ring, its
   * own Enter/Space handling and its place in the tab order for free.
   *
   * On the Library tab it stays in the markup, hidden. Nothing clicks it there
   * - it is what a drop or a paste anywhere on the picker is placed through
   * (see wireImageDrops), so dragging a badge onto the dialog works whichever
   * tab you happen to have open.
   */
  const fileInput = (hidden: boolean): string =>
    `<input id="emblem-upload-input" class="file-cover" type="file" accept="image/*" data-action="${cfg.upA}" aria-label="Choose an image to upload"${hidden ? " hidden" : ""} />`;

  const body =
    tab === "upload"
      ? `<div class="em-upload">
           ${
             uploaded
               ? `<figure class="em-current">
                    <img src="${uploaded}" alt="The image currently in use" />
                    <figcaption>In use now. Drop another to replace it.</figcaption>
                  </figure>`
               : ""
           }
           <label class="em-drop" data-drop>
             ${fileInput(false)}
             <span class="em-drop-cue">
               ${icon("upload", 26)}
               <span class="em-drop-head">Upload image</span>
             </span>
           </label>
         </div>`
      : `${fileInput(true)}
         <input id="emblem-lib-search" class="em-search" type="search" placeholder="Search sigils: try skull, wings, money" value="${escapeHtml(m.libQuery ?? "")}" data-action="emblem-lib-search" aria-label="Search sigils" />
         <div class="em-scroll">${
           // Typing searches the whole library; with no search the picker shows
           // its three random marks until Show All is pressed.
           m.libAll || queryTerms(m.libQuery).length
             ? iconLibraryGrid(cfg.libA, cfg.currentLib, m.libQuery, m.libShown ?? LIB_PAGE)
             : iconPickGrid(cfg.libA, cfg.currentLib, m.libPicks ?? [])
         }</div>`;

  // A Carbon modal since October 2026: pinned Done, full screen on a phone,
  // Back and the X close it like every other dialog. Drag-and-drop still
  // lands anywhere in the body (data-drop).
  return `
  <cds-modal open size="md" class="em-modal" data-key="em-modal">
    <cds-modal-header>
      <cds-modal-close-button></cds-modal-close-button>
      <cds-modal-heading>${m.target === "ship" ? "Choose ship art" : "Choose an emblem"}</cds-modal-heading>
    </cds-modal-header>
    <cds-modal-body data-modal-primary-focus tabindex="-1" data-drop>
      <div class="em-tabs" role="tablist">${tabBtns}</div>
      <div class="em-body">${body}</div>
    </cds-modal-body>
    ${/* has-three-buttons is the attribute Carbon sets on itself for a
          three-button footer (25% each, right-aligned). It has to be in the
          markup: morph removes attributes the new markup lacks, so the first
          repaint after opening (pressing Remove, for one) stripped it and the
          footer jumped to a different layout. */ ""}
    <cds-modal-footer has-three-buttons>
      <cds-modal-footer-button kind="ghost" data-action="${cfg.rndA}">Random</cds-modal-footer-button>
      ${/* Always present, disabled when there is nothing to remove. It used to
            appear only with a mark chosen, so pressing it took it away: the
            footer went from three buttons to two and Random and Done slid and
            widened under the thumb (283px to 424px), Done landing where Remove
            had been. Jet: "clicking remove does some fucky shit". */ ""}
      <cds-modal-footer-button kind="danger-ghost" data-action="${cfg.clrA}" ${cfg.hasImage ? "" : "disabled"}>Remove</cds-modal-footer-button>
      <cds-modal-footer-button kind="primary" data-action="close-modal">Done</cds-modal-footer-button>
    </cds-modal-footer>
  </cds-modal>`;
}

/**
 * The crop step, between choosing an image and storing it.
 *
 * The <div> the cropper builds into carries data-morph-skip, because the
 * cropper owns those nodes and holds references to them - a repaint from any
 * other corner of the app would otherwise delete the crop box mid-drag. See
 * morphNode. Everything outside that one container is ordinary rendered markup
 * and repaints as usual.
 *
 * It is its own modal layer rather than a tab inside the emblem picker, because
 * ship art has no picker to be a tab of: the Foundry's tiles open this directly.
 */
function cropModal(state: AppState): string {
  const c = state.ui.crop;
  if (!c) return "";
  // A Carbon modal since October 2026. The homemade one put Use this image
  // below the fold on a phone held sideways (342px tall): the stage took 56% of
  // the height and the button row came after it. Carbon pins its footer, and
  // the stage is sized from the screen height so the picture shrinks instead.
  return `
  <cds-modal open size="md" class="crop-modal" data-key="crop-modal" prevent-close-on-click-outside>
    <cds-modal-header>
      <cds-modal-close-button></cds-modal-close-button>
      <cds-modal-heading>${c.round ? "Frame the emblem" : "Frame the art"}</cds-modal-heading>
    </cds-modal-header>
    <cds-modal-body data-modal-primary-focus tabindex="-1">
      <!-- Owned by Cropper.js from here down: see mountCropper in main.ts. -->
      <div class="crop-stage ${c.round ? "is-round" : ""}" data-morph-skip data-crop-stage data-src="${c.src}" data-aspect="${c.outW / c.outH}"></div>
      <div class="crop-tools">
        <cds-button kind="ghost" size="sm" data-action="crop-rotate">Rotate</cds-button>
        <cds-button kind="ghost" size="sm" data-action="crop-reset">Reset</cds-button>
      </div>
    </cds-modal-body>
    <cds-modal-footer>
      <cds-modal-footer-button kind="secondary" data-action="crop-cancel">Cancel</cds-modal-footer-button>
      <cds-modal-footer-button kind="primary" data-action="crop-apply">Use this image</cds-modal-footer-button>
    </cds-modal-footer>
  </cds-modal>`;
}

export function render(state: AppState): string {
  const body = (() => {
    switch (state.route.view) {
      case "home":
        return homeView(state);
      case "fleets":
        return fleetsView(state);
      case "builder":
        return builderView(state);
      case "print":
        return printView(state);
      case "print-outfit":
        return outfitPrintView(state);
      case "foundry":
        return state.route.factionId ? foundryEditView(state, state.route.factionId) : foundryListView(state);
      case "solo":
        return `${topbar()}${soloListView(state)}${toast(state)}${footer()}`;
      case "solo-outfit":
        return `${topbar()}${soloOutfitView(state)}${toast(state)}${footer()}`;
      case "ships":
        return shipsView(state);
      // The miniature shops, flat on a page of their own. The same tiles sit
      // folded on the End Phase page; spaceshipGroups() in learn.ts is both.
      case "spaceships":
        return `${topbar()}<main class="spaceships-main"><h1 class="page-title">Where to Get Spaceships</h1>${spaceshipGroups("h2")}</main>${toast(state)}${footer()}`;
      case "play":
        return playView(state);
      // Two routes, one view: #/learn is the front of the game, #/rules is the
      // round phase by phase. See LearnGroup in learn.ts.
      case "learn":
      case "rules":
        // The WarLore footer only on the landing page: Jet, 2026-12-11.
        return `${topbar()}${learnView(state)}${toast(state)}${isLearnLanding(state) ? footer() : ""}`;
      // Archived. Unlinked from the app since the Learn to Play rewrite, but
      // still routed so that old shared links keep working. See state.ts.
      case "learn-classic":
        return learnClassicView(state);
    }
  })();
  // The cropper renders last: it opens OVER the emblem picker that launched it,
  // and hands back to it on cancel.
  return `${body}${optionsModal(state)}${syncModal(state)}${shipEditModal(state)}${emblemModal(state)}${newOutfitModal(state)}${logGameModal(state)}${confirmModal(state)}${shareModal(state)}${cropModal(state)}${hintPopover(state)}`;
}
