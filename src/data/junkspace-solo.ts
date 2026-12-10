// Junkspace solo-play reference data, verbatim from the rulebook (p.193-215).
// Costs are in thousands of Juran credits (¢k). Kept unabbreviated on purpose:
// the app shows the full rules text, never a summary.

export interface RollRow {
  roll: string;
  result: string;
  detail?: string;
}

export interface SoloJob {
  /** Playing-card rank. Three are drawn from one shuffled suit each game (p.203). */
  key: string;
  name: string;
  /** The Job's text, verbatim, one entry per printed paragraph. */
  paras: string[];
  /** Jobs 4 and 5 put the shared Derelict Facility on the table. */
  facility?: boolean;
  /**
   * The most this Job can pay, in thousands of Juran credits.
   *
   * All thirteen cap at 3, which the book never states as a general rule - it
   * falls out of reading every Job. Recorded per Job anyway: a homebrew Job or
   * an erratum breaks the coincidence, and a hardcoded 3 in the tracker would
   * then be silently wrong.
   */
  capK: number;
  /**
   * When the money arrives. An "end" Job is scored once the game is over and
   * you count what survived; a "game" Job pays the moment something happens at
   * the table and cannot be un-earned.
   */
  pays: "end" | "game";
  /** What this Job does to the Alert Level, if anything. */
  alert?: string;
}

export interface Aggressor {
  blip: string;
  name: string;
  mass: number;
  thrust: number;
  silhouette: number;
  shields: number;
  primary: string;
  auxiliary: string;
}

export interface Perk {
  n: number;
  name: string;
  text: string;
}

// ---------------------------------------------------------------------------
// The round, in solo play (p.205-206)
// ---------------------------------------------------------------------------

/**
 * The round in Junkspace, pp.205-206, VERBATIM.
 *
 * Every one of these four was a paraphrase and each lost something:
 *
 *   Command Phase turned "As your outfit gains experience, this number can
 *   increase" into a bracketed aside.
 *
 *   Jump Phase read "Only you act in the Jump Phase. The Hostiles arrive via
 *   Blip markers RATHER THAN JUMPING IN" - the last four words are not in the
 *   book, and they are a rules claim.
 *
 *   Tactical Phase compressed "If there are multiple ships that match these
 *   criteria, pick the one closest to your ships. If still tied, randomise
 *   between them" into "(ties: closest to your ships, then random)", which
 *   reads as one tie-break where the book gives two in order.
 *
 *   End Phase dropped "(it starts the game at 1)" and ADDED "Then check whether
 *   the game has ended", which is not in the End Phase list. Ending the game is
 *   its own rule further down p.206, and the difference matters: it is checked
 *   at the end of a Round, not as a step of the End Phase.
 */
export const SOLO_PHASES: { name: string; text: string }[] = [
  {
    name: "Command Phase",
    text: "Command Tokens: You gain 5 CMD tokens. As your outfit gains experience, this number can increase. You do not make an Initiative Check: the Hostiles activate the first ship.",
  },
  {
    name: "Jump Phase",
    text: "Only you act in the Jump Phase: the Hostiles arrive via Blip markers.",
  },
  {
    name: "Tactical Phase",
    text: "The Tactical Phase works as normal, alternating the activation of battlegroups, starting with the Hostiles. You are free to form battlegroups as normal, but the Hostiles don't form battlegroups, activating one ship at a time. When it is the Hostiles' turn to activate, you activate the unactivated Hostile ship with the largest Silhouette. If there are multiple ships that match these criteria, pick the one closest to your ships. If still tied, randomise between them. During their activations, you control the Hostiles, but you follow their Behaviour rules (see page XX). During games of Junkspace, you have access to a new command: Seize Initiative (1 CMD): Junkspace only. At the start of the Tactical Phase, spend 1 CMD token to activate the first battlegroup, before the Hostiles get a chance to activate a unit.",
  },
  {
    name: "End Phase",
    text: "The End Phase has some new rules in Junkspace: Increase the Alert Level by 1 (it starts the game at 1). Glitch the Blips (rolling on the D6 table for each).",
  },
];

