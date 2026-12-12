import type { Hvp } from "../types.ts";
// Rule and HVP wording follows Planet Smasher's "ABS2E Factions Quick Reference"
// (planetsmashergames.com/abs-factions) word for word, December 2026: it is newer
// than the rulebook, and Jet's condition for using it is that it is used verbatim.

// Generic High-Value Personnel (rules p.57). Always available to any faction,
// in addition to the faction's own HVP.
export const GENERIC_HVP: Hvp[] = [
  {
    id: "executive-officer",
    name: "Executive Officer",
    rule: "Units in this unit's battlegroup can use the Executive Oversight command for 0 CMD once per activation.",
  },
  {
    id: "seasoned-captain",
    name: "Seasoned Captain",
    rule: "Units in this unit's battlegroup can use the Red Alert command for 0 CMD once per Round.",
  },
  {
    id: "chief-weapons-officer",
    name: "Chief Weapons Officer",
    rule: "Units in this unit's battlegroup can use the Power To Weapons command for 0 CMD once per Round.",
  },
  {
    id: "chief-science-officer",
    name: "Chief Science Officer",
    rule: "Units in this unit's battlegroup can use the Power To Shields command for 0 CMD once per Round.",
  },
  {
    id: "chief-engineer",
    name: "Chief Engineer",
    rule: "Units in this unit's battlegroup can use the Power To Engines command for 0 CMD once per Round.",
  },
];
