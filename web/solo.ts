// Junkspace solo mode: outfit builder, the Blip bag and the rules you play the
// automated enemy from, and the debt campaign. Renders from AppState like the rest
// of the app; actions.ts owns the event handling.

import { PILOT_CLASSES, type PilotClass, type ShipClass } from "../src/types.ts";
import { imageSrc } from "./image-store.ts";
import {
  JUNKSPACE_SHIPS,
  OUTFIT_BUDGET_K,
  OUTFIT_MAX_SHIPS,
  STARTING_DEBT_K,
  DEBT_CLEAR_GAMES,
  HARD_DEBT_K,
  HARD_CLEAR_GAMES,
  PILOT_PERKS,
  startingAlertLevel,
  LONG_RANGE_SCANNERS_TEXT,
  LONG_RANGE_SCAN_TEXT,
} from "../src/data/junkspace.ts";
import {
  type RuleEntry,
  REVEALING_BLIPS,
  AMBUSH,
  BLIP_REACTIONS,
  GLITCH_INTRO,
  GLITCH_TABLE,
  GLITCH_RULES,
  HOSTILE_BEHAVIOUR,
  RANDOM_BEHAVIOUR_INTRO,
  RANDOM_BEHAVIOUR_TABLE,
  RANDOM_BEHAVIOUR_AFTER,
  ROUTINES,
  HOSTILES_NOTE,
  ACTIVATING_HOSTILES,
  HOSTILE_PASSIVE_ATTACKS,
} from "../src/data/junkspace-hostiles.ts";

// Each pilot class's starting ability (Gunner "Hot Shot", etc.).
const BASE_PERK: Record<string, { perkName: string; text: string }> = Object.fromEntries(
  PILOT_PERKS.map((p) => [p.class, { perkName: p.perkName, text: p.text }]),
);
import {
  SOLO_PHASES,
  SOLO_ALERT_RULES,
  SOLO_ENDING,
  PERKS_BY_CLASS,
  BLIP_TO_PIRATE,
  JUNKSPACE_PIRATES,
  JUNKSPACE_JOBS,
  DERELICT_FACILITY,
  PIRATE_RULE,
} from "../src/data/junkspace-solo.ts";
import {
  jobPay,
  totalPay,
  gameOverReason,
  campaignResult,
  startingAlertFor,
  FACILITY_HP,
  nextHostiles,
  type SoloGame,
  type SoloShipState,
} from "../src/solo-game.ts";
import { escapeHtml, formatDate, ruleText } from "./format.ts";
import { icon, statChips } from "./icons.ts";
import { emblemView, statGuns } from "./render.ts";
import { libraryUrl } from "./emblems.ts";
import gunnerIcon from "./pilots/gunner.png";
import haulerIcon from "./pilots/hauler.png";
import junkerIcon from "./pilots/junker.png";

const PILOT_ICON: Record<string, string> = { Gunner: gunnerIcon, Hauler: haulerIcon, Junker: junkerIcon };
import type { AppState, SoloTab } from "./state.ts";
import { activeOutfit } from "./state.ts";
import type { SavedOutfit } from "./storage.ts";

const ck = (n: number): string => `¢${n}k`;

const shipById = new Map<string, ShipClass>(JUNKSPACE_SHIPS.map((s) => [s.id, s]));

/**
 * The campaign's two dials, per outfit.
 *
 * p.201 sets the standard game at ¢30k over 8, then offers the harder one in a
 * NOTE box: "try to clear your debt in 6 games or increase your debt to ¢45k".
 * Two independent levers, and the book's "or" means either alone is a valid
 * harder game. Outfits made before the dials existed have neither field, so
 * both fall back to the standard.
 */
const debtStart = (o: SavedOutfit): number => o.debtStartK ?? STARTING_DEBT_K;
/** What this outfit has to spend: ¢30k whatever its Debt (see OUTFIT_BUDGET_K). */
const budgetK = (_o: SavedOutfit): number => OUTFIT_BUDGET_K;
const gamesLimit = (o: SavedOutfit): number => o.gamesLimit ?? DEBT_CLEAR_GAMES;

export function outfitCost(o: SavedOutfit): number {
  return o.ships.reduce((sum, s) => sum + (shipById.get(s.shipClassId)?.cost ?? 0), 0);
}

// The campaign runs a fixed number of games (DEBT_CLEAR_GAMES) to clear the
// debt. Show that as a row of ticks - one per game, filled as each is played -
// rather than a "games left" countdown and a debt-percentage bar. The games ARE
// the clock, so they get counted out where you can see all of them at once.
function gameTicks(played: number, total: number): string {
  const done = Math.max(0, Math.min(total, played));
  const ticks = Array.from(
    { length: total },
    (_, i) => `<span class="game-tick ${i < done ? "is-played" : ""}"></span>`,
  ).join("");
  return `<div class="game-ticks" role="img" aria-label="${done} of ${total} games played">${ticks}<span class="game-ticks-label">${played}/${total} games</span></div>`;
}

// The Start-a-new-outfit dialog. Rendered globally (see render.ts) so it floats
// over the solo list; a blank name is fine - the card falls back to "Unnamed
// outfit". Outfits are salvage crews, not corporations, so no name is rolled.
//
// Two things: a mark, already chosen for you, and a name. The mark is rolled
// when the dialog opens so you never face an empty slot or a decision you did
// not ask to make, and tapping it opens the real emblem picker - the whole
// library, uploads, backgrounds - because the draft now lives in ui.newOutfit
// rather than on ui.modal and so survives the picker opening over it.
//
// What used to be here: a strip of ten marks with a "Surprise me" under it, and
// a "Start from" list offering every saved outfit and every main-game fleet as
// a starting hull. Three questions at a door you are trying to walk through.
// Copying an outfit is still one press of Duplicate on the dock, which is where
// you are looking when you want it.
//
// The ready-made crews used to sit here too, then became pre-built outfits on
// the Solo page; both are gone (Jet: "they suck"). See dropUntouchedSeedOutfits.
/** Log a finished game: what it earned, and an optional note (p.211: "Reduce your Debt by the amount you earned in this game"). */
export function logGameModal(state: AppState): string {
  const m = state.ui.modal;
  if (!m || m.kind !== "log-game") return "";
  return `
  <cds-modal open size="sm" class="no-modal lg-modal" data-key="lg-modal">
    <cds-modal-header>
      <cds-modal-close-button></cds-modal-close-button>
      <cds-modal-heading>Log a game</cds-modal-heading>
    </cds-modal-header>
    <cds-modal-body data-modal-primary-focus tabindex="-1">
      ${/* Carbon's own number input (Jet: "carbon my friend, carbon"), read
            when Log game is pressed, so typing and stepping both count. */ ""}
      <cds-number-input type="number" pattern="[0-9]*" locale="en-US" input-mode="decimal" placeholder="" max="" id="log-game-earned" class="lg-earned" label="Credits earned (¢k)" min="0" step="1" value="${m.earnedK}" size="lg"></cds-number-input>
      <label class="cf-f lg-note"><span class="cf-l">Note</span>
        <textarea id="log-game-note" rows="3"></textarea></label>
    </cds-modal-body>
    <cds-modal-footer>
      <cds-modal-footer-button kind="secondary" data-action="close-modal">Cancel</cds-modal-footer-button>
      <cds-modal-footer-button kind="primary" data-action="log-game-confirm">Log game</cds-modal-footer-button>
    </cds-modal-footer>
  </cds-modal>`;
}