/**
 * Ending the Game, p.206, verbatim. Missing from the Round tab until the
 * December 2026 audit, which left the one rule that says when you stop playing
 * out of the reference you play from. Its own entry, not an End Phase step:
 * it is checked "at the end of any Round" (see the note on SOLO_PHASES).
 */
export const SOLO_ENDING = {
  lead: "The game ends at the end of any Round if either of the following are true:",
  items: ["The Alert Level is 10 (or higher).", "You have no ships in play."],
};

export const SOLO_ALERT_RULES = [
  "At the start of the game, your Alert Level is 1. The game ends when the Alert Level hits 10. Track it with a D10.",
  "In each End Phase, increase the Alert Level by 1.",
  "When you reveal a Hostile Mass 2-3 ship, increase the Alert Level by 1.",
  "When you destroy a Hostile Mass 2-3 ship, decrease the Alert Level by 2.",
  "As you progress through the campaign, the starting Alert Level increases, making the game more difficult. If you have less than ¢25k Debt remaining, the Alert Level starts the game at 2. If you have cleared your Debt completely, the Alert Level starts at 3.",
];

// SOLO_SETUP_STEPS, SOLO_BLIP_RULES, GLITCH_BLIP, RANDOM_BEHAVIOUR and
// BEHAVIOUR_ROUTINES lived here: paraphrases of pp.197-204, none of them read by
// any screen. Deleted in the December 2026 audit so nothing picks them up by
// mistake; the verbatim versions the app shows are in junkspace-hostiles.ts.

// ---------------------------------------------------------------------------
// The 13 Jobs (p.207-209)
// ---------------------------------------------------------------------------

/*
 * VERBATIM, pp.207-209, rewritten in the December 2026 audit. The old texts
 * were paraphrases, and one dropped a word that changes the rule: Break Out's
 * "The second time you successfully scan" had lost "successfully".
 *
 * `paras` keeps the book's paragraph breaks, because the break is where setup
 * ends and scoring starts. The app's own straight quotes and hyphens stand in
 * for the book's curly quotes and en dashes, as everywhere else in this file.
 */
