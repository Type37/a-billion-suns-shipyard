import type { Faction } from "../../types.ts";
import { w } from "../_helpers.ts";
// Rule and HVP wording follows Planet Smasher's "ABS2E Factions Quick Reference"
// (planetsmashergames.com/abs-factions) word for word, December 2026: it is newer
// than the rulebook, and Jet's condition for using it is that it is used verbatim.

// Gen Ω - Armageddon faction (rules p.168-169).
export const GEN_OMEGA: Faction = {
  id: "gen-omega",
  name: "Gen Ω",
  era: "Armageddon",
  initiative: "3D6",
  cmdTokens: "5",
  rule: {
    name: "Martyrs' Fury",
    text: "Units in this fleet gain the following rule: If this unit has suffered damage this round, increase the Damage value of each of its weapons by 1.",
  },
  ships: [
    { id: "warcry-fighter-wing", name: "Warcry Fighter Wing", mass: 0, thrust: 8, silhouette: 2, shields: 1,
      primary: [], auxiliary: [w("Light Blasters", 2, "D6", 0, 3)], utilityBays: false, cost: 6 },
    { id: "eidolon-yynnx-stealth-bomber", name: "Eidolon-Yynnx Stealth Bomber", mass: 0, thrust: 6, silhouette: 2, shields: 1,
      primary: [w("Plasma Torpedoes", 2, "D10", 6, 12)], auxiliary: [], utilityBays: false, cost: 15 },
    { id: "void-dancer-scout-marauder", name: "Void Dancer Scout Marauder", mass: 1, thrust: 10, silhouette: 3, shields: 1,
      primary: [w("Blasters", 2, "D6", 0, 6)], auxiliary: [w("Blasters", 2, "D6", 0, 6)], utilityBays: false, cost: 10 },
    { id: "halo-class-transport", name: "Halo-class Transport", mass: 1, thrust: 4, silhouette: 6, shields: 3,
      primary: [w("Blasters", 2, "D6", 0, 6)], auxiliary: [], utilityBays: true, auxiliaryUtility: true, cost: 15 },
    { id: "werewolf-stealth-frigate", name: "Werewolf Stealth Frigate", mass: 2, thrust: 8, silhouette: 5, shields: 2,
      primary: [w("Light Railguns", 2, "D8", 9, 18)], auxiliary: [w("Turbo Blasters", 4, "D6", 0, 6)], utilityBays: false, cost: 20 },
    { id: "ghost-hunter-assault-frigate", name: "Ghost Hunter Assault Frigate", mass: 2, thrust: 6, silhouette: 7, shields: 4,
      primary: [w("Light Railguns", 2, "D8", 9, 18)], auxiliary: [w("Turbo Blasters", 4, "D6", 0, 6)], utilityBays: false, cost: 30 },
    { id: "torchbearer-heavy-destroyer", name: "Torchbearer Heavy Destroyer", mass: 2, thrust: 4, silhouette: 8, shields: 5,
      primary: [w("Particle Beams", 2, "D10", 12, 24)], auxiliary: [w("Light Blasters", 2, "D6", 0, 3)], utilityBays: false, cost: 45 },
    { id: "matryoshka-class-factory-ship", name: "Matryoshka-class Factory Ship", mass: 3, thrust: 3, silhouette: 8, shields: 5,
      primary: [], auxiliary: [w("Laser Cannon", 2, "D8", 0, 9)], utilityBays: true, primaryUtility: true, cost: 30 },
    { id: "termina-class-colony-ship", name: "Termina-class Colony Ship", mass: 3, thrust: 5, silhouette: 9, shields: 6,
      primary: [w("Cruise Missiles", 4, "D10", 18, 36)], auxiliary: [w("Defence Grid", 4, "D8", 0, 9)], utilityBays: false, cost: 70 },
  ],
  hvp: [
    { id: "eschatological-demagogue", name: "Eschatological Demagogue",
      rule: "When a unit in this fleet Opens Fire, it may suffer up to 3 damage to reduce the target's shield value by 1 for each damage suffered, for this salvo only. (This damage cannot take the unit below 0HP.)" },
    { id: "ghost-hacker", name: "Ghost Hacker",
      rule: "Attackers count the Silhouette value of units in this fleet as 1 lower when rolling to hit." },
    { id: "messianic-child", name: "Messianic Child",
      rule: "Friendly units within 12\" of this unit gain the following rule: Once per activation, this unit may suffer 1 damage to use a Command for 0 CMD tokens." },
    { id: "prophet-of-the-end-times", name: "Prophet of the End Times",
      rule: "Units in this fleet gain the following rule: While there is a friendly ship within 6\" that has been given the \"Red Alert\" command this round, including this unit itself, this unit may re-roll any misses once each time it attacks." },
    { id: "righteous-saboteurs", name: "Righteous Saboteurs",
      rule: "When an enemy ship within 6\" of a ship in this fleet is reduced to 0HP it automatically explodes, during which it counts its Mass as D3 higher." },
    { id: "the-nameless-punk", name: "The Nameless Punk", canEmbarkMass0: true,
      rule: "May be carried by a Mass 0 unit. When units in this unit's battlegroup make attacks, they count their targets' Shields values as 2 lower than the listed value." },
    { id: "unhinged-live-streamer", name: "Unhinged Live-Streamer",
      rule: "Ships in this fleet may use the \"Red Alert\" command for 0 CMD tokens." },
  ],
};