export function newOutfitModal(state: AppState): string {
  const m = state.ui.modal;
  if (!m || m.kind !== "new-outfit") return "";
  const draft = state.ui.newOutfit ?? { emblem: "delta" };
  const debt = draft.debtStartK ?? STARTING_DEBT_K;
  const games = draft.gamesLimit ?? DEBT_CLEAR_GAMES;

  return `
  <cds-modal open size="sm" class="no-modal" data-key="no-modal">
    <cds-modal-header>
      <cds-modal-close-button></cds-modal-close-button>
      <cds-modal-heading>Start a new outfit</cds-modal-heading>
    </cds-modal-header>
    <cds-modal-body class="no-modal-body" data-modal-primary-focus tabindex="-1">
        <div class="no-identity">
          <button class="no-emblem-btn" data-action="open-emblem-modal" data-target="new-outfit" aria-label="Change emblem">
            <span class="no-emblem-mark">${emblemView(draft, 60)}</span>
            <span class="no-emblem-swap">${icon("image", 14)} Change</span>
          </button>
          <label class="no-name-field">
            <span class="control-label">Outfit name</span>
            <!-- Uncontrolled on purpose: routing it through state on every
                 keystroke would re-render the input and drop the caret. Start
                 and the emblem button read it out of the DOM instead. -->
            <input class="new-outfit-name" type="text" placeholder="Unnamed outfit" value="${escapeHtml(draft.name ?? "")}" autocomplete="off" autofocus />
          </label>
        </div>
        ${/* Two numbers you step, not two pairs of buttons.
              The book gives one standard game and one harder one - "clear your
              debt in 6 games or increase your debt to ¢45k" (p.201) - and a
              two-button segment turns that into the only two campaigns there
              are. They are just numbers; the note explaining that they were
              independent was three lines of prose doing a job the two steppers
              do by existing. The book's harder values are where the readout
              turns red, so the dial still says which way is up. */ ""}
        ${/* Carbon number inputs, uncontrolled like the name above and read
              when the outfit is created. Typed or stepped, both count. */ ""}
        <div class="no-dials">
          <cds-number-input type="number" pattern="[0-9]*" locale="en-US" input-mode="decimal" placeholder="" id="no-debt" label="Debt (¢k)" min="5" max="200" step="5" value="${debt}" size="lg"></cds-number-input>
          <cds-number-input type="number" pattern="[0-9]*" locale="en-US" input-mode="decimal" placeholder="" id="no-games" label="Games to clear it" min="1" max="30" step="1" value="${games}" size="lg"></cds-number-input>
        </div>
    </cds-modal-body>
    <cds-modal-footer>
      <cds-modal-footer-button kind="secondary" data-action="close-modal">Cancel</cds-modal-footer-button>
      <cds-modal-footer-button kind="primary" data-action="solo-new-outfit-create">Start blank</cds-modal-footer-button>
    </cds-modal-footer>
  </cds-modal>`;
}

// ---------------------------------------------------------------------------
// Solo list (dock of saved outfits + the pitch)
// ---------------------------------------------------------------------------

export function soloListView(state: AppState): string {
  const outfits = [...state.outfits].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const cards = outfits
    .map((o, i) => {
      const cleared = o.debtK <= 0;
      const paid = Math.max(0, debtStart(o) - Math.max(0, o.debtK));
      return `
      <article class="outfit-card" style="--i:${i}">
        <a class="outfit-card-main" href="#/solo/${o.id}">
          <span class="outfit-card-emblem">${emblemView(o, 44)}</span>
          <span class="outfit-card-id">
            <span class="outfit-card-name">${escapeHtml(o.name || "Unnamed outfit")}</span>
            <span class="outfit-card-meta">${o.ships.length} ${o.ships.length === 1 ? "ship" : "ships"}, updated ${formatDate(o.updatedAt)}</span>
          </span>
        </a>
        <div class="outfit-card-debt ${cleared ? "is-clear" : ""}">
          <div class="ocd-line"><span>${ck(Math.max(0, o.debtK))} still owed</span><span>${ck(paid)} paid</span></div>
          ${gameTicks(o.gamesPlayed, gamesLimit(o))}
        </div>
        <div class="outfit-card-actions">
          <cds-button has-main-content kind="tertiary" size="lg" class="btn" href="#/solo/${o.id}">Continue${icon("chevronRight", 15).replace("<svg ", '<svg slot="icon" ')}</cds-button>
          ${/* Labelled, in a Carbon menu like the fleet cards: the two bare icons
                explained themselves only in hover text, which a phone never shows. */ ""}
          <cds-overflow-menu kind="ghost" class="card-menu" label="Actions" size="lg" enable-v12-overflowmenu menu-alignment="bottom-end">
            ${icon("ix-context-menu", 20).replace("<svg ", '<svg slot="icon" ')}
            <cds-menu>
              <cds-menu-item label="Duplicate" data-action="duplicate-outfit" data-id="${o.id}"></cds-menu-item>
              <cds-menu-item label="Delete" kind="danger" data-action="delete-outfit" data-id="${o.id}"></cds-menu-item>
            </cds-menu>
          </cds-overflow-menu>
        </div>
      </article>`;
    })
    .join("");

  return `
  <main class="home-main solo-main">
    <header class="solo-head">
      <h1 class="page-title">Junkspace</h1>
    </header>
    <section class="commission-panel">
      <div class="solo-panel-head">
        <h2 class="panel-title">Your outfits</h2>
        <cds-button has-main-content kind="primary" size="lg" class="btn" data-action="solo-new-outfit-open">Start a new outfit${icon("plus", 18).replace("<svg ", '<svg slot="icon" ')}</cds-button>
      </div>
      ${
        outfits.length === 0
          ? // An empty <div class="solo-empty"> shipped here for a while, so a
            // first-time visitor got a page with a heading, a button and a
            // couple of hundred pixels of nothing. Say what an outfit is and
            // what the campaign asks of you.
            `<div class="solo-empty">
              <p class="solo-tagline">You are in hock to the wrong people for ${ck(STARTING_DEBT_K)}, flying salvage runs through the Junkspace to pay it off.</p>
              <ul class="solo-primer">
                <li><strong>Build an outfit.</strong> Up to ${OUTFIT_MAX_SHIPS} ships for ${ck(OUTFIT_BUDGET_K)}, and a pilot whose class sets your starting perk.</li>
                <li><strong>Fly the games.</strong> The Hostiles follow their Behaviour rules, so you play alone.</li>
                <li><strong>Clear the debt.</strong> You have ${DEBT_CLEAR_GAMES} games to pay back ${ck(STARTING_DEBT_K)}. What you earn pays down what you owe, and buys perks for the pilots who came home.</li>
              </ul>
            </div>`
          : `<div class="outfit-cards">${cards}</div>`
      }
    </section>
  </main>`;
}

// ---------------------------------------------------------------------------
// Outfit workspace (tabbed)
// ---------------------------------------------------------------------------

function tabBar(o: SavedOutfit, tab: SoloTab): string {
  const t = (id: SoloTab, label: string) =>
    `<button class="solo-tab ${tab === id ? "selected" : ""}" data-action="solo-tab" data-tab="${id}">${label}</button>`;
  return `<nav class="solo-tabs">${t("outfit", "Outfit")}${t("play", "Play")}${t("campaign", "Campaign")}</nav>`;
}

function soloShipCatalog(): string {
  // Same row as the fleet builder's catalogue: whole row is the add target,
  // compact stat chips, the aligned PRI/AUX weapons table, and a standing ADD cue.
  return JUNKSPACE_SHIPS.map(
    (s) => `
    <article class="ship-row is-option" data-action="outfit-add-ship" data-ship="${s.id}" role="button" tabindex="0">
      <div class="ship-row-body">
        <div class="ship-row-head">
          <h4 class="ship-name">${escapeHtml(s.name)}</h4>
          <span class="ship-cost">${ck(s.cost)}</span>
        </div>
        <div class="ship-row-details">${statGuns(s)}</div>
        ${/* The Recon Ship's scanner rule, p.202 verbatim. It was transcribed
              but never shown anywhere, so the one thing that makes a ¢2k Recon
              Ship worth taking was invisible. */ ""}
        ${s.auxiliaryFitting === "Long-Range Scanners" ? `<p class="ship-rule">${ruleText(LONG_RANGE_SCANNERS_TEXT)}</p><p class="ship-rule">${ruleText(LONG_RANGE_SCAN_TEXT)}</p>` : ""}
      </div>
      <span class="add-cue">${icon("plus", 15)}<span>Add</span></span>
    </article>`,
  ).join("");
}