export const JUNKSPACE_JOBS: SoloJob[] = [
  { key: "A", name: "Hired Hit", capK: 3, pays: "end", paras: [
    "At the end of the game: For each Hostile Mass 2-3 ship you have destroyed (to a maximum of three) you earn ¢1k. If you have revealed and destroyed all the Hostile Mass 2-3 ships, you earn ¢3k instead.",
  ] },
  { key: "2", name: "Clean Them Out", capK: 3, pays: "end", paras: [
    "At the end of the game: Earn ¢1k for each Hostile Mass 0-1 ship you destroyed during this game, less ¢1k for each revealed Hostile Mass 0-1 ship still in play at the end of the game. This Job can earn you a minimum of ¢0k and a maximum of ¢3k.",
  ] },
  { key: "3", name: "Full Sector Sweep", capK: 3, pays: "game", paras: [
    "When you reveal the last unrevealed Blip marker: If the Alert Level is 5 or less, earn ¢3k; if the Alert Level is 6 or 7, earn ¢2k; if the Alert Level is 8+, earn ¢1k.",
  ] },
  { key: "4", name: "Shut Them Down", capK: 3, pays: "game", facility: true, paras: [
    "Setup a Hostile Derelict Facility in the centre of the board. The first time each Round that you successfully scan the Derelict Facility: earn ¢1k. This job can earn you a maximum of ¢3k.",
  ] },
  { key: "5", name: "Destroy the Derelict Facility", capK: 3, pays: "game", facility: true, alert: "+1 the first time you damage the Derelict Facility", paras: [
    "Setup a Hostile Derelict Facility in the centre of the board. The first time in the game you cause damage to the Derelict Facility: raise the Alert Level by 1. If the Derelict Facility is destroyed, you earn ¢3k.",
    "Note: If you have multiple jobs that refer to a Derelict Facility, use a single Derelict Facility shared by all jobs.",
  ] },
  { key: "6", name: "Reclamation", capK: 3, pays: "end", paras: [
    "Set up 5 Asteroids on the Hostile half of the table, each at least 7\" away from any other objective. Asteroids have Silhouette 9 and no Shields. Note: If you have multiple jobs that refer to Asteroids, use a single set of Asteroids shared by all jobs. If one of your ships successfully scans an asteroid that has not yet produced a Loot token, place a Loot asset token on that ship.",
    "At the end of the game: For each Loot token carried by a friendly ship: earn ¢1k credits. This job can earn you a maximum of ¢3k.",
  ] },
  { key: "7", name: "Hack The System", capK: 3, pays: "end", alert: "+2 when you scan a Hostile Mass 2-3 ship", paras: [
    "If you successfully scan a Hostile Mass 2-3 ship, place a 'Loot Cache Location Data' asset token (okay, it's a treasure map) on the scanning ship and increase the current Alert Level by 2.",
    "At the end of the game: If the Loot Cache Location Data token is carried by a friendly ship, earn ¢3k credits.",
  ] },
  { key: "8", name: "Break Out", capK: 3, pays: "end", alert: "+1 the first time you scan the Secure Facility", paras: [
    "Setup a Secure Facility exactly 12\" away from the Exit point, and at least 7\" away from any other Objective. The Secure Facility has Silhouette 7 and Shields 3.",
    "The first time you successfully scan the Secure Facility, increase the Alert Level by 1. The second time you successfully scan the Secure Facility, you place a Prisoner asset token on the scanning ship.",
    "At the end of the game: If the Prisoner token is carried by a friendly ship, earn ¢3k from this Job.",
  ] },
  { key: "9", name: "Call in Trouble", capK: 3, pays: "end", paras: [
    "Setup an Old Unity ComSat exactly 12\" away from the Exit point, and at least 7\" away from any other Objective.",
    "If you successfully scan the Old Unity Comsat, you have called in the Peacekeepers: place two Hostile Gunships exactly 2\" away from the Exit Jump Point and as close to the scanning ship as possible.",
    "At the end of the game: If the Peacekeepers were called: for each of your ships that jumped out through the Exit point, earn ¢1k. This job can earn you a maximum of ¢3k.",
  ] },
  { key: "10", name: "Shake Down", capK: 3, pays: "end", paras: [
    "When you successfully scan a Hostile ship that has not yet produced a Loot token, place a Loot asset token on the scanning ship.",
    "At the end of the game: For each Loot token carried by a friendly ship, earn ¢1k. This job can earn you a maximum of ¢3k.",
  ] },
  { key: "J", name: "Demolition Contract", capK: 3, pays: "end", paras: [
    "Set up 5 Asteroids on the Hostile half of the table, each at least 7\" away from any other Objective. Asteroids have Silhouette 9 and no Shields. Note: If you have multiple jobs that refer to Asteroids, use a single set of Asteroids shared by all jobs.",
    "At the end of the game: If you have destroyed 2 or 3 asteroids, you earn ¢1k. If you have destroyed 4 asteroids, you earn ¢2k. If you have destroyed all 5 asteroids, you earn ¢3k.",
  ] },
  { key: "Q", name: "Hack the ComSats", capK: 3, pays: "game", alert: "+1 the first time each ComSat is scanned", paras: [
    "Set up 3 ComSats in the Hostile half of the table, each at least 7\" away from any other Objective. The first time during the game that each ComSat is scanned, you earn ¢1k and increase the current Alert Level by 1.",
  ] },
  { key: "K", name: "Breakthrough", capK: 3, pays: "end", paras: [
    "At the end of the game: Earn ¢1k for each friendly ship that jumped out through the Exit point. This Job can earn you a maximum of ¢3k.",
  ] },
];

/** The Derelict Facility used by Jobs 4 and 5, p.207's stat line. Thrust is printed as a dash. */
export const DERELICT_FACILITY = { name: "Derelict Facility", mass: 4, silhouette: 7, shields: 3, auxiliary: "Laser Turrets [3D6, 0-6\"]" };

