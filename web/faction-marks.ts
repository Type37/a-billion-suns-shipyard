// The emblem each built-in faction starts with: an id into the emblem library
// (web/emblems/, resolved by libraryUrl in emblems.ts at render time).
//
// WHY THIS EXISTS. Every starter fleet used to ship with `emblem: "delta"`, the
// generic triangle that is also the app's own logo, and a new fleet only got a
// mark when its faction carried one, which only custom factions ever did. So
// the Fleets page was a column of identical black triangles. An earlier file,
// faction-emblems.ts, was meant to fill the gap with a mark per rulebook
// faction, but those marks were drawn here, which CLAUDE.md forbids, and
// nothing ever imported them, so it was removed.
//
// Every mark below is artwork already in the library. Megamart, The Ordinate,
// The Discord and News Inc. use the files supplied for those factions; the
// rest are picks from the library by theme. Galactic Credit has none, so a new
// Galactic Credit shipyard keeps the random Hypergrowth mark (see nf-create in
// actions.ts). To change a faction's mark, change its line here.
//
// Plain strings on purpose: seed-lists.ts imports this, and the tests load
// seed-lists.ts under Node, where emblems.ts (import.meta.glob) cannot run.

export const FACTION_MARKS: Readonly<Record<string, string>> = {
  megamart: "megamart.jpg",
  "news-inc": "recolor/News Inc.jpg",
  "heavy-industries": "HINF_-_Emblem_icon_-_The_Assemblies.png",
  "the-ordinate": "ordinate.svg",
  "the-discord": "discord.png",
  "the-unity": "military/HINF_-_Emblem_icon_-_Battlegroup_Arrowfall.png",
  "golem-mega-systems": "corpo/hexcorp.png",
  vyke: "HINF_-_Emblem_icon_-_Fangs.png",
  aegis: "HINF_-_Emblem_icon_-_Phalanx.png",
  "gen-omega": "nonhuman/HINF_-_Emblem_icon_-_Zeta.png",
  alliance: "HINF_-_Emblem_icon_-_Trivector.png",
};

export function factionMark(factionId: string | undefined): string | undefined {
  return factionId ? FACTION_MARKS[factionId] : undefined;
}

/** `{ emblemLib }` for a faction with a mark, `{}` for one without, to spread
 *  into a SavedList (exactOptionalPropertyTypes rejects `emblemLib: undefined`). */
export function markFields(factionId: string | undefined): { emblemLib?: string } {
  const mark = factionMark(factionId);
  return mark ? { emblemLib: mark } : {};
}