/*
 * What a pilot has earned, and the control that grants them another.
 *
 * This lived on the Campaign tab, one screen away from the pilot it belonged
 * to. A perk is not a campaign fact like the debt or the game count - it is
 * part of what a ship DOES, sitting directly under the class ability it is
 * bought alongside. So it goes where the pilot is.
 *
 * "No duplicates" (p.213): a perk this pilot already has is still listed,
 * marked and unselectable, so the class list stays whole and you can see what
 * is left rather than watching options quietly disappear.
 *
 * A taken perk prints its rule in full. The name on its own meant reaching for
 * the book every time it mattered, which is the one thing this screen exists to
 * save you.
 */
function perkBlock(o: SavedOutfit, sh: SavedOutfit["ships"][number]): string {
  const list = PERKS_BY_CLASS[sh.pilotClass] ?? [];
  // p.212: one Perk per surviving pilot per game, one per ¢1k earned. A pilot
  // who has taken this game's perk loses the select until the next game.
  const pb = o.perkBudget;
  const status = !pb
    ? ""
    : pb.given.includes(sh.id)
      ? `<cds-tag type="gray" size="md">Perk taken after game ${pb.game}</cds-tag>`
      : "";
  const has = new Set(o.perks.filter((p) => p.shipId === sh.id).map((p) => p.perk));
  const opts = list
    .map(
      (p) =>
        `<cds-select-item value="${escapeHtml(p.name)}" data-action="assign-perk-item" data-ship="${sh.id}" data-perk="${escapeHtml(p.name)}"${has.has(p.name) ? " disabled" : ""}>${p.n}. ${escapeHtml(p.name)}${has.has(p.name) ? " (taken)" : ""}</cds-select-item>`,
    )
    .join("");
  const taken = o.perks
    .map((p, i) => ({ p, i }))
    .filter((x) => x.p.shipId === sh.id)
    .map(({ p, i }) => {
      const def = list.find((x) => x.name === p.perk);
      return `<li><div class="perk-taken">
          <p class="perk-taken-head"><b>${escapeHtml(p.perk)}</b></p>
          ${def ? `<p class="perk-taken-text">${ruleText(def.text)}</p>` : ""}
        </div>
        <button class="ghost-btn danger" data-action="remove-perk" data-index="${i}" aria-label="Remove ${escapeHtml(p.perk)}" title="Remove">${icon("close", 12)}</button></li>`;
    })
    .join("");
  const who = sh.pilotName || sh.shipName || `${sh.pilotClass} pilot`;
  return `<div class="perk-block">${status}
      ${taken ? `<ul class="perk-list">${taken}</ul>` : ""}
      ${/* Carbon select (a native one before). The items carry the action, so
            main.ts's cds-select bridge runs it; value stays empty, so the
            field reads "Grant a perk" again after each grant. */ ""}
      ${
        pb && pb.left > 0 && !pb.given.includes(sh.id) && (!pb.eligible || pb.eligible.includes(sh.id))
          ? `<div class="perk-grant">
              <cds-button has-main-content kind="tertiary" size="lg" class="btn" data-action="perk-roll" data-ship="${sh.id}">Roll D12 for a perk</cds-button>
              ${pb.rolled?.shipId === sh.id ? `<p class="perk-rolled">Rolled ${pb.rolled.n}, ${escapeHtml(list.find((x) => x.n === pb.rolled!.n)?.name ?? "")}, which ${escapeHtml(who)} already has. Choose another.</p>` : ""}
              <cds-select class="perk-select" label-text="Grant a perk to ${escapeHtml(who)}" hide-label placeholder="Choose a perk" value="" size="lg">${opts}</cds-select>
            </div>`
          : ""
      }
    </div>`;
}

