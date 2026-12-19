// Weather and hazards: storm cells push and shake, downdrafts steal altitude,
// balloon mines drift on the route, bird flocks scatter, searchlights sweep
// the night. Each one is drawn where it acts, so danger reads at a glance.
import { seededRandom } from "./terrain-archipelago.js";

export function buildHazards(sortie, rings) {
  const rand = seededRandom(900 + sortie.id * 77);
  const hazards = { stormCells: [], balloons: [], flocks: [], searchlights: [] };
  if (sortie.hazards.includes("storm")) {
    for (let i = 0; i < 3; i++) {
      const ring = rings[Math.floor(rand() * rings.length)] || { x: 0, y: 1600 };
      hazards.stormCells.push({ x: ring.x + (rand() - 0.5) * 700, y: ring.y + (rand() - 0.5) * 700, radius: 620 + rand() * 420, strength: 0.6 + rand() * 0.7, phase: rand() * 9 });
    }
  }
  if (sortie.hazards.includes("balloons")) {
    for (let i = 0; i < 9; i++) {
      const ring = rings[Math.floor(rand() * rings.length)] || { x: 0, y: 1200 };
      hazards.balloons.push({ x: ring.x + (rand() - 0.5) * 900, y: ring.y + (rand() - 0.5) * 900, alt: 160 + rand() * 380, radius: 34, phase: rand() * 9, burst: false });
    }
  }
  if (sortie.hazards.includes("birds")) {
    for (let i = 0; i < 4; i++) hazards.flocks.push({ x: (rand() - 0.5) * 3600, y: 700 + rand() * 2600, alt: 180 + rand() * 260, heading: rand() * 6.28, count: 9, phase: rand() * 9 });
  }
  if (sortie.hazards.includes("searchlights")) {
    hazards.searchlights.push({ x: 1900, y: 1500, phase: 0 }, { x: -2100, y: 2600, phase: 2.2 }, { x: 300, y: 900, phase: 4.1 });
  }
  return hazards;
}

export function weatherAt(sortie, hazards, plane, time) {
  let lift = 0, shake = 0, inStorm = false;
  for (const cell of hazards.stormCells) {
    const d = Math.hypot(plane.x - cell.x, plane.y - cell.y);
    if (d < cell.radius) {
      const edge = 1 - d / cell.radius;
      inStorm = true;
      shake = Math.max(shake, edge * cell.strength);
      lift -= edge * 17 * cell.strength;
      if (sortie.hazards.includes("downdraft")) lift -= edge * 11;
    }
  }
  const gust = Math.sin(time * 0.7 + plane.x * 0.001) * sortie.wind * 0.35;
  return { wind: sortie.wind + gust, lift, shake, inStorm, rain: inStorm || sortie.light === "storm" };
}

export function stepHazards(hazards, plane, dt, time) {
  let damage = 0;
  const events = [];
  for (const balloon of hazards.balloons) {
    balloon.x += Math.sin(time * 0.3 + balloon.phase) * 7 * dt;
    balloon.alt += Math.cos(time * 0.45 + balloon.phase) * 5 * dt;
    if (!balloon.burst && Math.hypot(plane.x - balloon.x, plane.y - balloon.y) < 62 && Math.abs(plane.alt - balloon.alt) < 48) {
      balloon.burst = true;
      damage += 12;
      events.push("Balloon mine burst on the wing");
    }
  }
  for (const flock of hazards.flocks) {
    flock.x += Math.sin(flock.heading) * 42 * dt;
    flock.y += Math.cos(flock.heading) * 42 * dt;
    if (Math.hypot(plane.x - flock.x, plane.y - flock.y) > 4200) flock.heading += Math.PI;
    if (Math.hypot(plane.x - flock.x, plane.y - flock.y) < 90 && Math.abs(plane.alt - flock.alt) < 42) {
      flock.heading += 2.4;
      damage += 4;
      events.push("Bird strike: feathers and a dent");
    }
  }
  return { damage, events };
}

export function lightPalette(light) {
  const palettes = {
    morning: { skyTop: "#3d7ca8", skyMid: "#9fd0e8", horizon: "#f6d9a8", sea: "#2e7d9b", seaDeep: "#175a7c", sun: "#fff3c4", land: "#5d9c59", landDark: "#356b43", sand: "#ecd29b", ink: "#12303f" },
    noon: { skyTop: "#2f7fc4", skyMid: "#8fd2f2", horizon: "#dff3f7", sea: "#1f86a8", seaDeep: "#0f5f87", sun: "#fffbe8", land: "#62a854", landDark: "#39703f", sand: "#f2ddaa", ink: "#10303f" },
    golden: { skyTop: "#4a6fa5", skyMid: "#e8a56b", horizon: "#ffd9a0", sea: "#2b6f8e", seaDeep: "#174a6b", sun: "#ffdf8a", land: "#6f9a52", landDark: "#405f38", sand: "#f0cf96", ink: "#2b2a3a" },
    dusk: { skyTop: "#2c3a6e", skyMid: "#b85c7a", horizon: "#ffb37a", sea: "#275d82", seaDeep: "#143a5e", sun: "#ffb37a", land: "#4d7a52", landDark: "#2c4f3c", sand: "#dfc493", ink: "#1d2440" },
    night: { skyTop: "#060d24", skyMid: "#14264d", horizon: "#33507e", sea: "#102f4d", seaDeep: "#081c33", sun: "#e8efff", land: "#2c5548", landDark: "#17382f", sand: "#8d8268", ink: "#dbe8ff" },
    storm: { skyTop: "#33475c", skyMid: "#6d879c", horizon: "#c3cdd2", sea: "#2c5f76", seaDeep: "#173f55", sun: "#e8ecec", land: "#4f7d55", landDark: "#2e5238", sand: "#cdbb92", ink: "#16242e" },
  };
  return palettes[light] || palettes.morning;
}
