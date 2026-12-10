import { test } from "node:test";
import assert from "node:assert/strict";

import {
  newGame,
  toggleBlip,
  hostileHp,
  endRound,
  gameOverReason,
  survivors,
  campaignResult,
  nextHostiles,
  type Blip,
  type OutfitLike,
} from "../src/solo-game.ts";

const outfit = (over: Partial<OutfitLike> = {}): OutfitLike => ({
  ships: [
    { id: "a", shipClassId: "corvette" },
    { id: "b", shipClassId: "starfighter" },
  ],
  perks: [],
  debtK: 30,
  gamesPlayed: 0,
  ...over,
});

// Blip order fixed so the tests can name them: index 6 is the Frigate, 7 the Cruiser.
const bag = (): Blip[] => [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ n, revealed: false }));

test("a new game starts every ship in Reserve at full HP, with 5 CMD and the Debt's Alert Level", () => {
  const g = newGame(outfit());
  assert.equal(g.n, 1);
  assert.equal(g.round, 1);
  assert.equal(g.alert, 1);
  assert.equal(g.cmd, 5);
  assert.deepEqual(g.ships["a"], { hp: 5, state: "reserve" });
  assert.deepEqual(g.ships["b"], { hp: 3, state: "reserve" });
  assert.equal(newGame(outfit({ debtK: 20 })).alert, 2);
  assert.equal(newGame(outfit({ debtK: 0 })).alert, 3);
});

test("a Quarterback adds a CMD token each round while the ship is still in the game", () => {
  const o = outfit({ perks: [{ shipId: "a", perk: "Quarterback" }] });
  const g = newGame(o);
  assert.equal(g.cmdMax, 6);
  const lost = endRound(o, { ...g, ships: { ...g.ships, a: { hp: 0, state: "destroyed" } } }).game;
  assert.equal(lost.cmdMax, 5);
});

test("revealing a Frigate or Cruiser raises the Alert Level, destroying it lowers it by 2", () => {
  let g = newGame(outfit());
  let b = bag();
  ({ game: g, blips: b } = toggleBlip(g, b, 0)); // Starfighter
  assert.equal(g.alert, 1);
  ({ game: g, blips: b } = toggleBlip(g, b, 6)); // Frigate
  assert.equal(g.alert, 2);
  assert.equal(b[6]!.hp, 6);
  ({ game: g, blips: b } = hostileHp(g, b, 6, 0));
  assert.equal(b[6]!.destroyed, true);
  assert.equal(g.alert, 1, "2 - 2 = 0, which floors at 1");
  ({ game: g, blips: b } = hostileHp(g, b, 6, 2));
  assert.equal(b[6]!.destroyed, false);
  assert.equal(g.alert, 3, "repairing it gives the 2 back");
});

test("survivors are the ships not destroyed", () => {
  const g = { ...newGame(outfit()), ships: { a: { hp: 5, state: "exited" as const }, b: { hp: 0, state: "destroyed" as const } } };
  assert.deepEqual(survivors(g), ["a"]);
});

test("the game ends at the end of a Round at Alert 10, or with no ships in play", () => {
  const o = outfit();
  let g = newGame(o);
  assert.equal(gameOverReason(g), undefined, "nothing ends before a Round is played");
  g = endRound(o, { ...g, ships: { a: { hp: 5, state: "play" }, b: { hp: 3, state: "reserve" } } }).game;
  assert.equal(gameOverReason(g), undefined);
  assert.equal(gameOverReason({ ...g, alert: 10 }), "alert");
  assert.equal(gameOverReason({ ...g, ships: { a: { hp: 5, state: "exited" } } }), "no-ships");
});

test("the next Hostile to activate is the unactivated one with the largest Silhouette", () => {
  let g = newGame(outfit());
  let b = bag();
  for (const i of [0, 4, 6]) ({ game: g, blips: b } = toggleBlip(g, b, i)); // Starfighter, Gunship, Frigate
  assert.deepEqual(nextHostiles(b), [6]);
  b = b.map((x, i) => (i === 6 ? { ...x, acted: true } : x));
  assert.deepEqual(nextHostiles(b), [4]);
  ({ game: g, blips: b } = toggleBlip(g, b, 5)); // the other Gunship
  assert.deepEqual(nextHostiles(b), [4, 5], "a tie returns both");
  const after = endRound(outfit(), g, b);
  assert.equal(after.blips[6]!.acted, false);
});

test("a campaign is won only if the Debt is cleared within the game limit", () => {
  assert.deepEqual(campaignResult(30, 8, [{ game: 1, earnedK: 30 }]), { won: 1, lost: false });
  const eight = Array.from({ length: 8 }, (_, i) => ({ game: i + 1, earnedK: 3 }));
  assert.deepEqual(campaignResult(30, 8, eight), { lost: true });
  assert.deepEqual(campaignResult(30, 8, [...eight, { game: 9, earnedK: 9 }]), { lost: true });
  assert.deepEqual(campaignResult(30, 8, eight.slice(0, 3)), { lost: false });
});