function outfitTab(o: SavedOutfit): string {
  const cost = outfitCost(o);
  const remaining = budgetK(o) - cost;
  const full = o.ships.length >= OUTFIT_MAX_SHIPS;
  const over = remaining < 0;

  const shipRows = o.ships
    .map((s) => {
      const def = shipById.get(s.shipClassId);
      const pilotPicker = PILOT_CLASSES.map((p) => {
        const perk = BASE_PERK[p];
        return `
        <button class="pilot-opt ${s.pilotClass === p ? "on" : ""}" data-action="outfit-pilot-class" data-ship="${s.id}" data-class="${p}" aria-pressed="${s.pilotClass === p}" title="${perk ? escapeHtml(perk.perkName + ": " + perk.text) : p}">
          <img class="pilot-ico-img" src="${PILOT_ICON[p]}" alt="" />
          <span class="pilot-name">${p}</span>
        </button>`;
      }).join("");
      /*
       * Every class's ability is rendered, and only the chosen one is visible.
       *
       * Rendering just the active one meant the paragraph under the picker
       * changed length every time you pressed a class button, and the pilot
       * name field and Remove button under it jumped up or down by a line -
       * pressing a button must never move what is around it. The three sit in
       * one grid cell (see .pilot-abilities), so the cell is as tall as the
       * longest of them whichever is showing, and nothing below it can move.
       * `visibility`, not `display`, is what keeps the box: it also takes the
       * hidden two out of the accessibility tree.
       */
      const abilities = PILOT_CLASSES.map((p) => {
        const perk = BASE_PERK[p];
        if (!perk) return "";
        return `<p class="pilot-ability ${s.pilotClass === p ? "is-on" : ""}"><b>${escapeHtml(perk.perkName)}.</b> ${ruleText(perk.text)}</p>`;
      }).join("");
      return `
      <article class="roster-unit" data-roster-key="${s.id}">
        <div class="roster-unit-head">
          ${def ? "" : `<span class="roster-unit-glyph">${icon("warning", 20)}</span>`}
          ${/* The class is the card's title; the ship's own name is a labelled
                field below. The name field used to BE the title, with the class
                in grey as its placeholder, so an unnamed ship read as named. */ ""}
          <h4 class="ru-class">${escapeHtml(def?.name ?? "Ship")}</h4>
          <span class="roster-unit-cost">${ck(def?.cost ?? 0)}</span>
          <cds-button has-main-content kind="danger-ghost" size="lg" class="btn" data-action="outfit-remove-ship" data-ship="${s.id}">Remove${icon("trash", 14).replace("<svg ", '<svg slot="icon" ')}</cds-button>
        </div>
        ${
          // Same stat chips and weapons table the catalogue uses, so a ship
          // reads identically whether you're picking it or already own it.
          // Boxed as one "spec" column so the pilot controls can sit beside it
          // instead of stacking under a half-empty row.
          def ? `<div class="ru-spec">${statGuns(def)}</div>` : ""
        }
        ${/* A Recon Ship in the outfit carries its scanner rule here too, so
              the Long-Range Scan is in front of you while you play (Jet:
              "remind players that the long range scanner is a thing"). p.202,
              verbatim, same text as the catalogue row. */ ""}
        ${def?.auxiliaryFitting === "Long-Range Scanners" ? `<p class="ship-rule">${ruleText(LONG_RANGE_SCANNERS_TEXT)}</p><p class="ship-rule">${ruleText(LONG_RANGE_SCAN_TEXT)}</p>` : ""}
        <!--
          The pilot's name sits with the pilot's class, on the same line, above
          the ability the class grants. It used to be a separate field UNDER the
          ability paragraph, which put four lines of rules text between "who is
          flying this" and "what are they called" and read as a different
          subject entirely. Same person, same row.
        -->
        <div class="roster-unit-tools">
          <div class="pilot-field">
            ${/* Ship name and call sign as Carbon fields, labels above (a
                  placeholder never stands in for a label). */ ""}
            <div class="ru-names">
              <label class="cf-f"><span class="cf-l">Ship name</span>
                <input class="unit-name-input" type="text" value="${escapeHtml(s.shipName ?? "")}" data-action="outfit-ship-name" data-ship="${s.id}" /></label>
              <label class="cf-f"><span class="cf-l">Call sign</span>
                <input class="pilot-name-input" type="text" value="${escapeHtml(s.pilotName ?? "")}" data-action="outfit-pilot-name" data-ship="${s.id}" /></label>
            </div>
            <div class="pilot-row">
              <div class="pilot-picker" role="group" aria-label="Pilot class">${pilotPicker}</div>
            </div>
            <div class="pilot-abilities">${abilities}</div>
            ${/* Initiative belongs to the pilot, so it sits with the pilot's
                  class ability, not under the perk select. */ ""}
            <p class="ru-init">Initiative ${initiativeDice(o, s.id)}D6</p>
            ${perkBlock(o, s)}
          </div>
        </div>
      </article>`;
    })
    .join("");

  return `
  <main class="workspace solo-workspace">
    <section class="catalog">
      <h3 class="catalog-title">Stock ship classes</h3>
      <div class="catalog-list">${soloShipCatalog()}</div>
    </section>
    <aside class="roster">
      <div class="roster-sheet">
        <!--
          No name-and-emblem header here. The setup band directly above this
          panel already shows both, and shows them editable; repeating them
          200px lower was the same outfit introduced to you twice.
        -->
        ${/* No running count. "3/5" beside a list of three ships you can see is
              the app counting to three for you, every time you look at it. The
              cap only matters at the moment it stops you, so it only speaks
              then. */ ""}
        <h3 class="roster-section">Ships${full ? ` <span class="roster-warn">Outfit full</span>` : ""}${
          o.perkBudget && o.perkBudget.left > 0
            ? ` <cds-tag type="blue" size="md">${o.perkBudget.left} ${o.perkBudget.left === 1 ? "perk" : "perks"} to grant</cds-tag>`
            : ""
        }</h3>
        ${/* Budget as Carbon's progress bar (Jet, 1 October 2026: remove the
              Budget / Spent / Left readout, "have a simple meter"). One label,
              one bar, one line of helper text; over budget it goes to
              Carbon's error state and says by how much. */ ""}
        ${/* The figure rides on the label line, not a helper line under the bar
              (Jet: "put the budget to the right of the word budget"). */ ""}
        <cds-progress-bar class="solo-budget" label="Budget ${over ? `¢${-remaining}k over ¢${budgetK(o)}k` : `¢${cost}k of ¢${budgetK(o)}k`}" max="${budgetK(o)}" value="${Math.min(cost, budgetK(o))}" ${over ? 'status="error"' : ""}></cds-progress-bar>
        ${/* p.212, verbatim. The old one-line paraphrase dropped the
              one-Perk-per-pilot-per-game limit and the D12 roll. */ ""}
        ${/* Post-game rule, shown only while there are perks to grant: every
              pilot starts with their class's Starting Perk (p.202), and the
              D12 perks only come after a game (Jet: "do you start out with
              perks?"). */ ""}
        ${o.perkBudget && o.perkBudget.left > 0 ? `<p class="panel-note">For each ¢1k you earned during this game, choose one of your surviving pilots to gain a Perk. Each pilot can only gain a maximum of one Perk after each game. When you gain a Perk, roll a D12. If you roll a Perk you already have, you can select and gain another Perk from your class list.</p>` : ""}
        ${shipRows || ""}
        ${over ? '<div class="inspection fail"><p class="issue-error">Over budget by ' + ck(-remaining) + ".</p></div>" : ""}
        <div class="roster-actions">
          <cds-button has-main-content kind="danger-tertiary" size="lg" class="btn" data-action="delete-outfit" data-id="${o.id}">Delete outfit${icon("trash", 16).replace("<svg ", '<svg slot="icon" ')}</cds-button>
        </div>
      </div>
    </aside>
  </main>`;
}

// --- Play tab ---------------------------------------------------------------


// No dice roller here any more.
//
// It had two buttons, Hostile behaviour and Glitch a Blip, that rolled a D6 and
// printed the row you landed on. Both tables are three rows of a D6 you are
// already holding: the player rolls the die on the table beside the models,
// reads the row, and moves a ship. A button that rolls it again in a browser
// asks which of the two results counts, and the honest answer is neither -
// nothing in the app's state depended on the roll, so it was a die that could
// not affect the game printing an answer to a question already answered.
//
// The tables themselves stay, in the reference column, which is what you want
// mid-game: the row, not a second die.



/**
 * The bag of eight Blip markers.
 *
 * The numbers are decided when the game is dealt and hidden until a marker is
 * flipped, which is the rule: you "deploy them facedown (without looking at the
 * numbers on them)" (p.197) and only find out what a Blip is when one of your
 * ships gets within 6" of it. So the app holds the shuffled bag and flips on
 * demand, rather than rolling a random pirate at reveal time - those are
 * different games. Rolling at reveal means the eight markers are not a fixed
 * force of four Starfighters, two Gunships, a Frigate and a Cruiser, and it
 * makes a Recon Ship's Long-Range Scan - "peek at the number on one Blip marker
 * within 12" without revealing it" (p.202) - impossible to model at all.
 *
 * Flipping is reversible because a Blip can be revealed by mistake faster than
 * a rule can be looked up, and nothing is lost: the marker's number does not
 * change.
 */
function blipsPanel(o: SavedOutfit): string {
  const blips = o.blips ?? [];
  const g = o.game;
  if (!blips.length) {
    return `
    <section class="solo-card solo-blips">
      <h3 class="roster-section">Blips</h3>
      ${/* A Carbon button. It was a class with no styles at all, under a line
            of explainer that was not the book's. */ ""}
      <cds-button has-main-content kind="tertiary" size="lg" class="btn" data-action="solo-shuffle-blips">Shuffle the bag${icon("random", 15).replace("<svg ", '<svg slot="icon" ')}</cds-button>
    </section>`;
  }
  // NOTHING MOVES WHEN A MARKER IS FLIPPED. Each marker carries both faces in
  // one grid cell, so it is as tall face up as face down.
  //
  // The bag is small now (December 2026 campaign walkthrough). Each marker used
  // to hold the whole pirate - chips, weapons, and in a tracked game its HP and
  // Activated token, reserved under every face-down marker so a flip could not
  // grow the grid - which made eight markers 1,668px tall on a phone. The
  // marker now says only what is on the table: its place, and once flipped,
  // its Blip number and ship. The ship itself goes to the Hostiles list below,
  // which is a list you add to, not a grid that reflows.
  const short = (name: string) => name.replace(/^Pirate /, "");
  const markers = blips
    .map((b, i) => {
      const name = BLIP_TO_PIRATE[b.n] ?? "";
      return `
      <button class="blip bag-tile ${b.revealed ? "is-revealed" : ""} ${b.destroyed ? "is-destroyed" : ""}" data-action="solo-blip-reveal" data-index="${i}"
              aria-label="${b.revealed ? `Marker ${i + 1}, Blip ${b.n}, ${escapeHtml(name)}. Turn it back over.` : `Marker ${i + 1}, face down. Turn it over.`}">
        ${/* A face-down marker is its place in the row, as one big number
              (Jet: "replace blips with just big numbers"). */ ""}
        <span class="blip-face blip-back"><span class="blip-slot">${i + 1}</span></span>
        <span class="blip-face blip-front"><span class="blip-n">${b.n}</span><span class="bag-what">${escapeHtml(short(name))}</span></span>
      </button>`;
    })
    .join("");
  return `
    <section class="solo-card solo-blips">
      <h3 class="roster-section">Blips</h3>
      <div class="bag-grid">${markers}</div>
    </section>
    ${g ? hostilesPanel(g, blips) : ""}`;
}

