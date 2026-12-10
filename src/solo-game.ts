// A Junkspace game, tracked (December 2026: Jet, "i want to use this as my
// tracker"). Pure functions over plain data, so the rules can be tested without
// a browser. Page numbers are the printed ones in "ABS 2E Layouts 7.pdf".
//
// Where the book is unclear, p.195's Rule of Hard Knocks decides: "choose the
// interpretation or outcome that disadvantages you the most". Each place that
// leans on it says so.

import { JUNKSPACE_SHIPS, startingAlertLevel } from "./data/junkspace.ts";
import { BLIP_TO_PIRATE, JUNKSPACE_PIRATES, DERELICT_FACILITY } from "./data/junkspace-solo.ts";

export type SoloShipState = "reserve" | "play" | "destroyed" | "exited";

export interface SoloGameShip {
  /** HP left. Each ship enters play with HP equal to its Silhouette (p.47). */
  hp: number;
  state: SoloShipState;
  acted?: boolean;
  /** Asset tokens carried, by the key of the Job that produced them. */
  tokens?: Record<string, number>;
}

/** A Hostile that did not come from a Blip: the Peacekeepers' two Gunships (Job 9). */
export interface SoloExtraHostile {
  id: string;
  name: string;
  hp: number;
  destroyed: boolean;
  acted?: boolean;
}

export interface SoloGame {
  /** Which game of the campaign this is, 1-based. */
  n: number;
  round: number;
  alert: number;
  /** CMD tokens left this round, and how many the round gave. */
  cmd: number;
  cmdMax: number;
  /** Up to three Job keys, as the cards came off the deck (p.203). */
  jobs: string[];
  ships: Record<string, SoloGameShip>;
  extra: SoloExtraHostile[];
  /** Full Sector Sweep's award, fixed at the moment the last Blip is revealed. */
  sweepK?: number;
  peacekeepers?: boolean;
  facilityHp?: number;
  facilityDamaged?: boolean;
  /** Counts only the table knows: Shut Them Down's paid scans, ComSats hacked, asteroids destroyed. */
  scansK?: number;
  comsats?: number;
  asteroids?: number;
}

export interface Blip {
  n: number;
  revealed: boolean;
  hp?: number;
  destroyed?: boolean;
  acted?: boolean;
}

/** The slice of an outfit the game rules read. */
export interface OutfitLike {
  ships: { id: string; shipClassId: string }[];
  perks: { shipId: string; perk: string }[];
  debtK: number;
  gamesPlayed: number;
}

export const CMD_PER_ROUND = 5; // p.205
export const ALERT_END = 10; // p.195

const pirateByName = new Map(JUNKSPACE_PIRATES.map((p) => [p.name, p]));
const shipClass = new Map(JUNKSPACE_SHIPS.map((s) => [s.id, s]));

export const blipPirate = (n: number) => pirateByName.get(BLIP_TO_PIRATE[n] ?? "");
/** Hostile Mass 2-3 ships move the Alert Level when revealed or destroyed (p.195). */
export const isBig = (n: number): boolean => (blipPirate(n)?.mass ?? 0) >= 2;

export function silhouetteOf(shipClassId: string): number {
  return shipClass.get(shipClassId)?.silhouette ?? 0;
}

/** A shuffled bag of eight Blips, numbers hidden until flipped (p.197). */
export function shuffledBlips(random = Math.random): Blip[] {
  const ns = [1, 2, 3, 4, 5, 6, 7, 8];
  for (let i = ns.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [ns[i], ns[j]] = [ns[j]!, ns[i]!];
  }
  return ns.map((n) => ({ n, revealed: false }));
}

/**
 * CMD for a round: 5 (p.205), plus 1 for each Quarterback pilot (p.213, "You
 * gain +1 CMD token at the start of each round").
 *
 * Hard Knocks: a Quarterback whose ship is destroyed or has jumped out through
 * the Exit is not in the game any more, so its token does not come.
 */
export function cmdForRound(o: OutfitLike, ships: Record<string, SoloGameShip>): number {
  const qb = o.perks.filter(
    (p) => p.perk === "Quarterback" && ships[p.shipId] && ships[p.shipId]!.state !== "destroyed" && ships[p.shipId]!.state !== "exited",
  ).length;
  return CMD_PER_ROUND + qb;
}

/** Every ship starts in Reserve at full HP (p.24, "The units in your fleet will tend to begin the game in your Reserves area"). */
export function newGame(o: OutfitLike): SoloGame {
  const ships: Record<string, SoloGameShip> = {};
  for (const s of o.ships) ships[s.id] = { hp: silhouetteOf(s.shipClassId), state: "reserve" };
  const cmd = cmdForRound(o, ships);
  return {
    n: o.gamesPlayed + 1,
    round: 1,
    // p.195: 1, or 2 under ¢25k owed, or 3 once the Debt is cleared.
    alert: startingAlertLevel(o.debtK),
    cmd,
    cmdMax: cmd,
    jobs: [],
    ships,
    extra: [],
  };
}