// ---------------------------------------------------------------------------
// Aggressors (p.211). The Blip number reveals a single ship of this class.
// ---------------------------------------------------------------------------

// CORRECTED AGAINST THE RENDERED PAGE, August 2026. Every weapon on this table
// was one column out.
//
// p.211's table has a Primary and an Auxiliary column, and the Pirate
// Starfighter has nothing in Primary - so a plain text extraction of that row
// yields one weapon with no way to tell which column it came from, and drops it
// in the first. That shunted Stub Blasters onto the Starfighter's primary,
// pushed Shred Cannons up into the Starfighter's auxiliary, and left the
// Frigate and the Cruiser with NO auxiliary weapons at all.
//
// Which is not cosmetic. Passive attacks are made with auxiliary weapons only
// (p.38), and Take No Prisoners below re-rolls the first miss "when attacking
// with auxiliary weapons" - so under the old data the two biggest pirates in
// the game could never make a passive attack and never used their own faction
// rule. The Starfighter really does have no primary weapon.
// The Cruiser's Thrust is 3" in Jet's copy of p.211 (1 October 2026); the
// Layouts 7 PDF has 6". Jet's copy wins.
export const JUNKSPACE_PIRATES: Aggressor[] = [
  { blip: "1-4", name: "Pirate Starfighter", mass: 0, thrust: 6, silhouette: 3, shields: 0, primary: "", auxiliary: "Stub Blasters [2D6, 0-3\"]" },
  { blip: "5-6", name: "Pirate Gunship", mass: 1, thrust: 6, silhouette: 4, shields: 1, primary: "Blasters [2D6, 0-6\"]", auxiliary: "Stub Blasters [2D6, 0-3\"]" },
  { blip: "7", name: "Pirate Frigate", mass: 2, thrust: 6, silhouette: 6, shields: 2, primary: "Light Railguns [2D8, 9-18\"]", auxiliary: "Shred Cannons [3D6, 0-5\"]" },
  { blip: "8", name: "Pirate Cruiser", mass: 3, thrust: 3, silhouette: 8, shields: 4, primary: "Plasma Torpedoes [2D10, 6-12\"]", auxiliary: "Shred Cannons [3D6, 0-5\"]" },
];

/**
 * Which pirate a Blip number turns out to be (p.211).
 *
 * The table prints the mapping as a range inside a column ("1-4"), which is how
 * you read it off the page and useless as a lookup. Eight entries, keyed by the
 * number printed on the marker.
 */
export const BLIP_TO_PIRATE: Record<number, string> = {
  1: "Pirate Starfighter",
  2: "Pirate Starfighter",
  3: "Pirate Starfighter",
  4: "Pirate Starfighter",
  5: "Pirate Gunship",
  6: "Pirate Gunship",
  7: "Pirate Frigate",
  8: "Pirate Cruiser",
};

/** Eight markers, numbered 1 to 8 (p.197). */
export const BLIP_COUNT = 8;

export const PIRATE_RULE =
  "Take No Prisoners: Pirate ships re-roll the first miss when attacking with auxiliary weapons.";

// ---------------------------------------------------------------------------
// Post-game Perks (pp.212-213), rolled on a D12 by pilot class. Texts verbatim.
// ---------------------------------------------------------------------------

export const GUNNER_PERKS: Perk[] = [
  { n: 1, name: "Apex Hunter", text: "Increase your Primary weapon systems' maximum range by 8\" and increase your Auxiliary weapon systems' maximum range by 2\"." },
  { n: 2, name: "Backstab", text: "When making attacks from outside the target's Auxiliary arc of fire, your unsaved hits each do 1 additional damage." },
  { n: 3, name: "Deadeye", text: "When you Open Fire, you subtract 1 from the result of each of your attack dice, to a minimum of 1. This increases the chance of critical hits but doesn't prevent duds." },
  { n: 4, name: "Dogfighter", text: "You may make an additional pivot at the end of your Move Step." },
  { n: 5, name: "Down In Flames", text: "When you would be destroyed, you can make a final Open Fire action before making your explosion check and being removed from play." },
  { n: 6, name: "Full-Auto", text: "When you Open Fire, you roll an extra attack dice of the same type." },
  { n: 7, name: "Kill Confirmed", text: "When you destroy a Hostile ship, you gain a CMD token." },
  { n: 8, name: "Killer Instincts", text: "After damaging a target, if the target has only 1HP remaining, you can attack them again." },
  { n: 9, name: "Overload", text: "Your critical hits cause 3 hits, not 2." },
  { n: 10, name: "Slick", text: "Increase this pilot's Initiative Value by 1D6." },
  { n: 11, name: "Snapfire", text: "After you are Ambushed, you can take the Open Fire action before the activation ends." },
  { n: 12, name: "Raptor", text: "You ignore the Inertial Strain rule and cannot gain Easy Target tokens." },
];