/**
 * Every Hostile on the table: revealed Blips in marker order, then the
 * Peacekeepers. Each card is the ship (p.211's stats, in the app's chips), its
 * HP, its Activated token, and a tag on the one that activates next (p.205,
 * largest Silhouette first). The tag's line is always there, empty when it is
 * not this ship's turn, so it moving from card to card moves nothing else.
 */
function hostilesPanel(g: SoloGame, blips: SavedOutfit["blips"] & object): string {
  const byName = new Map(JUNKSPACE_PIRATES.map((p) => [p.name, p]));
  const next = nextHostiles(g, blips);
  const card = (o: { key: string; name: string; where: string; hp: number; destroyed: boolean; acted: boolean; isNext: boolean; hpAttrs: string; actAttrs: string }) => {
    const p = byName.get(o.name);
    if (!p) return "";
    const weapons = [
      p.primary ? `<span class="blip-w"><b>Primary</b> ${escapeHtml(p.primary)}</span>` : "",
      p.auxiliary ? `<span class="blip-w"><b>Auxiliary</b> ${escapeHtml(p.auxiliary)}</span>` : "",
    ].join("");
    return `
    <article class="hostile ${o.destroyed ? "is-destroyed" : ""} ${o.isNext ? "is-next" : ""}">
      <header class="hostile-head">
        <h4 class="hostile-name">${escapeHtml(o.name)}</h4>
        <span class="hostile-where">${escapeHtml(o.where)}</span>
        <span class="hostile-next ${o.isNext ? "is-on" : ""}" ${o.isNext ? "" : 'aria-hidden="true"'}>Activates next</span>
      </header>
      <div class="hostile-body">${statChips(p, true)}<span class="blip-weapons">${weapons}</span></div>
      <div class="sg-ship-row">
        ${hpControl(o.hp, p.silhouette, o.hpAttrs, o.name)}
        <button class="pf-acted ${o.acted ? "on" : ""}" ${o.actAttrs} aria-pressed="${o.acted}"${o.destroyed ? " disabled" : ""}>${o.acted ? icon("check", 13) : ""}Activated</button>
      </div>
    </article>`;
  };
  const cards = [
    ...blips.map((b, i) =>
      b.revealed
        ? card({
            key: `b${i}`,
            name: BLIP_TO_PIRATE[b.n] ?? "",
            where: `Marker ${i + 1}, Blip ${b.n}`,
            hp: b.hp ?? byName.get(BLIP_TO_PIRATE[b.n] ?? "")?.silhouette ?? 0,
            destroyed: !!b.destroyed,
            acted: !!b.acted,
            isNext: next.blips.includes(i),
            hpAttrs: `data-action="solo-blip-hp" data-index="${i}"`,
            actAttrs: `data-action="solo-blip-acted" data-index="${i}"`,
          })
        : "",
    ),
    ...g.extra.map((h, i) =>
      card({
        key: h.id,
        name: h.name,
        where: `Peacekeeper ${i + 1}`,
        hp: h.hp,
        destroyed: h.destroyed,
        acted: !!h.acted,
        isNext: next.extra.includes(h.id),
        hpAttrs: `data-action="solo-extra-hp" data-id="${h.id}"`,
        actAttrs: `data-action="solo-extra-acted" data-id="${h.id}"`,
      }),
    ),
  ].join("");
  if (!cards) return "";
  return `<section class="solo-card hostiles"><h3 class="roster-section">Hostiles</h3><div class="hostile-list">${cards}</div></section>`;
}

/**
 * HP as boxes with -/+ either side. One box per Hull Point, filled while it is
 * still there, so damage reads as a row going empty, not as a number to compare
 * with a Silhouette. At 0 the ship is destroyed.
 */
function hpControl(hp: number, max: number, attrs: string, who: string): string {
  const boxes = Array.from({ length: max }, (_, i) => `<i class="sg-hp-box ${i < hp ? "is-on" : ""}"></i>`).join("");
  return `<div class="sg-hp" role="group" aria-label="${escapeHtml(who)} HP">
    <button class="stepper-btn" ${attrs} data-delta="-1" aria-label="Damage ${escapeHtml(who)}">${icon("minus", 15)}</button>
    <span class="sg-hp-boxes" aria-hidden="true">${boxes}</span>
    <span class="sg-hp-n">${hp === 0 ? "Destroyed" : `${hp} HP`}</span>
    <button class="stepper-btn" ${attrs} data-delta="1" aria-label="Repair ${escapeHtml(who)}">${icon("plus", 15)}</button>
  </div>`;
}

/** Deck order, so the picker reads like the suit you shuffled (p.203). */
const DECK = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const jobByKey = new Map(JUNKSPACE_JOBS.map((j) => [j.key, j]));

/** Which Jobs hand out asset tokens to your ships, and what the book calls them. */
const TOKEN_JOBS: Record<string, string> = {
  "6": "Loot (Reclamation)",
  "7": "Loot Cache Location Data",
  "8": "Prisoner",
  "10": "Loot (Shake Down)",
};

const SHIP_STATES: { key: SoloShipState; label: string }[] = [
  { key: "reserve", label: "Reserve" },
  { key: "play", label: "In play" },
  { key: "exited", label: "Out via Exit" },
  { key: "destroyed", label: "Destroyed" },
];

/** A small labelled -/+ counter for a number only the table knows. */
function countControl(label: string, value: number, max: number, attrs: string): string {
  return `<div class="sg-count"><span class="control-label">${escapeHtml(label)}</span>
    <div class="sg-count-row">
      <button class="stepper-btn" ${attrs} data-delta="-1" aria-label="${escapeHtml(label)}, one fewer"${value <= 0 ? " disabled" : ""}>${icon("minus", 15)}</button>
      <span class="sg-count-n">${value}</span>
      <button class="stepper-btn" ${attrs} data-delta="1" aria-label="${escapeHtml(label)}, one more"${value >= max ? " disabled" : ""}>${icon("plus", 15)}</button>
    </div></div>`;
}

/**
 * The game bar: Game, Round, Alert Level, CMD tokens, and the two buttons that
 * move the game on. Pinned to the top of the screen while you scroll the
 * roster, because these are the numbers you check every activation.
 */
function gameBar(o: SavedOutfit, g: SoloGame): string {
  const over = gameOverReason(g);
  const pips = Array.from({ length: g.cmdMax }, (_, i) => {
    const spent = i >= g.cmd;
    return `<button class="cmd-pip ${spent ? "is-spent" : ""}" data-action="solo-game-cmd-set" data-i="${i}" aria-pressed="${spent}" aria-label="${spent ? `Token ${i + 1} of ${g.cmdMax}, spent` : `Token ${i + 1} of ${g.cmdMax}, unspent`}">${icon("cmd-delta", 20)}</button>`;
  }).join("");
  const earned = totalPay(g, o.blips ?? []);
  return `
  <section class="sg-bar">
    <div class="sg-bar-row">
      ${/* Game over replaces the Round line in place. It was a notification
            that appeared inside the pinned bar and pushed everything under it
            down at the moment you were reading it. */ ""}
      <p class="sg-title">Game ${g.n}<span class="sg-round ${over ? "is-over" : ""}">${over ? (over === "alert" ? `Over, Alert ${g.alert}` : "Over, no ships in play") : `Round ${g.round}`}</span></p>
      <div class="sg-alert ${g.alert >= 8 ? "is-hot" : ""}">
        <span class="control-label">Alert Level</span>
        <div class="sg-count-row">
          <button class="stepper-btn" data-action="solo-game-alert" data-delta="-1" aria-label="Lower the Alert Level">${icon("minus", 15)}</button>
          <span class="sg-alert-n">${g.alert}</span>
          <button class="stepper-btn" data-action="solo-game-alert" data-delta="1" aria-label="Raise the Alert Level">${icon("plus", 15)}</button>
        </div>
      </div>
      <div class="sg-earned"><span class="control-label">Earned</span><span class="sg-earned-n">${ck(earned)}</span></div>
    </div>
    <div class="cmd-strip">
      <div class="cmd-strip-head">
        <span class="control-label">CMD tokens</span>
        <span class="cmd-strip-count"><b>${g.cmd}</b> of ${g.cmdMax} left</span>
        <span class="cmd-strip-adjust">
          <button class="stepper-btn" data-action="solo-game-cmd" data-delta="-1" aria-label="One fewer CMD token this round">${icon("minus", 15)}</button>
          <button class="stepper-btn" data-action="solo-game-cmd" data-delta="1" aria-label="One more CMD token this round">${icon("plus", 15)}</button>
        </span>
      </div>
      <div class="cmd-pips" role="group" aria-label="CMD tokens">${pips}</div>
    </div>
    <div class="sg-bar-actions">
      <cds-button has-main-content kind="tertiary" size="lg" class="btn" data-action="solo-game-round-end"${over ? " disabled" : ""}>End Round ${g.round}</cds-button>
      <cds-button has-main-content kind="primary" size="lg" class="btn" data-action="log-game">End and log game</cds-button>
    </div>
  </section>`;
}