/**
 * Flip a Blip, or flip it back. A Hostile Mass 2-3 ship raises the Alert Level
 * by 1 when revealed (p.195); flipping it back undoes that.
 *
 * Full Sector Sweep (Job 3) pays "When you reveal the last unrevealed Blip
 * marker", on the Alert Level at that moment. Hard Knocks: if that last Blip is
 * a Frigate or Cruiser, its +1 lands first and the pay is read after it.
 */
export function toggleBlip(game: SoloGame, blips: Blip[], index: number): { game: SoloGame; blips: Blip[] } {
  const b = blips[index];
  if (!b) return { game, blips };
  const revealing = !b.revealed;
  const next = blips.map((x, i) =>
    i === index ? { ...x, revealed: revealing, hp: x.hp ?? blipPirate(x.n)?.silhouette ?? 0 } : x,
  );
  let alert = game.alert;
  if (isBig(b.n) && !b.destroyed) alert += revealing ? 1 : -1;
  alert = Math.max(1, alert);
  let sweepK = game.sweepK;
  if (revealing && game.jobs.includes("3") && sweepK === undefined && next.every((x) => x.revealed)) {
    sweepK = alert <= 5 ? 3 : alert <= 7 ? 2 : 1;
  }
  if (!revealing && sweepK !== undefined && !next.every((x) => x.revealed)) sweepK = undefined;
  const { sweepK: _old, ...rest } = game;
  return { game: { ...rest, alert, ...(sweepK === undefined ? {} : { sweepK }) }, blips: next };
}

/**
 * Damage a revealed Hostile, or repair it. At 0 HP it is destroyed; destroying
 * a Hostile Mass 2-3 ship lowers the Alert Level by 2 (p.195), and bringing it
 * back gives the 2 back. The Alert Level never drops below 1, where it starts.
 */
export function hostileHp(game: SoloGame, blips: Blip[], index: number, hp: number): { game: SoloGame; blips: Blip[] } {
  const b = blips[index];
  const p = b ? blipPirate(b.n) : undefined;
  if (!b || !p || !b.revealed) return { game, blips };
  const clamped = Math.max(0, Math.min(p.silhouette, hp));
  const wasDead = !!b.destroyed;
  const dead = clamped === 0;
  let alert = game.alert;
  if (isBig(b.n) && wasDead !== dead) alert += dead ? -2 : 2;
  return {
    game: { ...game, alert: Math.max(1, alert) },
    blips: blips.map((x, i) => (i === index ? { ...x, hp: clamped, destroyed: dead } : x)),
  };
}

/**
 * End of Round (p.206): Alert Level +1, the next Round's CMD, every Activated
 * token comes off. (Glitching the Blips is done at the table; the Round tab
 * holds the D6 table.)
 */
export function endRound(o: OutfitLike, game: SoloGame, blips: Blip[] = []): { game: SoloGame; blips: Blip[] } {
  const ships: Record<string, SoloGameShip> = {};
  for (const [id, s] of Object.entries(game.ships)) ships[id] = { ...s, acted: false };
  const cmd = cmdForRound(o, ships);
  return {
    game: {
      ...game,
      round: game.round + 1,
      alert: game.alert + 1,
      cmd,
      cmdMax: cmd,
      ships,
      extra: game.extra.map((h) => ({ ...h, acted: false })),
    },
    blips: blips.map((b) => ({ ...b, acted: false })),
  };
}

/**
 * Which Hostile activates next (p.205): "the unactivated Hostile ship with the
 * largest Silhouette". Ties are broken at the table ("pick the one closest to
 * your ships. If still tied, randomise"), so every tied ship is returned.
 * Blips by index, Peacekeepers by id.
 */
export function nextHostiles(game: SoloGame, blips: Blip[]): { blips: number[]; extra: string[] } {
  const cands: { sil: number; blip?: number; extra?: string }[] = [];
  blips.forEach((b, i) => {
    if (b.revealed && !b.destroyed && !b.acted) cands.push({ sil: blipPirate(b.n)?.silhouette ?? 0, blip: i });
  });
  for (const h of game.extra) if (!h.destroyed && !h.acted) cands.push({ sil: pirateByName.get(h.name)?.silhouette ?? 0, extra: h.id });
  const top = Math.max(-1, ...cands.map((c) => c.sil));
  const best = cands.filter((c) => c.sil === top);
  return {
    blips: best.filter((c) => c.blip !== undefined).map((c) => c.blip!),
    extra: best.filter((c) => c.extra !== undefined).map((c) => c.extra!),
  };
}

