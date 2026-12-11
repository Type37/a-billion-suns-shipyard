/*
 * Hints: four one-time popovers, each pinned to the thing it talks about.
 *
 * HISTORY
 * July 2026: white popovers with an arrow, a 44px close row and a 48px filled
 * "Check it out now!" (tours.ts). Removed 1 October 2026: they sat on top of
 * Add unit and ate the first tap meant for the control underneath.
 * October to December 2026: the same hints as Carbon inline notifications, a
 * blue bar under the thing they described. Removed 11 December 2026 as
 * "microcopy", which was wrong: these are Jet's own words ("my wordings are
 * good, all of those"), and Jet preferred the popovers.
 * Now (December 2026): the popovers again, on Carbon's toggletip
 * measurements instead of homemade ones, in the plum pink and Archivo, with
 * two parts from Spectrum's coach mark (Jet asked for both): a bold title of
 * one to three words, and a coach indicator, a pulsing ring around the
 * target. The corner X stays (Jet: "corner X is ok"), where Spectrum would
 * dismiss a lone coach mark with an "OK" button.
 *
 * SIZES, from @carbon/styles (components/toggletip, components/popover):
 * 16px padding, 288px (18rem) wide at most, 16px between the text and the
 * actions row, a 12 x 6 caret. The old popover spent its height on a close
 * button in a row of its own and a 48px filled button; here the close shares
 * the first line of text and the one action is a 32px outlined button. Both
 * still take a 48px tap (an invisible ::after), so the app's tap-target rule
 * holds without the box growing.
 *
 * THE FIRST TAP
 * A tap anywhere outside the popover closes it for good AND still reaches what
 * was tapped: the close is deferred until the click has been handled, so the
 * re-render cannot swap the element out from under it. That was the bug that
 * got the July version removed.
 *
 * POSITION: Floating UI (the library Carbon's own popovers use), placed below
 * its target by preference, flipped above when there is no room, shifted to
 * stay 12px inside the screen, and re-aimed on scroll and resize.
 *
 * One hint per visit, at most. Closing one or tapping past it records it in
 * onboarding.toursSeen and it never comes back.
 */
import { arrow, autoUpdate, computePosition, flip, hide, offset, shift } from "@floating-ui/dom";
import { FleetSync } from "./fleet-sync.ts";
import { escapeHtml } from "./format.ts";
import { icon } from "./icons.ts";
import { persistOnboarding } from "./storage.ts";
import { type AppState, store } from "./state.ts";

type Go = "focus" | "sync" | "examples";

interface Hint {
  id: string;
  view: AppState["route"]["view"];
  /** "|"-separated selectors; the first one actually on screen wins. */
  target: string;
  when: (s: AppState) => boolean;
  /** Bold, one to three words, Title Case (Spectrum: "Coach marks must include a title"). */
  title: string;
  /** Jet's words. *One word* in asterisks is set in italics. */
  body: string;
  go: Go;
}

/* In the order they fire. Bodies are Jet's, verbatim from the July tours. */
const HINTS: Hint[] = [
  {
    id: "rename-fleet",
    title: "Name Your Fleet",
    view: "builder",
    target: ".mf-name",
    when: (s) => s.onboarding.visits >= 2,
    body: "Rename your fleet! If you need ideas, click the die button to randomize and get some ideas. It's fun to make it *yours*.",
    go: "focus",
  },
  {
    id: "rename-personnel",
    title: "Name Your Personnel",
    view: "builder",
    target: ".hvp-name-input",
    when: (s) => s.onboarding.visits >= 3,
    body: "Anything in a box like this can be renamed. Mike gave them generic titles but you are encouraged to name them; try “Chief Engineer Sadie Hyatt” instead of just “Chief Engineer.” It’s fun!",
    go: "focus",
  },
  {
    id: "fleet-sync",
    title: "Sync Your Fleets",
    view: "home",
    target: '.topnav-btn[data-action="open-options"]|.nav-fold-btn',
    when: (s) => s.onboarding.visits >= 3 && !FleetSync.enabled(),
    body: "Want the same fleets on your phone and your computer? Options has a Sync Fleets Online button now, no account needed, just a phrase you copy between devices.",
    go: "sync",
  },
  {
    id: "example-factions",
    title: "Make a Faction",
    view: "home",
    target: '.index a[href="#/foundry"]',
    when: (s) => s.onboarding.visits >= 5 && !s.onboarding.examplesDismissed && !s.settings.exampleFactions,
    body: "Do you want to make your *OWN* faction? There are some examples of rethemes waiting in the “Custom Rules.” Each is a faction from the book with some slight tweaks and rethemes, so you can see the easiest way to make your own.",
    go: "examples",
  },
];