/** Your ships, as they stand in this game. */
function gameRoster(o: SavedOutfit, g: SoloGame): string {
  const tokenKeys = g.jobs.filter((k) => TOKEN_JOBS[k]);
  const cards = o.ships
    .map((sh) => {
      const def = shipById.get(sh.shipClassId);
      const st = g.ships[sh.id];
      if (!def || !st) return "";
      const title = sh.shipName || def.name;
      const perks = [BASE_PERK[sh.pilotClass]?.perkName, ...o.perks.filter((p) => p.shipId === sh.id).map((p) => p.perk)].filter(Boolean) as string[];
      const perkLines = perks
        .map((name) => {
          const text = name === BASE_PERK[sh.pilotClass]?.perkName ? BASE_PERK[sh.pilotClass]?.text : PERKS_BY_CLASS[sh.pilotClass]?.find((x) => x.name === name)?.text;
          return `<li><b>${escapeHtml(name)}.</b> ${text ? ruleText(text) : ""}</li>`;
        })
        .join("");
      const states = SHIP_STATES.map(
        (x) => `<button class="sg-pos-opt ${st.state === x.key ? "on" : ""}" data-action="solo-game-ship-state" data-ship="${sh.id}" data-to="${x.key}" aria-pressed="${st.state === x.key}">${x.label}</button>`,
      ).join("");
      const tokens = tokenKeys
        .map((k) => countControl(TOKEN_JOBS[k]!, st.tokens?.[k] ?? 0, 99, `data-action="solo-game-token" data-ship="${sh.id}" data-job="${k}"`))
        .join("");
      const acted = st.state === "play"
        ? `<button class="pf-acted ${st.acted ? "on" : ""}" data-action="solo-game-acted" data-ship="${sh.id}" aria-pressed="${!!st.acted}">${st.acted ? icon("check", 13) : ""}Activated</button>`
        : "";
      return `
      <article class="sg-ship is-${st.state}${st.acted ? " is-acted" : ""}">
        <header class="sg-ship-head">
          <h4 class="sg-ship-name">${escapeHtml(title)}</h4>
          ${sh.shipName ? `<span class="sg-ship-class">${escapeHtml(def.name)}</span>` : ""}
        </header>
        <p class="sg-pilot">${sh.pilotName ? `<b>${escapeHtml(sh.pilotName)}</b>, ` : ""}${escapeHtml(sh.pilotClass)}, Initiative ${initiativeDice(o, sh.id)}D6</p>
        <div class="sg-pos" role="group" aria-label="Where ${escapeHtml(title)} is">${states}</div>
        <div class="sg-ship-row">${hpControl(st.hp, def.silhouette, `data-action="solo-game-ship-hp" data-ship="${sh.id}"`, title)}${acted}</div>
        ${tokens ? `<div class="sg-tokens">${tokens}</div>` : ""}
        <div class="pf-data">${statGuns(def)}</div>
        <ul class="sg-perks">${perkLines}</ul>
      </article>`;
    })
    .join("");
  return `<section class="solo-card sg-roster"><h3 class="roster-section">Your outfit</h3><div class="sg-ships">${cards}</div></section>`;
}

/** The three Jobs: pick the cards you flipped, then each one's text, its pay and anything only the table can tell the app. */
function gameJobs(o: SavedOutfit, g: SoloGame): string {
  const pay = jobPay(g, o.blips ?? []);
  const picker = DECK.map((k) => {
    const on = g.jobs.includes(k);
    const full = !on && g.jobs.length >= 3;
    return `<button class="sg-card ${on ? "on" : ""}" data-action="solo-game-job" data-job="${k}" aria-pressed="${on}"${full ? " disabled" : ""} aria-label="${escapeHtml(jobByKey.get(k)?.name ?? k)}">${k}</button>`;
  }).join("");
  const chosen = g.jobs
    .map((k) => {
      const j = jobByKey.get(k);
      if (!j) return "";
      let extra = "";
      if (k === "4") extra = countControl("Paid scans", g.scansK ?? 0, 3, `data-action="solo-game-count" data-field="scansK"`);
      if (k === "Q") extra = countControl("ComSats scanned", g.comsats ?? 0, 3, `data-action="solo-game-count" data-field="comsats"`);
      if (k === "J") extra = countControl("Asteroids destroyed", g.asteroids ?? 0, 5, `data-action="solo-game-count" data-field="asteroids"`);
      if (k === "9")
        extra = `<cds-checkbox id="sg-pk" data-action="solo-game-peacekeepers" ${g.peacekeepers ? "checked" : ""}>Peacekeepers called</cds-checkbox>`;
      return `
      <article class="sg-job">
        <header class="sg-job-head"><h4 class="sg-job-name"><span class="sg-job-key">${k}</span> ${escapeHtml(j.name)}</h4><span class="sg-job-pay">${ck(pay[k] ?? 0)} of ${ck(j.capK)}</span></header>
        ${j.paras.map((t) => `<p class="rule-entry">${ruleText(t)}</p>`).join("")}
        ${extra}
      </article>`;
    })
    .join("");
  const facility =
    g.facilityHp !== undefined && (g.jobs.includes("4") || g.jobs.includes("5"))
      ? `<div class="sg-facility"><p class="sg-facility-name"><b>${DERELICT_FACILITY.name}</b> Mass ${DERELICT_FACILITY.mass}, Silhouette ${DERELICT_FACILITY.silhouette}, Shields ${DERELICT_FACILITY.shields}, ${escapeHtml(DERELICT_FACILITY.auxiliary)}</p>${hpControl(g.facilityHp, FACILITY_HP, `data-action="solo-facility-hp"`, DERELICT_FACILITY.name)}</div>`
      : "";
  return `<section class="solo-card sg-jobs"><h3 class="roster-section">Jobs</h3>
    <div class="sg-deck" role="group" aria-label="Jobs this game">${picker}</div>
    ${chosen}${facility}</section>`;
}


/** A pilot's Initiative Value in D6: 2 to start (p.202), +1 Slick, +2 Rogue (pp.212-213). */
function initiativeDice(o: SavedOutfit, shipId: string): number {
  const mine = o.perks.filter((p) => p.shipId === shipId).map((p) => p.perk);
  return 2 + (mine.includes("Slick") ? 1 : 0) + (mine.includes("Rogue") ? 2 : 0);
}

/*
 * Every <cds-number-input> here spells out the attributes Carbon reflects onto
 * itself (type, pattern, locale, input-mode, placeholder, max, step). morph
 * removes host attributes the new markup lacks, so on the first repaint after
 * any change those went and the field drew in Carbon's red invalid state with
 * an error icon ("Please match the requested format"). Same trap as the
 * modal footer's has-three-buttons.
 */
