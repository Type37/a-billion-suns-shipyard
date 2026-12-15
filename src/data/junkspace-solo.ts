// Junkspace solo-play reference data, verbatim from the rulebook (p.193-215).
// Costs are in thousands of Juran credits (¢k). Kept unabbreviated on purpose:
// the app shows the full rules text, never a summary.

export interface RollRow {
  roll: string;
  result: string;
  detail?: string;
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
    text: "The Tactical Phase works as normal, alternating the activation of battlegroups, starting with the Hostiles. You are free to form battlegroups as normal, but the Hostiles don't form battlegroups, activating one ship at a time. When it is the Hostiles' turn to activate, you activate the unactivated Hostile ship with the largest Silhouette. If there are multiple ships that match these criteria, pick the one closest to your ships. If still tied, randomise between them. During their activations, you control the Hostiles, but you follow their Behaviour rules (see page 199). During games of Junkspace, you have access to a new command: Seize Initiative (1 CMD): Junkspace only. At the start of the Tactical Phase, spend 1 CMD token to activate the first battlegroup, before the Hostiles get a chance to activate a unit.",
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

// No Jobs (pp.207-209). JUNKSPACE_JOBS held the thirteen verbatim, with their
// pay caps, for a Job tracker that was removed in December 2026 (see the note
// in src/solo-game.ts); nothing read them after that, so they went too. Jobs
// are played from the cards.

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
// The Cruiser's Thrust was 3" in Jet's copy of p.211 (1 October 2026) and 6" in
// the Layouts 7 PDF. The final published book (December 2026) prints 6", so
// 6" it is: the final book outranks both earlier copies.
export const JUNKSPACE_PIRATES: Aggressor[] = [
  { blip: "1-4", name: "Pirate Starfighter", mass: 0, thrust: 6, silhouette: 3, shields: 0, primary: "", auxiliary: "Stub Blasters [2D6, 0-3\"]" },
  { blip: "5-6", name: "Pirate Gunship", mass: 1, thrust: 6, silhouette: 4, shields: 1, primary: "Blasters [2D6, 0-6\"]", auxiliary: "Stub Blasters [2D6, 0-3\"]" },
  { blip: "7", name: "Pirate Frigate", mass: 2, thrust: 6, silhouette: 6, shields: 2, primary: "Light Railguns [2D8, 9-18\"]", auxiliary: "Shred Cannons [3D6, 0-5\"]" },
  { blip: "8", name: "Pirate Cruiser", mass: 3, thrust: 6, silhouette: 8, shields: 4, primary: "Plasma Torpedoes [2D10, 6-12\"]", auxiliary: "Shred Cannons [3D6, 0-5\"]" },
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