/**
 * Ending the Game (p.206): at the end of any Round, if the Alert Level is 10 or
 * higher, or you have no ships in play. Asked only once at least one Round has
 * been played, because every ship starts in Reserve.
 */
export function gameOverReason(game: SoloGame): "alert" | "no-ships" | undefined {
  if (game.round < 2) return undefined;
  if (game.alert >= ALERT_END) return "alert";
  if (!Object.values(game.ships).some((s) => s.state === "play")) return "no-ships";
  return undefined;
}

const tokensOnSurvivors = (game: SoloGame, key: string): number =>
  Object.values(game.ships)
    .filter((s) => s.state !== "destroyed")
    .reduce((n, s) => n + (s.tokens?.[key] ?? 0), 0);

const exitedCount = (game: SoloGame): number => Object.values(game.ships).filter((s) => s.state === "exited").length;

/**
 * What each of this game's Jobs pays right now, in ¢k (pp.207-209).
 *
 * Tokens count only on ships that are not destroyed: the book pays for a token
 * "carried by a friendly ship", and a wreck is carrying nothing (Hard Knocks).
 * A ship that jumped out through the Exit is still yours and still carrying.
 */
export function jobPay(game: SoloGame, blips: Blip[]): Record<string, number> {
  const pay: Record<string, number> = {};
  const revealed = blips.filter((b) => b.revealed);
  const killed = (big: boolean) => revealed.filter((b) => b.destroyed && isBig(b.n) === big).length;
  const extraKilled = game.extra.filter((h) => h.destroyed).length;
  const extraAlive = game.extra.filter((h) => !h.destroyed).length;
  for (const key of game.jobs) {
    let k = 0;
    switch (key) {
      case "A": {
        // "to a maximum of three ... If you have revealed and destroyed all the
        // Hostile Mass 2-3 ships, you earn ¢3k instead." The bag holds two.
        const bigAll = blips.filter((b) => isBig(b.n));
        k = bigAll.length > 0 && bigAll.every((b) => b.revealed && b.destroyed) ? 3 : Math.min(3, killed(true));
        break;
      }
      case "2": {
        // The Peacekeepers' Gunships are Hostile Mass 1 ships too, so they count.
        const small = killed(false) + extraKilled;
        const smallAlive = revealed.filter((b) => !b.destroyed && !isBig(b.n)).length + extraAlive;
        k = Math.max(0, Math.min(3, small - smallAlive));
        break;
      }
      case "3":
        k = game.sweepK ?? 0;
        break;
      case "4":
        k = Math.min(3, game.scansK ?? 0);
        break;
      case "5":
        k = game.facilityHp === 0 ? 3 : 0;
        break;
      case "6":
      case "10":
        k = Math.min(3, tokensOnSurvivors(game, key));
        break;
      case "7":
      case "8":
        k = tokensOnSurvivors(game, key) > 0 ? 3 : 0;
        break;
      case "9":
        k = game.peacekeepers ? Math.min(3, exitedCount(game)) : 0;
        break;
      case "J": {
        const a = game.asteroids ?? 0;
        k = a >= 5 ? 3 : a >= 4 ? 2 : a >= 2 ? 1 : 0;
        break;
      }
      case "Q":
        k = Math.min(3, game.comsats ?? 0);
        break;
      case "K":
        k = Math.min(3, exitedCount(game));
        break;
    }
    pay[key] = k;
  }
  return pay;
}

export const totalPay = (game: SoloGame, blips: Blip[]): number =>
  Object.values(jobPay(game, blips)).reduce((a, b) => a + b, 0);

/** Ships that came through the game, and so can gain a Perk (p.212). */
export const survivors = (game: SoloGame): string[] =>
  Object.entries(game.ships)
    .filter(([, s]) => s.state !== "destroyed")
    .map(([id]) => id);

/** The Alert Level a game starts on, for the Debt still owed (p.195). */
export const startingAlertFor = (debtK: number): number => startingAlertLevel(debtK);

/** The Derelict Facility's HP is its Silhouette (p.207). */
export const FACILITY_HP = DERELICT_FACILITY.silhouette;

/**
 * Where the campaign stands (p.201): won if the Debt was cleared within the
 * game limit, lost once the limit is reached with Debt outstanding. Clearing it
 * in a game past the limit does not turn a loss into a win.
 */
export function campaignResult(
  debtStartK: number,
  gamesLimit: number,
  log: { game: number; earnedK: number }[],
): { won?: number; lost: boolean } {
  let owed = debtStartK;
  for (const g of [...log].sort((a, b) => a.game - b.game)) {
    owed -= g.earnedK;
    if (owed <= 0) return g.game <= gamesLimit ? { won: g.game, lost: false } : { lost: true };
  }
  return { lost: log.length >= gamesLimit };
}