function playTab(state: AppState, o: SavedOutfit): string {
  const g = o.game;
  if (g) {
    return `
    ${gameBar(o, g)}
    ${gameRoster(o, g)}
    ${gameJobs(o, g)}
    ${blipsPanel(o)}
    ${soloRefTabs(state)}`;
  }
  // No game running: one button to start the next one, on the Alert Level the
  // Debt gives it (p.195).
  if (o.ships.length) {
    return `
    <section class="solo-card sg-start">
      <h3 class="roster-section">Game ${o.gamesPlayed + 1}</h3>
      <p class="sg-start-line">Starting Alert Level ${startingAlertFor(o.debtK)}</p>
      <cds-button has-main-content kind="primary" size="lg" class="btn" data-action="solo-game-start">Start game ${o.gamesPlayed + 1}</cds-button>
    </section>
    ${soloRefTabs(state)}`;
  }
  // What a player wants from a phone at the table, and nothing else (Jet,
  // 2 October 2026: "would a player want this with their phone?"): the Blip
  // bag, for anyone playing with blank markers, and the rules they would
  // otherwise flip the book for every activation. Alert Level, Round and CMD
  // tokens were fields here; the table already holds all three (the book:
  // "Track it with a D10"; CMD are tokens), so typing them in was a second
  // copy of the game state. The starting Alert still follows the Debt when a
  // game is logged (p.195).
  return `
  ${blipsPanel(o)}
  ${soloRefTabs(state)}`;
}

/*
 * The rules a solo game is run from, under the tracker, as Carbon line tabs
 * (Jet, 1 October 2026: put the pirates and the hostile rules on, "use carbon
 * design and figure out how stuff gets set up"). One tab open at a time, so
 * the tracker above never sits on top of four screens of rules:
 *   Round     - the four phases and the Alert Level rules, as before
 *   Hostiles  - Hostile Behaviour, the Random Behaviour table, routines,
 *               activating Hostiles, their passive attacks
 *   Blips     - revealing, Ambush, Blip reactions, Glitch a Blip
 *   Pirates   - the Aggressor list the Blips are revealed against
 * All text verbatim (src/data/junkspace-hostiles.ts). Jobs are not here: they
 * are played from cards.
 */
function ruleEntry(e: RuleEntry): string {
  return `<p class="rule-entry">${e.name ? `<b>${ruleText(e.name)}</b> ` : ""}${ruleText(e.text)}</p>${
    e.steps ? `<ol class="rule-steps">${e.steps.map((t) => `<li>${ruleText(t)}</li>`).join("")}</ol>` : ""
  }`;
}

function d6Table(head: string, rows: [string, string][]): string {
  return `<table class="ref-table ref-d6"><thead><tr><th scope="col">D6</th><th scope="col">${escapeHtml(head)}</th></tr></thead><tbody>${rows
    .map(([d, t]) => `<tr><td>${escapeHtml(d)}</td><td>${ruleText(t)}</td></tr>`)
    .join("")}</tbody></table>`;
}