/**
 * The first selector in a "|" list whose element is really on screen.
 *
 * Having a box is not enough: on a phone the nav's Options button sits in the
 * closed Menu panel, still laid out but invisible, and the sync hint pointed
 * at empty page under Learn to Play. So the element must be what is actually
 * hit at its own centre, the test the July version used (visibleAnchor).
 * Scrolled off screen counts as hit too: elementFromPoint cannot see there,
 * and Floating UI follows the target when it comes back.
 */
function anchorFor(target: string): HTMLElement | null {
  for (const sel of target.split("|")) {
    const el = document.querySelector<HTMLElement>(sel.trim());
    if (!el) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    if (cy < 0 || cy > innerHeight) return el;
    const hit = document.elementFromPoint(cx, cy);
    if (hit && (el.contains(hit) || hit.contains(el) || hit.closest(".hint-pop"))) return el;
  }
  return null;
}

function activeHint(state: AppState): Hint | undefined {
  if (state.ui.hintDone) return undefined;
  return HINTS.find((h) => h.view === state.route.view && !state.onboarding.toursSeen.includes(h.id) && h.when(state));
}

/** The popover's markup, appended after the page. Hidden until placed. */
export function hintPopover(state: AppState): string {
  const h = activeHint(state);
  if (!h) return "";
  // Escape first, then add the one tag the copy may ask for.
  const body = escapeHtml(h.body).replace(/\*([^*]+)\*/g, "<em>$1</em>");
  // The ring is a sibling, not a child: the popover's drop-shadow filter
  // makes it the containing block for anything fixed inside it.
  return `<div class="hint-ring" aria-hidden="true"></div><div class="hint-pop" role="dialog" aria-labelledby="hint-title" data-hint="${h.id}" data-target="${escapeHtml(h.target)}">
    <div class="hint-caret"></div>
    <p class="hint-title" id="hint-title">${escapeHtml(h.title)}</p>
    <p class="hint-body">${body}</p>
    <button class="hint-close" data-action="hint-close" data-hint="${h.id}" title="Close" aria-label="Close">${icon("close", 16)}</button>
    <button class="hint-go" data-action="hint-go" data-hint="${h.id}">Check it out now! ${icon("chevronRight", 16)}</button>
  </div>`;
}

/** Records the hint as seen for good and takes it off screen. */
export function finishHint(id: string): void {
  store.setState((s) => {
    const toursSeen = s.onboarding.toursSeen.includes(id) ? s.onboarding.toursSeen : [...s.onboarding.toursSeen, id];
    const onboarding = { ...s.onboarding, toursSeen };
    persistOnboarding(onboarding);
    return { ...s, onboarding, ui: { ...s.ui, hintDone: true } };
  });
}

/** "Check it out now!": close the hint, then take them to the thing. */
export function goHint(id: string, setExampleFactions: (on: boolean) => void): void {
  const h = HINTS.find((x) => x.id === id);
  if (!h) return;
  const anchor = anchorFor(h.target);
  finishHint(id);
  if (h.go === "examples") {
    setExampleFactions(true);
    location.hash = "#/foundry";
  } else if (h.go === "sync") {
    store.setState((s) => ({ ...s, ui: { ...s.ui, modal: { kind: "sync" } } }));
  } else {
    // The re-render keeps the field (morphing), but look it up again in case.
    const el = (anchor?.isConnected ? anchor : anchorFor(h.target)) as HTMLInputElement | null;
    el?.focus();
    el?.select?.();
  }
}