export const HAULER_PERKS: Perk[] = [
  { n: 1, name: "Auto-Repair Routines", text: "At the start of your activation, regain 1 HP." },
  { n: 2, name: "Brace", text: "While you have an Activated token, you gain +1 to your Shields value." },
  { n: 3, name: "Bulkhead", text: "Once per activation, this unit can suffer 1 damage to use a Command for 0 CMD tokens (this damage cannot be ignored)." },
  { n: 4, name: "Covering Fire", text: "Spend 1 CMD token to count your Auxiliary arc of fire as 360° for this activation only." },
  { n: 5, name: "Endurance", text: "Count your ship's Shield value as 1 higher permanently." },
  { n: 6, name: "Grav Anchor", text: "Hostile units within 6\" reduce their Thrust value to 2\"." },
  { n: 7, name: "Ironheart", text: "When rolling your Shield saving throws, rolls of a 1 cancel two hits, not one." },
  { n: 8, name: "Old Dependable", text: "While within 3\" of this ship, friendly ships subtract 1 from the result of each of their attack dice, to a minimum of 1. This increases the chance of critical hits, but doesn't prevent duds." },
  { n: 9, name: "Shields of Steel", text: "While within 3\" of this ship, friendly ships increase their shield value by 1." },
  { n: 10, name: "Snapfire", text: "After you are Ambushed, you can take the Open Fire action before the activation ends." },
  { n: 11, name: "Turbo-Spanner", text: "You can take the Patch Up action in your Action Step: regain D3 HP." },
  { n: 12, name: "What Are Friends For?", text: "If a friendly ship within 3\" suffers hits, you may suffer up to 3 of those hits instead of them." },
];

export const JUNKER_PERKS: Perk[] = [
  { n: 1, name: "Crackpot Rigger", text: "While you have one or more damage or assets tokens, you may re-roll missed attacks once." },
  { n: 2, name: "Dazzle", text: "When it is your turn, spend 2 CMD to activate this ship, even if it has an Activated token. This may be used once per Round." },
  { n: 3, name: "Elite Skills", text: "Hostile ships cannot attack you if they are more than 3\" away." },
  { n: 4, name: "Goblin", text: "At the end of the Action Step, you automatically collect all Free-floating tokens within 6\"." },
  { n: 5, name: "Ghost", text: "When this ship would cause a Blip marker to be revealed, you can choose not to reveal it." },
  { n: 6, name: "Knob-Twiddler", text: "You increase the range of your Scan action by +6\"." },
  { n: 7, name: "Multi-tasking", text: "You may take a Scan action for free (it doesn't count as your action)." },
  { n: 8, name: "Quarterback", text: "You gain +1 CMD token at the start of each round." },
  { n: 9, name: "Rogue", text: "Increase this pilot's Initiative Value by 2D6." },
  { n: 10, name: "Signal Jam", text: "After rolling for a Hostile ship's behaviour, you can spend 1 CMD token to re-roll the die." },
  { n: 11, name: "Tag", text: "After damaging a target, give it an Easy Target token." },
  { n: 12, name: "Turbo-Spanner", text: "You can take the Patch Up action in your Action Step: regain D3 HP." },
];

export const PERKS_BY_CLASS = {
  Gunner: GUNNER_PERKS,
  Hauler: HAULER_PERKS,
  Junker: JUNKER_PERKS,
} as const;