function piratesTable(): string {
  const cols = ["Blip", "Ship Class", "Mass", "Thrust", "Sil.", "Shields", "Primary Weapons", "Auxiliary Weapons"];
  const rows = JUNKSPACE_PIRATES.map((p) => {
    const cells = [p.blip, p.name, String(p.mass), `${p.thrust}"`, String(p.silhouette), String(p.shields), p.primary, p.auxiliary];
    return `<tr>${cells.map((c, i) => `<td data-label="${escapeHtml(cols[i]!)}">${ruleText(c)}</td>`).join("")}</tr>`;
  }).join("");
  return `<table class="ref-table ref-pirates"><thead><tr>${cols.map((c) => `<th scope="col">${escapeHtml(c)}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table>`;
}

function soloRefTabs(state: AppState): string {
  const tab = state.ui.soloRefTab ?? "round";
  const tabs: [NonNullable<AppState["ui"]["soloRefTab"]>, string][] = [
    ["round", "Round"],
    ["hostiles", "Hostiles"],
    ["blips", "Blips"],
    ["pirates", "Pirates"],
  ];
  const phases = SOLO_PHASES.map((p) => `<li><b>${escapeHtml(p.name)}.</b> ${ruleText(p.text)}</li>`).join("");
  let body = "";
  if (tab === "round") {
    body = `
      <h4 class="ref-h">The round</h4>
      <ul class="rule-list">${phases}</ul>
      <h4 class="ref-h">Ending the Game</h4>
      <p class="rule-entry">${ruleText(SOLO_ENDING.lead)}</p>
      <ul class="rule-list">${SOLO_ENDING.items.map((r) => `<li>${ruleText(r)}</li>`).join("")}</ul>
      <h4 class="ref-h">Alert Level</h4>
      <ul class="rule-list">${SOLO_ALERT_RULES.map((r) => `<li>${ruleText(r)}</li>`).join("")}</ul>`;
  } else if (tab === "hostiles") {
    body = `
      <h4 class="ref-h">Activating Hostiles</h4>
      <p class="rule-entry">${ruleText(ACTIVATING_HOSTILES)}</p>
      <h4 class="ref-h">Hostile behaviour</h4>
      <p class="rule-entry">${ruleText(HOSTILE_BEHAVIOUR)}</p>
      <h4 class="ref-h">Random behaviour</h4>
      <p class="rule-entry">${ruleText(RANDOM_BEHAVIOUR_INTRO)}</p>
      ${d6Table("Behaviour", RANDOM_BEHAVIOUR_TABLE)}
      <p class="rule-entry">${ruleText(RANDOM_BEHAVIOUR_AFTER)}</p>
      <h4 class="ref-h">Routines</h4>
      ${ROUTINES.map(ruleEntry).join("")}
      <p class="rule-entry ref-note">${ruleText(HOSTILES_NOTE)}</p>
      <h4 class="ref-h">Passive attacks</h4>
      <p class="rule-entry">${ruleText(HOSTILE_PASSIVE_ATTACKS)}</p>`;
  } else if (tab === "blips") {
    body = `
      <h4 class="ref-h">Revealing Blips</h4>
      ${REVEALING_BLIPS.map(ruleEntry).join("")}
      <h4 class="ref-h">Ambush</h4>
      <p class="rule-entry">${ruleText(AMBUSH)}</p>
      <h4 class="ref-h">Blip reactions</h4>
      <p class="rule-entry">${ruleText(BLIP_REACTIONS)}</p>
      <h4 class="ref-h">Glitch a Blip</h4>
      <p class="rule-entry">${ruleText(GLITCH_INTRO)}</p>
      ${d6Table("Glitch the Blip", GLITCH_TABLE)}
      ${GLITCH_RULES.map(ruleEntry).join("")}`;
  } else {
    body = `
      ${piratesTable()}
      <p class="rule-entry">${ruleText(PIRATE_RULE)}</p>`;
  }
  return `
  <section class="solo-ref-block">
    <nav class="solo-tabs solo-ref-tabs" role="tablist" aria-label="Rules">${tabs
      .map(
        ([id, label]) =>
          `<button class="solo-tab ${tab === id ? "selected" : ""}" role="tab" aria-selected="${tab === id}" data-action="solo-ref-tab" data-tab="${id}">${label}</button>`,
      )
      .join("")}</nav>
    <div class="solo-ref-panel" role="tabpanel">${body}</div>
  </section>`;
}

// --- Campaign tab -----------------------------------------------------------

// The campaign has exactly one number - what you still owe - and it was sitting
// in a third of the page with 300px of nothing beside it while the game log,
// two columns over, wrapped "Game 2" onto two lines. The debt takes the band
// across the top with the campaign clock and the one button that moves either
// of them; below it the page splits the way the Play tab does, into the thing
// you act on after a game (perks) and the thing you only read (the log).
function campaignTab(o: SavedOutfit): string {
  const cleared = o.debtK <= 0;
  const paid = debtStart(o) - Math.max(0, o.debtK);
  // p.201: won only if the Debt is cleared within the game limit. A ninth game
  // that cleared an eight-game campaign's Debt used to read as a win.
  const result = campaignResult(debtStart(o), gamesLimit(o), o.gameLog);
  const outOfGames = result.lost;

  const log = o.gameLog
    .map((g) => `<tr><td>Game ${g.game}</td><td class="cell-num">${ck(g.earnedK)}</td><td>${escapeHtml(g.note ?? "")}</td></tr>`)
    .join("");

  // Perks left behind by a ship that has since been removed from the outfit.
  // Shown rather than silently dropped, so the only way one leaves the sheet is
  // that you deleted it.
  const orphanPerks = o.perks
    .map((p, i) => ({ p, i }))
    .filter((x) => !o.ships.some((s) => s.id === x.p.shipId))
    .map(
      ({ p, i }) =>
        `<li><div class="perk-taken"><p class="perk-taken-head"><b>${escapeHtml(p.perk)}</b></p><p class="perk-taken-text">The pilot who took this is no longer in the outfit.</p></div>
         <button class="ghost-btn danger" data-action="remove-perk" data-index="${i}" aria-label="Remove ${escapeHtml(p.perk)}" title="Remove">${icon("close", 12)}</button></li>`,
    )
    .join("");

  return `
  <section class="game-bar debt-band ${result.won ? "won" : ""}">
    <div class="gb-debt">
      <span class="control-label">Still owed</span>
      <p class="debt-figure">${ck(Math.max(0, o.debtK))}</p>
      <p class="gb-note">${ck(paid)} of ${ck(debtStart(o))} paid down</p>
    </div>
    <div class="gb-clock">
      <span class="control-label">Campaign clock</span>
      ${gameTicks(o.gamesPlayed, gamesLimit(o))}
      ${/* p.201, verbatim, with this campaign's game count in place of the
            standard 8 (it said "Eight" whatever the dial was set to). */ ""}
      ${result.won ? `<cds-inline-notification kind="success" low-contrast hide-close-button class="gb-loss" title="Campaign won" subtitle="You cleared your Debt in game ${result.won} of ${gamesLimit(o)}."></cds-inline-notification>` : ""}
      ${outOfGames ? `<cds-inline-notification kind="error" low-contrast hide-close-button class="gb-loss" title="Campaign lost" subtitle="If, after ${gamesLimit(o)} games, you still have outstanding debt, some very unpleasant people pay a visit to your space dock and you lose the campaign (and your ships)."></cds-inline-notification>` : ""}
    </div>
    ${/* Logging stays available after the campaign is won or lost. A
          playtest logged a ninth game of an eight-game campaign and hiding
          the button was tried; it was the strict reading (Jet: "postel's
          law"). The outcome line above says where the campaign stands; a
          player who keeps going, house rules or not, is not stopped. */ ""}
    <div class="gb-act">
      <cds-button has-main-content kind="primary" size="lg" class="btn" data-action="log-game">Log a completed game${icon("plus", 16).replace("<svg ", '<svg slot="icon" ')}</cds-button>
    </div>
  </section>
  <div class="solo-split solo-split-solo">
    <div class="solo-ref">
      ${orphanPerks ? `<section class="solo-card solo-card-quiet"><h3 class="roster-section">Perks with no pilot</h3><ul class="perk-list">${orphanPerks}</ul></section>` : ""}
      ${/* No games yet, no section: an empty list shows nothing rather than a
            "No games logged yet." line (Jet's rules for this app). */ ""}
      ${o.gameLog.length ? `<section class="solo-card solo-card-quiet">
        <h3 class="roster-section">Game log</h3>
        ${
          o.gameLog.length
            ? `<ol class="game-log">${o.gameLog
                .map(
                  (g) => `<li class="game-log-row">
                    <span class="glr-head">
                      <span class="glr-n">Game ${g.game}</span>
                      <span class="glr-earned">${ck(g.earnedK)}</span>
                      ${g.date ? `<span class="glr-date">${escapeHtml(formatDate(g.date))}</span>` : ""}
                    </span>
                    ${g.note ? `<span class="glr-note">${escapeHtml(g.note)}</span>` : ""}
                    ${/* A mis-logged game can be taken out again (Jet: "can you
                          even remove anything"). Removing it gives the Debt back
                          and recounts games and the next starting Alert. */ ""}
                    ${/* A quiet overflow menu per row (Carbon: extra actions in
                          rows go in an overflow menu, danger item last). Ten
                          red Removes down the log were the loudest thing on
                          the page for the rarest action on it. */ ""}
                    <cds-overflow-menu kind="ghost" class="card-menu glr-menu" label="Game ${g.game} actions" size="md" enable-v12-overflowmenu menu-alignment="bottom-end">
                      ${icon("ix-context-menu", 16).replace("<svg ", '<svg slot="icon" ')}
                      <cds-menu>
                        <cds-menu-item label="Remove" kind="danger" data-action="remove-game" data-game="${g.game}"></cds-menu-item>
                      </cds-menu>
                    </cds-overflow-menu>
                  </li>`,
                )
                .join("")}</ol>`
            : ""
        }
      </section>` : ""}
      ${/* Somewhere to write down what the Junkspace did to you. A campaign is
            a story told over eight games and the app recorded three integers of
            it. Uncontrolled, and saved on blur: routing every keystroke through
            the store would re-render the textarea and drop the caret. */ ""}
      <section class="solo-card solo-card-quiet">
        <h3 class="roster-section">Campaign notes</h3>
        <textarea class="outfit-notes" data-action="outfit-notes" rows="6"
                  aria-label="Campaign notes">${escapeHtml(o.notes ?? "")}</textarea>
      </section>
    </div>
  </div>`;
}


export function soloOutfitView(state: AppState): string {
  const o = activeOutfit(state);
  if (!o) return `<main class="empty-state"><p>That outfit was not found.</p><p><a href="#/solo">Back to Junkspace</a></p></main>`;
  const tab: SoloTab = state.ui.soloTab ?? "outfit";

  let body = "";
  if (tab === "outfit") body = outfitTab(o);
  else if (tab === "play") body = `<main class="solo-body">${playTab(state, o)}</main>`;
  else body = `<main class="solo-body">${campaignTab(o)}</main>`;

  // solo-outfit on the wrapper is what the stylesheet hangs the page's own
  // typography off - see the note there about tracked-out caps.
  return `
  <div class="solo-outfit">
  <section class="setup-band solo-band">
    ${/* One fixed row on every tab: emblem, name, Print. The Outfit tab used
          to add a note under the name ("You have credits equal to the loan you
          took out...") that the other tabs lacked, so the name moved 65px up
          and down as you switched tabs (Jet: "the jump continues"). The note
          was also untrue once the budget became a flat ¢30k, and not the
          book's words, so it is gone rather than moved. The fields are
          Carbon's: label above, grey field, bottom line. */ ""}
    <div class="solo-head">
      <button class="cf-art solo-emblem" data-action="open-emblem-modal" data-target="outfit" aria-label="Choose emblem" title="Choose emblem">${emblemView(o, 48)}</button>
      <label class="cf-f solo-name"><span class="cf-l">Outfit name</span>
        <input class="fleet-name-input" type="text" value="${escapeHtml(o.name ?? "")}" data-action="outfit-name" /></label>
      ${/* An outfit is a roster and every other roster in this app prints, on
            the real print route (#/print-outfit), not window.print(). */ ""}
      ${/* The tabs share the head row on a desktop (Jet: "put outfit/play/
            campaign on that same line"); on a phone they take a row of their
            own under the name. */ ""}
      ${tabBar(o, tab)}
      <cds-button has-main-content kind="tertiary" size="lg" class="btn solo-print" href="#/print-outfit/${o.id}">Print${icon("print", 15).replace("<svg ", '<svg slot="icon" ')}</cds-button>
    </div>
  </section>
  ${body}
  </div>`;
}