let stopAuto: (() => void) | null = null;
let placedFor: { pop: HTMLElement; anchor: HTMLElement; update: () => void } | null = null;

/** Called after every paint: pin the popover to its target, or tidy up. */
export function placeHint(): void {
  const pop = document.querySelector<HTMLElement>(".hint-pop");
  const anchor = pop ? anchorFor(pop.dataset["target"] ?? "") : null;
  if (!pop || !anchor) {
    stopAuto?.();
    stopAuto = null;
    placedFor = null;
    return;
  }
  // A repaint reconciles the popover's attributes against the render, which
  // has no position in it, so the same popover is re-placed after every paint
  // (synchronously enough that no frame shows it unplaced).
  if (placedFor && placedFor.pop === pop && placedFor.anchor === anchor) {
    placedFor.update();
    return;
  }
  stopAuto?.();
  const caret = pop.querySelector<HTMLElement>(".hint-caret")!;
  let first = true;
  const update = () => {
    void computePosition(anchor, pop, {
      strategy: "fixed",
      placement: "bottom-start",
      // shift on both axes: a phone on its side is about 340px tall, and a
      // row in the middle of it has room for the hint neither above nor
      // below. Then it slides over the edge of its target rather than off
      // the screen (iPhone 13 landscape, December 2026).
      middleware: [
        offset(8),
        flip({ padding: 12 }),
        shift({ padding: 12, crossAxis: true }),
        arrow({ element: caret, padding: 12 }),
        hide(),
      ],
    }).then(({ x, y, placement, middlewareData }) => {
      Object.assign(pop.style, { left: `${x}px`, top: `${y}px` });
      pop.dataset["side"] = placement.split("-")[0];
      caret.style.left = middlewareData.arrow?.x != null ? `${middlewareData.arrow.x}px` : "";
      // Off screen with its target, not clamped on screen pointing at
      // nothing (the shift above would otherwise pull it into view).
      const shown = !middlewareData.hide?.referenceHidden;
      pop.classList.toggle("placed", shown);
      // The coach indicator: a ring 2px outside the target (Spectrum's coach
      // indicator spec), drawn here rather than on the target so no control
      // in the app has to know about hints.
      const ring = document.querySelector<HTMLElement>(".hint-ring");
      if (ring) {
        const t = anchor.getBoundingClientRect();
        Object.assign(ring.style, {
          left: `${t.left - 4}px`,
          top: `${t.top - 4}px`,
          width: `${t.width + 8}px`,
          height: `${t.height + 8}px`,
        });
        ring.classList.toggle("on", shown);
      }
      // The first time it lands, if it had to cover its own target (a phone
      // on its side), scroll the page once so the target and the hint both
      // fit. Only the first time: after that the player's scrolling wins.
      if (first) {
        first = false;
        const t = anchor.getBoundingClientRect();
        const overlaps = y < t.bottom && y + pop.offsetHeight > t.top;
        const need = t.bottom + 8 + pop.offsetHeight + 12 - innerHeight;
        if (overlaps && need > 0 && t.top - need >= 12) window.scrollBy(0, need);
      }
    });
  };
  placedFor = { pop, anchor, update };
  stopAuto = autoUpdate(anchor, pop, update);
}

/** A tap anywhere else closes the hint for good, after that tap has landed. */
document.addEventListener(
  "click",
  (e) => {
    const pop = document.querySelector<HTMLElement>(".hint-pop");
    if (!pop || pop.contains(e.target as Node)) return;
    const id = pop.dataset["hint"];
    if (id) setTimeout(() => finishHint(id), 0);
  },
  true,
);
