// Twelve sorties over the Ember Archipelago. Each one changes the goal, the
// weather, the light and what the storm sentinels are allowed to do, so the
// campaign is a route to learn rather than one ring course repeated.
export const SORTIES = [
  { id: 1, name: "First Post", goal: "rings", rings: 5, sentinels: 0, hazards: ["birds"], time: 150, light: "morning", wind: 2, fuel: 100, reward: 120, brief: "Thread five mail rings over Gullwater and land back at Ember Field." },
  { id: 2, name: "Cargo for Brineport", goal: "drop", rings: 4, sentinels: 1, hazards: ["balloons"], time: 165, light: "noon", wind: 4, fuel: 92, reward: 160, brief: "Carry the medicine crate through the rings, then drop it on the Brineport pad." },
  { id: 3, name: "Low Cloud Letters", goal: "rings", rings: 7, sentinels: 1, hazards: ["clouds", "birds"], time: 170, light: "morning", wind: 6, fuel: 90, reward: 190, brief: "Hide inside cloud banks to break the sentinel lock between rings." },
  { id: 4, name: "The Sentinel Reef", goal: "evade", rings: 6, sentinels: 3, hazards: ["balloons"], time: 180, light: "golden", wind: 5, fuel: 88, reward: 240, brief: "Three sentinels patrol the reef. Decoys and low flying keep you alive." },
  { id: 5, name: "Storm Post", goal: "rings", rings: 8, sentinels: 2, hazards: ["storm", "downdraft"], time: 185, light: "storm", wind: 13, fuel: 96, reward: 290, brief: "A storm cell sits on the route. Throttle discipline beats raw speed." },
  { id: 6, name: "Rescue Beacon", goal: "rescue", rings: 5, sentinels: 2, hazards: ["birds", "clouds"], time: 175, light: "dusk", wind: 7, fuel: 90, reward: 320, brief: "Find the drifting beacon, circle it low, then bring the route home." },
  { id: 7, name: "Night Mail", goal: "drop", rings: 6, sentinels: 2, hazards: ["searchlights"], time: 190, light: "night", wind: 4, fuel: 94, reward: 360, brief: "Fly the lit runway approach at night and drop the parcel on the beacon." },
  { id: 8, name: "Canyon of Bells", goal: "rings", rings: 9, sentinels: 3, hazards: ["downdraft", "balloons"], time: 195, light: "golden", wind: 9, fuel: 92, reward: 410, brief: "Tight rings between bell towers. Bank early, climb late." },
  { id: 9, name: "Fuel Is a Decision", goal: "rings", rings: 8, sentinels: 2, hazards: ["storm"], time: 200, light: "noon", wind: 8, fuel: 58, reward: 460, brief: "Half tanks, full route. Coast the descents or walk home." },
  { id: 10, name: "The Quiet Route", goal: "evade", rings: 8, sentinels: 5, hazards: ["searchlights", "clouds"], time: 210, light: "dusk", wind: 6, fuel: 96, reward: 540, brief: "Silent running and cloud cover against a five-sentinel screen." },
  { id: 11, name: "Ember Squall", goal: "drop", rings: 9, sentinels: 4, hazards: ["storm", "downdraft", "balloons"], time: 215, light: "storm", wind: 16, fuel: 100, reward: 620, brief: "Everything the archipelago has, in one squall, with cargo aboard." },
  { id: 12, name: "The Last Lighthouse", goal: "rescue", rings: 10, sentinels: 5, hazards: ["storm", "searchlights"], time: 240, light: "night", wind: 10, fuel: 100, reward: 800, brief: "Light the last lighthouse route and land the mail before dawn." },
];

export function sortieById(id) {
  return SORTIES[Math.max(0, Math.min(SORTIES.length - 1, id - 1))];
}

export function goalLabel(sortie) {
  if (sortie.goal === "drop") return "Rings, then cargo drop";
  if (sortie.goal === "rescue") return "Rings, then rescue circle";
  if (sortie.goal === "evade") return "Rings under sentinel screen";
  return "Mail ring course";
}

export function campaignProgress(save) {
  const cleared = SORTIES.filter((s) => save.cleared.includes(s.id)).length;
  return { cleared, total: SORTIES.length, percent: Math.round((cleared / SORTIES.length) * 100) };
}
