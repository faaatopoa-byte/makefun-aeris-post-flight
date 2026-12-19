// Hangar perks. Every perk is visible in flight: a stronger engine changes the
// exhaust, armour plates the fuselage, decoys ride under the wing, the quiet
// muffler dims the lamp, and the big tank shows as a belly pod.
export const PERKS = [
  { id: "engine", name: "Ember Engine", icon: "ENG", max: 3, cost: [140, 260, 430], blurb: "+12% thrust and climb per level" },
  { id: "armour", name: "Brass Armour", icon: "ARM", max: 3, cost: [120, 240, 400], blurb: "+25 hull and softer hard landings" },
  { id: "decoy", name: "Decoy Flares", icon: "FLR", max: 3, cost: [100, 190, 320], blurb: "+2 flares, sentinels chase the light" },
  { id: "quiet", name: "Quiet Muffler", icon: "HIDE", max: 3, cost: [110, 220, 380], blurb: "Silent running breaks locks faster" },
  { id: "tank", name: "Belly Tank", icon: "FUEL", max: 3, cost: [130, 250, 420], blurb: "+18% fuel and slower burn" },
  { id: "wings", name: "Courier Wings", icon: "WING", max: 3, cost: [150, 280, 460], blurb: "Sharper bank, lower stall speed" },
];

export function perkLevel(save, id) { return save.perks[id] || 0; }

export function nextCost(save, perk) {
  const level = perkLevel(save, perk.id);
  return level >= perk.max ? null : perk.cost[level];
}

export function buyPerk(save, perk) {
  const cost = nextCost(save, perk);
  if (cost === null) return { ok: false, reason: "maxed" };
  if (save.credits < cost) return { ok: false, reason: "credits" };
  save.credits -= cost;
  save.perks[perk.id] = perkLevel(save, perk.id) + 1;
  return { ok: true, cost, level: save.perks[perk.id] };
}

export function flightStats(save) {
  const engine = perkLevel(save, "engine");
  const armour = perkLevel(save, "armour");
  const decoy = perkLevel(save, "decoy");
  const quiet = perkLevel(save, "quiet");
  const tank = perkLevel(save, "tank");
  const wings = perkLevel(save, "wings");
  return {
    thrust: 1 + engine * 0.12,
    maxHull: 100 + armour * 25,
    flares: 3 + decoy * 2,
    hideRate: 1 + quiet * 0.55,
    fuelCapacity: 1 + tank * 0.18,
    fuelBurn: 1 - tank * 0.09,
    turnRate: 1 + wings * 0.16,
    stallSpeed: 52 - wings * 4,
    armour, engine, decoy, quiet, tank, wings,
  };
}
