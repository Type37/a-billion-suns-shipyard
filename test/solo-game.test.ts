import { test } from "node:test";
import assert from "node:assert/strict";

import {
  newGame,
  toggleBlip,
  hostileHp,
  endRound,
  gameOverReason,
  jobPay,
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

test("Full Sector Sweep pays on the Alert Level when the last Blip is revealed", () => {
  let g = { ...newGame(outfit()), jobs: ["3"] };
  let b = bag();
  for (let i = 0; i < 7; i += 1) ({ game: g, blips: b } = toggleBlip(g, b, i));
  assert.equal(g.sweepK, undefined);
  assert.equal(g.alert, 2, "the Frigate's +1");
  ({ game: g, blips: b } = toggleBlip(g, b, 7)); // Cruiser, Alert to 3 first
  assert.equal(g.sweepK, 3);
  assert.equal(jobPay(g, b)["3"], 3);
  { const { sweepK: _s, ...rest } = g; g = { ...rest, alert: 6 }; }
  ({ game: g, blips: b } = toggleBlip(g, b, 7)); // hide it
  ({ game: g, blips: b } = toggleBlip(g, b, 7)); // and reveal it again at Alert 6 -> 7
  assert.equal(g.sweepK, 2);
});

test("Hired Hit pays 1 per big ship destroyed, 3 for all of them", () => {
  let g = { ...newGame(outfit()), jobs: ["A"] };
  let b = bag();
  ({ game: g, blips: b } = toggleBlip(g, b, 6));
  ({ game: g, blips: b } = hostileHp(g, b, 6, 0));
  assert.equal(jobPay(g, b)["A"], 1);
  ({ game: g, blips: b } = toggleBlip(g, b, 7));
  ({ game: g, blips: b } = hostileHp(g, b, 7, 0));
  assert.equal(jobPay(g, b)["A"], 3);
});

test("Clean Them Out pays kills less survivors, between 0 and 3", () => {
  let g = { ...newGame(outfit()), jobs: ["2"] };
  let b = bag();
  for (const i of [0, 1, 2]) ({ game: g, blips: b } = toggleBlip(g, b, i));
  assert.equal(jobPay(g, b)["2"], 0, "three alive, none killed");
  for (const i of [0, 1]) ({ game: g, blips: b } = hostileHp(g, b, i, 0));
  assert.equal(jobPay(g, b)["2"], 1, "two killed, one alive");
});

test("token Jobs count only what survivors carry; Breakthrough counts ships through the Exit", () => {
  const g = {
    ...newGame(outfit()),
    jobs: ["10", "8", "K"],
    ships: {
      a: { hp: 5, state: "exited" as const, tokens: { "10": 2, "8": 1 } },
      b: { hp: 0, state: "destroyed" as const, tokens: { "10": 2 } },
    },
  };
  const pay = jobPay(g, bag());
  assert.equal(pay["10"], 2);
  assert.equal(pay["8"], 3);
  assert.equal(pay["K"], 1);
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
  assert.deepEqual(nextHostiles(g, b), { blips: [6], extra: [] });
  b = b.map((x, i) => (i === 6 ? { ...x, acted: true } : x));
  assert.deepEqual(nextHostiles(g, b), { blips: [4], extra: [] });
  g = { ...g, extra: [{ id: "pk1", name: "Pirate Gunship", hp: 4, destroyed: false }] };
  assert.deepEqual(nextHostiles(g, b), { blips: [4], extra: ["pk1"] }, "a tie returns both");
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
